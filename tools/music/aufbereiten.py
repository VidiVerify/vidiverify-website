"""Bereitet ein Album für vidiverify.de/music auf.

Aufruf (aus dem Website-Ordner):

    python tools/music/aufbereiten.py <Albumordner> vol-001 --ffmpeg <Ordner mit ffmpeg.exe>

Der Albumordner enthält die fertigen MP3s ("01 - VidiVerify - Titel.mp3" ...)
und Cover.png - also der entpackte Inhalt der Release-ZIP. Liegt das Cover
woanders: --cover <Datei>.

    --sprachen de,en,pt      Sprache je Track, in der Reihenfolge der Liste
    --titel "04=Neuer Titel" berichtigt einen Titel (Seite, Tags, ZIP);
                             mehrfach möglich, die Originale bleiben unberührt
    --zip <Datei.zip>        baut zusätzlich die ZIP für das GitHub-Release
    --stand 2                hängt ?v=2 an die MP3-Adressen; nötig, wenn ein
                             Album ersetzt wird (Browser halten MP3s 4 Stunden)
    --nur-json               schreibt nur die JSON, fasst public/ nicht an

Liegt neben der MP3 eine gleichnamige .txt, gilt sie als Songtext: für die
Seite, für das Tag DESCRIPTION und als Ordner „Songtexte" in der ZIP.

Danach das Album in src/pages/music/alben.ts eintragen und unter
public/music/<vol>/index.html die Facebook-Vorschau anlegen. Zum Schluss
`node tools/music/teilen.mjs` für die Vorschau der einzelnen Songs.

Was entsteht:

- public/music/<vol>/NN.mp3    Tonspur und Tags UNVERÄNDERT aus dem Original
                               (-c:a copy), nur das Cover als 600er-JPEG statt
                               des grossen PNG. Nicht neu kodieren: Das war ein
                               zweiter verlustbehafteter Durchgang ohne Nutzen.
- public/music/<vol>/cover.jpg, cover.webp   900 px, für die Seite
- public/music/<vol>/og.jpg    1200x630, Vorschau für Facebook
- src/pages/music/<vol ohne Strich>.json     Titel, Länge, Sprache, Wellenform
                               und Songtext (.txt, sonst Tag DESCRIPTION)

ffmpeg liegt auch der Website bei: public/plugins-fallback/ffmpeg/*.zip.
Achtung: Der Pfad zu ffmpeg darf nicht zu lang sein (Win32-Grenze), also
etwa nach %TEMP%\\ff entpacken.
"""
import argparse
import json
import re
import subprocess
import tempfile
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

WEB = Path(__file__).resolve().parents[2]
BALKEN = 160


def ffprobe(bin_dir: Path, f: Path) -> dict:
    r = subprocess.run([str(bin_dir / "ffprobe"), "-v", "error", "-show_entries",
                        "format=duration:format_tags=genre,DESCRIPTION", "-of", "json", str(f)],
                       capture_output=True, text=True, encoding="utf-8", check=True)
    return json.loads(r.stdout)["format"]


def wellenform(bin_dir: Path, f: Path) -> list[float]:
    """RMS je Abschnitt, normiert auf 1 - die Balken der Seite."""
    r = subprocess.run([str(bin_dir / "ffmpeg"), "-v", "error", "-i", str(f), "-ac", "1",
                        "-ar", "11025", "-f", "f32le", "-"], capture_output=True, check=True)
    x = np.abs(np.frombuffer(r.stdout, dtype=np.float32))
    v = np.array([np.sqrt(np.mean(c.astype(np.float64) ** 2))
                  for c in np.array_split(x, BALKEN)])
    v = v / (v.max() or 1)
    return [round(float(a), 3) for a in np.clip(v, 0.04, 1)]


def songtext(roh: str) -> str:
    """Der Text aus dem Tag, lesbar gemacht.

    Einzelne Tags tragen doppelte Umbrüche, und für die Gesangs-KI stand dort
    „Vidiverifei" in Lautschrift - auf der Seite steht der richtige Name.
    """
    t = re.sub(r"(?<!\r)\n\r\n", "\n", roh).replace("\r\n", "\n").replace("\r", "\n")
    t = re.sub(r"vidiverifei", "VidiVerify", t, flags=re.I).replace("ß", "ss")
    t = "\n".join(z.strip() for z in t.split("\n"))
    t = re.sub(r"\n+\[", "\n\n[", t)
    t = re.sub(r"\]\n+", "]\n", t)
    return re.sub(r"\n{3,}", "\n\n", t).strip()


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("album", type=Path)
    p.add_argument("vol", help="z. B. vol-002")
    p.add_argument("--ffmpeg", type=Path, default=Path(""),
                   help="Ordner mit ffmpeg/ffprobe (leer = aus PATH)")
    p.add_argument("--cover", type=Path)
    p.add_argument("--sprachen", default="")
    p.add_argument("--titel", action="append", default=[], metavar="NR=TITEL")
    p.add_argument("--zip", type=Path)
    p.add_argument("--info", type=Path, help="Textdatei, die mit in die ZIP kommt")
    p.add_argument("--stand", default="", help="Fassung eines ersetzten Albums")
    p.add_argument("--nur-json", action="store_true")
    a = p.parse_args()
    neue_titel = dict(t.split("=", 1) for t in a.titel)
    dateien = sorted(a.album.glob("*.mp3"))
    nummern = [f.name[:2] for f in dateien]
    if nummern != [f"{i:02d}" for i in range(1, len(dateien) + 1)]:
        p.error(f"Nummern doppelt oder lückenhaft: {nummern}")
    sprachen = a.sprachen.split(",") if a.sprachen else [""] * len(dateien)
    if len(sprachen) != len(dateien):
        p.error(f"{len(dateien)} Tracks, aber {len(sprachen)} Sprachen")

    ziel = WEB / "public" / "music" / a.vol
    ziel.mkdir(parents=True, exist_ok=True)
    cover_datei = a.cover or a.album / "Cover.png"
    cover = Image.open(cover_datei).convert("RGB")

    with tempfile.TemporaryDirectory() as tmp:
        klein = Path(tmp) / "cover600.jpg"
        cover.resize((600, 600), Image.LANCZOS).save(klein, quality=88, optimize=True)

        tracks = []
        ordner = f"VidiVerify - Feel The Sound {a.vol.upper().replace('-', '. ')}"
        paket = zipfile.ZipFile(a.zip, "w", zipfile.ZIP_STORED) if a.zip else None
        for i, f in enumerate(dateien, 1):
            nr = f"{i:02d}"
            titel = neue_titel.get(nr) or re.sub(r"^\d+ - VidiVerify - ", "", f.stem)
            tags = ["-map_metadata", "0", "-id3v2_version", "3",
                    "-fflags", "+bitexact", "-flags:a", "+bitexact",
                    "-metadata", f"title={titel}", "-metadata", f"track={nr}",
                    "-metadata", "publisher=VidiVerify Signal Records"]
            text_datei = f.with_suffix(".txt")
            text = songtext(text_datei.read_text(encoding="utf-8-sig")) if text_datei.exists() else ""
            if text:
                tags += ["-metadata", "DESCRIPTION=" + text.replace("\n", "\r\n")]
            if not a.nur_json:
                subprocess.run([str(a.ffmpeg / "ffmpeg"), "-v", "error", "-y",
                                "-i", str(f), "-i", str(klein),
                                "-map", "0:a", "-map", "1:v", "-c", "copy", *tags,
                                "-metadata:s:v", "title=Album cover",
                                "-metadata:s:v", "comment=Cover (front)",
                                "-disposition:v", "attached_pic",
                                str(ziel / f"{nr}.mp3")], check=True)
            if paket:
                voll = Path(tmp) / f"voll{nr}.mp3"
                subprocess.run([str(a.ffmpeg / "ffmpeg"), "-v", "error", "-y",
                                "-i", str(f), "-map", "0", "-c", "copy", *tags,
                                "-disposition:v", "attached_pic", str(voll)], check=True)
                paket.write(voll, f"{ordner}/{nr} - VidiVerify - {titel}.mp3")
                if text:
                    paket.write(text_datei, f"{ordner}/Songtexte/{nr} - VidiVerify - {titel}.txt")
            meta = ffprobe(a.ffmpeg, f)
            tracks.append({
                "nr": nr,
                "titel": titel,
                "sprache": sprachen[i - 1],
                "dauer": round(float(meta["duration"]), 2),
                "genre": meta.get("tags", {}).get("genre", ""),
                "datei": f"/music/{a.vol}/{nr}.mp3" + (f"?v={a.stand}" if a.stand else ""),
                "wellen": wellenform(a.ffmpeg, f),
                "text": text or songtext(meta.get("tags", {}).get("DESCRIPTION", "")),
            })
            print(nr, tracks[-1]["titel"], tracks[-1]["dauer"])

        if paket:
            paket.write(cover_datei, f"{ordner}/Cover.png")
            if a.info:
                paket.write(a.info, f"{ordner}/{a.info.name}")
            paket.close()

    json_ziel = WEB / "src" / "pages" / "music" / (a.vol.replace("-", "") + ".json")
    json_ziel.write_text(json.dumps(tracks, ensure_ascii=False, separators=(",", ":")),
                         encoding="utf-8")

    if a.nur_json:
        return
    seite = cover.resize((900, 900), Image.LANCZOS)
    seite.save(ziel / "cover.jpg", quality=86, optimize=True, progressive=True)
    seite.save(ziel / "cover.webp", quality=82, method=6)
    og = cover.resize((1200, 1200), Image.LANCZOS).crop((0, 285, 1200, 915))
    og = ImageEnhance.Brightness(og.filter(ImageFilter.GaussianBlur(28))).enhance(0.45)
    og.paste(cover.resize((570, 570), Image.LANCZOS), (315, 30))
    og.save(ziel / "og.jpg", quality=86, optimize=True)
    print("fertig:", ziel, json_ziel.name)


if __name__ == "__main__":
    main()
