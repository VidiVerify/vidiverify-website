/**
 * Die Musikseite: vidiverify.de/music.
 *
 * **Wozu.** Die Alben der Reihe „Feel The Sound" sind Werbung mit
 * Augenzwinkern. Ein nackter ZIP-Link auf Facebook startet am Handy einen
 * Download von 57 MB, den kaum jemand anklickt. Hier kann man erst
 * reinhören, dann laden - und landet nebenbei auf unserer Website.
 *
 * **Wie es ankommt.** `public/music/index.html` trägt die Vorschau für
 * Facebook (Cover, Titel) und leitet auf `/#music` um; `App.tsx` zeigt dann
 * diese Seite für sich, wie die Zahlungsseite. Die Adresse wird gleich danach
 * auf `/music/vol-NNN` gesetzt, damit ein weitergeteilter Link die Vorschau
 * genau dieses Albums trägt und nicht die der Startseite. `/music` zeigt das
 * neueste Album, `/music/vol-001` (`#music-001`) ein bestimmtes.
 *
 * **Einzelne Songs.** `/music/vol-002/05` trägt die Vorschau dieses Songs
 * (erzeugt von `tools/music/teilen.mjs`) und kommt als `#music-002-05` an. Der
 * Song steht dann spielbereit in der Leiste; von selbst starten darf er
 * nicht, das lassen die Browser nur nach einem Klick zu.
 *
 * **Mehrere Alben.** Sie stehen in `alben.ts`; ausgewählt wird in der
 * `Plattenkiste`. Das GEZEIGTE Album (`album`) und der LAUFENDE Track (`lauf`)
 * sind getrennt: Blättern unterbricht die Musik nicht.
 *
 * **Die Dateien.** Zum Hören liegen unter `public/music/vol-NNN/` die
 * Originale mit unveränderter Tonspur und allen Tags; nur das eingebettete
 * Cover ist ein 600er-JPEG statt des 2,3-MB-PNG. Auf derselben Domain, damit
 * die Spektralanzeige (Web Audio) ohne CORS-Freigabe arbeitet. Das Album in
 * voller Qualität liegt als ZIP im Release des Repos `vidiverify-music`.
 * Die Wellenformen sind beim Aufbereiten vorberechnet (`volNNN.json`), die
 * Seite muss keine MP3 laden, um sie zu zeichnen.
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
   Check, Disc3, Download, FileText, Pause, Play, Share2, SkipBack, SkipForward,
   Volume2, VolumeX,
} from "lucide-react";
import { TEXT_MUTED, TEXT_PRIMARY, TEXT_SECONDARY } from "@/constants/theme";
import { spracheAus } from "@components/ui/proKaufTexte";
import { ALBEN, albumAusHash, trackAusHash, coverVon, verlaufVon, type Album } from "./alben";
import Palmen from "./Palmen";
import Plattenkiste from "./Plattenkiste";

/** Die Farben des Albums als CSS-Variablen; Hintergrund, Glas und Schrift
 *  bleiben die der Website. */
function farbVariablen(a: Album): React.CSSProperties {
   const [a1, a2, a3, akzent] = a.farben;
   return {
      "--a1": a1, "--a2": a2, "--a3": a3, "--akzent": akzent,
      "--verlauf": verlaufVon(a),
   } as React.CSSProperties;
}

const TEXTE = {
   de: {
      praesentiert: "VidiVerify Signal Records präsentiert",
      art: "Digitales Album",
      tracks: "Tracks",
      abspielen: "Album abspielen",
      pause: "Pause",
      laden: "Album herunterladen",
      ladenHinweis: (mb: number, n: number) => `ZIP · ${mb} MB · ${n} MP3s, Cover und Titelliste`,
      teilen: "Teilen",
      songTeilen: "Diesen Song teilen",
      songText: (titel: string, vol: string) => `„${titel}“ von VidiVerify, aus FEEL THE SOUND - VOL. ${vol}.`,
      kopiert: "Link kopiert",
      titelliste: "Titelliste",
      spalteTitel: "Titel",
      spalteSprache: "Sprache",
      spalteDauer: "Länge",
      trackLaden: "Diesen Track als MP3 laden",
      spielen: "Abspielen",
      zurueck: "Vorheriger Track",
      weiter: "Nächster Track",
      ton: "Ton an/aus",
      lautstaerke: "Lautstärke",
      wellen: "Wellenform - klicken zum Springen",
      frage: "Welcher Track bleibt bei dir hängen?",
      frageText:
         "Schreib es uns auf Facebook oder per Email. Und wenn dir nach dem "
         + "Hören nach Ordnung in der Mediathek ist: Dafür haben wir die "
         + "Software gebaut.",
      software: "Zu VidiVerify",
      credits: "Credits",
      komposition: "Idee & Umsetzung",
      produktion: "Produktion",
      label: "Label",
      format: "Format",
      formatWert: (n: number) => `Digitales Album · ${n} Tracks · MP3`,
      genre: "Genre",
      albumwahl: "Album wählen",
      zeigen: "Hervorziehen:",
      songtext: "Songtext",
      sprachname: {
         de: "Deutsch", en: "Englisch", pt: "Portugiesisch", es: "Spanisch",
         fr: "Französisch", ru: "Russisch", zh: "Chinesisch", hi: "Hindi",
      } as Record<string, string>,
      kiHinweis:
         "Idee, Prompts und Produktion: VidiVerify Studios Gera. Songtexte, "
         + "Komposition, Übersetzungen und Cover mit Gemini, ChatGPT und AI Song Maker.",
      leer: "Wähle einen Track",
   },
   en: {
      praesentiert: "VidiVerify Signal Records presents",
      art: "Digital album",
      tracks: "tracks",
      abspielen: "Play album",
      pause: "Pause",
      laden: "Download album",
      ladenHinweis: (mb: number, n: number) => `ZIP · ${mb} MB · ${n} MP3s, cover and track list`,
      teilen: "Share",
      songTeilen: "Share this song",
      songText: (titel: string, vol: string) => `"${titel}" by VidiVerify, from FEEL THE SOUND - VOL. ${vol}.`,
      kopiert: "Link copied",
      titelliste: "Track list",
      spalteTitel: "Title",
      spalteSprache: "Language",
      spalteDauer: "Time",
      trackLaden: "Download this track as MP3",
      spielen: "Play",
      zurueck: "Previous track",
      weiter: "Next track",
      ton: "Mute/unmute",
      lautstaerke: "Volume",
      wellen: "Waveform - click to seek",
      frage: "Which track sticks with you?",
      frageText:
         "Tell us on Facebook or by email. And if listening makes you want a "
         + "tidy media library: that is what we built the software for.",
      software: "Discover VidiVerify",
      credits: "Credits",
      komposition: "Idea & concept",
      produktion: "Production",
      label: "Label",
      format: "Format",
      formatWert: (n: number) => `Digital album · ${n} tracks · MP3`,
      genre: "Genre",
      albumwahl: "Choose album",
      zeigen: "Pull out:",
      songtext: "Lyrics",
      sprachname: {
         de: "German", en: "English", pt: "Portuguese", es: "Spanish",
         fr: "French", ru: "Russian", zh: "Chinese", hi: "Hindi",
      } as Record<string, string>,
      kiHinweis:
         "Idea, prompts and production: VidiVerify Studios Gera. Lyrics, "
         + "composition, translations and cover with Gemini, ChatGPT and AI Song Maker.",
      leer: "Pick a track",
   },
};

function zeit(s: number): string {
   if (!Number.isFinite(s) || s < 0) s = 0;
   const m = Math.floor(s / 60);
   const r = Math.floor(s % 60);
   return `${m}:${r.toString().padStart(2, "0")}`;
}

/** Zählt einen Klick in GoatCounter, falls das Skript geladen ist. */
function zaehlen(pfad: string) {
   const gc = (window as unknown as {
      goatcounter?: { count?: (o: { path: string; event: boolean }) => void };
   }).goatcounter;
   try { gc?.count?.({ path: pfad, event: true }); } catch { /* egal */ }
}

/** Ob die Spektralanzeige den Ton über Web Audio leiten darf (siehe
 *  `tonAnschliessen`). Safari erkennt man an „Safari" ohne „Chrome"/„Android";
 *  iPads melden sich als Mac-Safari und fallen damit ebenfalls heraus. */
function spektrumMoeglich(): boolean {
   const ua = navigator.userAgent;
   const safari = /safari/i.test(ua) && !/chrome|chromium|crios|fxios|android/i.test(ua);
   const ios = /iphone|ipad|ipod/i.test(ua);
   return !safari && !ios
      && window.matchMedia("(min-width: 1024px) and (hover: hover)").matches;
}

/* ===== Wellenform ===== */

interface WelleProps {
   werte: number[];
   anteil: number;
   aktiv: boolean;
   hoehe: number;
   label: string;
   onSprung?: (anteil: number) => void;
   id: string;
}

/** Vorberechnete Wellenform; der gespielte Teil leuchtet im Coververlauf. */
function WelleZeichnung({ werte, anteil, aktiv, hoehe, label, onSprung, id }: WelleProps) {
   const n = werte.length;
   const breite = n * 3;
   const klick = (e: React.MouseEvent<SVGSVGElement>) => {
      if (!onSprung) return;
      const r = e.currentTarget.getBoundingClientRect();
      onSprung(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
   };
   const taste = (e: React.KeyboardEvent<SVGSVGElement>) => {
      if (!onSprung) return;
      if (e.key === "ArrowRight") { e.preventDefault(); onSprung(Math.min(1, anteil + 0.05)); }
      if (e.key === "ArrowLeft") { e.preventDefault(); onSprung(Math.max(0, anteil - 0.05)); }
   };
   const balken = werte.map((v, i) => {
      const h = Math.max(1.5, v * hoehe);
      return <rect key={i} x={i * 3} y={(hoehe - h) / 2} width={2} height={h} rx={1} />;
   });
   return (
      <svg
         viewBox={`0 0 ${breite} ${hoehe}`}
         preserveAspectRatio="none"
         width="100%"
         height={hoehe}
         onClick={klick}
         onKeyDown={taste}
         role="slider"
         aria-label={label}
         aria-valuemin={0}
         aria-valuemax={100}
         aria-valuenow={Math.round(anteil * 100)}
         tabIndex={onSprung ? 0 : -1}
         style={{ display: "block", cursor: onSprung ? "pointer" : "default" }}
      >
         <defs>
            <linearGradient id={`vvm-g-${id}`} x1="0" x2="1" y1="0" y2="0">
               <stop offset="0%" style={{ stopColor: "var(--a1)" }} />
               <stop offset="55%" style={{ stopColor: "var(--a2)" }} />
               <stop offset="100%" style={{ stopColor: "var(--a3)" }} />
            </linearGradient>
            <clipPath id={`vvm-c-${id}`}>
               <rect x={0} y={0} width={breite * anteil} height={hoehe} />
            </clipPath>
         </defs>
         <g fill={aktiv ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.13)"}>{balken}</g>
         {anteil > 0 && (
            <g fill={`url(#vvm-g-${id})`} clipPath={`url(#vvm-c-${id})`}>{balken}</g>
         )}
      </svg>
   );
}

/* Nur neu zeichnen, wenn sich am Bild etwas ändert.
 *
 * Die Seite rendert bei jedem `timeupdate` (rund viermal pro Sekunde) neu.
 * Ohne diese Sperre zeichnete sie dabei alle elf Wellenformen mit zusammen
 * über 3000 Balken - auch die zehn, die stillstehen. Am iPhone geriet die
 * Wiedergabe ins Leiern, während dieselbe Datei direkt geöffnet sauber lief
 * (Anwenderbefund 03.10.2026).
 *
 * `onSprung` zählt bewusst NICHT mit: Es ist bei jedem Rendern eine neue
 * Funktion und hebelte die Sperre sonst aus. Die Aufrufer reichen deshalb
 * eine Funktion herein, die über `springeRef` stets die aktuelle Fassung
 * von `springe` erreicht. */
const Welle = memo(WelleZeichnung, (a, b) =>
   a.werte === b.werte && a.anteil === b.anteil && a.aktiv === b.aktiv
   && a.hoehe === b.hoehe && a.label === b.label && a.id === b.id);

/* ===== Spektralanzeige ===== */

/** Live-Balken aus dem laufenden Ton. Ruht, solange nichts spielt. */
function Spektrum({ analyser, laeuft, farben }: {
   analyser: AnalyserNode | null; laeuft: boolean; farben: Album["farben"];
}) {
   const ref = useRef<HTMLCanvasElement>(null);
   useEffect(() => {
      const c = ref.current;
      if (!c || !analyser) return;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      const daten = new Uint8Array(analyser.frequencyBinCount);
      const BALKEN = 28;
      let rahmen = 0;
      const malen = () => {
         const w = c.width, h = c.height;
         ctx.clearRect(0, 0, w, h);
         analyser.getByteFrequencyData(daten);
         const verlauf = ctx.createLinearGradient(0, h, 0, 0);
         verlauf.addColorStop(0, farben[0]);
         verlauf.addColorStop(0.6, farben[1]);
         verlauf.addColorStop(1, farben[2]);
         ctx.fillStyle = verlauf;
         const bw = w / BALKEN;
         for (let i = 0; i < BALKEN; i++) {
            // Logarithmisch verteilt: Bässe und Mitten bekommen mehr Balken.
            const a = Math.floor(Math.pow(i / BALKEN, 1.7) * daten.length * 0.7);
            const b = Math.max(a + 1, Math.floor(Math.pow((i + 1) / BALKEN, 1.7) * daten.length * 0.7));
            let s = 0;
            for (let k = a; k < b; k++) s += daten[k];
            const v = s / (b - a) / 255;
            const bh = Math.max(2, v * h);
            ctx.fillRect(i * bw + 1, h - bh, bw - 2, bh);
         }
         if (laeuft) rahmen = requestAnimationFrame(malen);
      };
      malen();
      return () => cancelAnimationFrame(rahmen);
   }, [analyser, laeuft, farben]);
   return <canvas ref={ref} width={140} height={36} aria-hidden="true"
                  style={{ width: 140, height: 36, opacity: laeuft ? 1 : 0.35 }} />;
}

/* ===== Seite ===== */

export default function MusicSeite() {
   const { i18n } = useTranslation();
   const spr = spracheAus(i18n.language);
   const t = TEXTE[spr];

   const audio = useRef<HTMLAudioElement>(null);
   const [album, setAlbum] = useState(() => albumAusHash(window.location.hash));
   /** Der Song aus einem geteilten Link: gewählt, aber noch nicht gestartet. */
   const [geteilt] = useState(() => trackAusHash(window.location.hash));
   const [lauf, setLauf] = useState<{ album: number; i: number } | null>(geteilt);
   const [offenerText, setOffenerText] = useState<string | null>(null);
   const [laeuft, setLaeuft] = useState(false);
   const [pos, setPos] = useState(0);
   const [laenge, setLaenge] = useState(geteilt ? ALBEN[geteilt.album].tracks[geteilt.i].dauer : 0);
   const [lautstaerke, setLautstaerke] = useState(0.85);
   const [stumm, setStumm] = useState(false);
   const [kopiert, setKopiert] = useState<string | null>(null);
   const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
   const tonKette = useRef<AudioContext | null>(null);

   const gezeigt = ALBEN[album];
   const laufend = lauf ? ALBEN[lauf.album] : gezeigt;
   const hierLauf = lauf?.album === album ? lauf.i : null;

   /* Die Adresse auf das gezeigte Album. Die Weiterleitungen aus
    * `public/music/` kommen mit `/#music` an; wer DIESE Adresse teilt, bekäme
    * in Facebook die Vorschau der Startseite. */
   const beimGeteilten = geteilt !== null && geteilt.album === album
      && lauf?.album === geteilt.album && lauf.i === geteilt.i;
   useEffect(() => {
      const song = beimGeteilten && geteilt ? `/${gezeigt.tracks[geteilt.i].nr}` : "";
      history.replaceState(null, "", `/music/vol-${gezeigt.nr}${song}` + window.location.search);
      document.title = `FEEL THE SOUND - VOL. ${gezeigt.nr} | VidiVerify`;
   }, [gezeigt, beimGeteilten, geteilt]);
   useEffect(() => {
      if (audio.current && geteilt) audio.current.src = ALBEN[geteilt.album].tracks[geteilt.i].datei;
   }, [geteilt]);
   useEffect(() => {
      const alt = document.title;
      window.scrollTo(0, 0);
      return () => { document.title = alt; };
   }, []);

   const waehle = useCallback((a: number) => {
      setAlbum(a);
      setOffenerText(null);
      zaehlen(`music/album/${ALBEN[a].nr}`);
   }, []);
   const blaettern = useCallback((schritt: number) => {
      waehle((album + schritt + ALBEN.length) % ALBEN.length);
   }, [album, waehle]);

   /* Web Audio erst beim ersten Abspielen: Browser lassen einen
    * AudioContext ohne Nutzeraktion nicht anlaufen. Schlägt es fehl, spielt
    * die Musik trotzdem - nur ohne Spektrum.
    *
    * NUR dort, wo das Spektrum zu sehen ist (breit, mit Maus) und NICHT in
    * Safari. Über `createMediaElementSource` läuft der Ton durch die
    * Umrechnung des AudioContext; Safari rechnet dort 44,1 kHz auf die 48 kHz
    * des Geräts um, und das schwankt: Am iPhone liefen die Songs mal
    * schneller, mal langsamer (Anwenderbefund 03.10.2026). Ausserdem bricht
    * ein umgeleiteter Ton am Sperrbildschirm ab. Am Handy ist das Spektrum
    * ohnehin ausgeblendet - der Umweg brachte dort nur das Risiko. */
   const tonAnschliessen = useCallback(() => {
      const el = audio.current;
      if (!el || !spektrumMoeglich()) return;
      try {
         if (!tonKette.current) {
            const Ctor = window.AudioContext
               ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (!Ctor) return;
            const ctx = new Ctor();
            const quelle = ctx.createMediaElementSource(el);
            const an = ctx.createAnalyser();
            an.fftSize = 512;
            an.smoothingTimeConstant = 0.78;
            quelle.connect(an);
            an.connect(ctx.destination);
            tonKette.current = ctx;
            setAnalyser(an);
         }
         if (tonKette.current.state === "suspended") void tonKette.current.resume();
      } catch {
         /* ohne Spektrum weiter */
      }
   }, []);

   const geteiltGezaehlt = useRef(false);
   const spiele = useCallback((a: number, i: number) => {
      const el = audio.current;
      if (!el) return;
      tonAnschliessen();
      if (lauf?.album === a && lauf.i === i) {
         if (el.paused) void el.play().catch(() => setLaeuft(false)); else el.pause();
         // Der geteilte Song ist schon gewählt; sein erster Start zählt hier.
         if (geteilt?.album === a && geteilt.i === i && !geteiltGezaehlt.current) {
            geteiltGezaehlt.current = true;
            zaehlen(`${ALBEN[a].zaehlung}/play/${ALBEN[a].tracks[i].nr}`);
         }
         return;
      }
      const tr = ALBEN[a].tracks[i];
      setLauf({ album: a, i });
      setPos(0);
      setLaenge(tr.dauer);
      el.src = tr.datei;
      void el.play().catch(() => setLaeuft(false));
      geteiltGezaehlt.current = true;
      zaehlen(`${ALBEN[a].zaehlung}/play/${tr.nr}`);
   }, [lauf, geteilt, tonAnschliessen]);

   /** Der grosse Knopf gilt dem GEZEIGTEN Album. */
   const albumUmschalten = useCallback(
      () => spiele(album, hierLauf ?? 0), [album, hierLauf, spiele]);

   /** Player-Leiste und Leertaste gelten dem, was läuft. */
   const umschalten = useCallback(() => {
      if (lauf) spiele(lauf.album, lauf.i); else albumUmschalten();
   }, [lauf, spiele, albumUmschalten]);

   const naechster = useCallback(() => {
      if (lauf && lauf.i < ALBEN[lauf.album].tracks.length - 1) spiele(lauf.album, lauf.i + 1);
   }, [lauf, spiele]);

   const voriger = useCallback(() => {
      const el = audio.current;
      if (!lauf || !el) return;
      // Wie jeder Player: erst an den Anfang, beim zweiten Druck zurück.
      if (el.currentTime > 3 || lauf.i === 0) { el.currentTime = 0; return; }
      spiele(lauf.album, lauf.i - 1);
   }, [lauf, spiele]);

   const springe = useCallback((a: number, i: number, anteil: number) => {
      const el = audio.current;
      if (!el) return;
      const { dauer, datei } = ALBEN[a].tracks[i];
      if (lauf?.album !== a || lauf.i !== i) {
         spiele(a, i);
         el.addEventListener("loadedmetadata",
            // Wer inzwischen weitergeklickt hat, soll dort nicht mittendrin landen.
            () => { if (el.src.endsWith(datei)) el.currentTime = anteil * dauer; }, { once: true });
         return;
      }
      el.currentTime = anteil * (el.duration || dauer);
      setPos(el.currentTime);
   }, [lauf, spiele]);

   // Für die Wellenformen, die nicht bei jedem Rendern neu zeichnen (`Welle`).
   const springeRef = useRef(springe);
   useEffect(() => { springeRef.current = springe; }, [springe]);

   // Audio-Ereignisse
   useEffect(() => {
      const el = audio.current;
      if (!el) return;
      const an = () => setLaeuft(true);
      const aus = () => setLaeuft(false);
      const zeitLauf = () => setPos(el.currentTime);
      const meta = () => setLaenge(el.duration || 0);
      el.addEventListener("play", an);
      el.addEventListener("pause", aus);
      el.addEventListener("timeupdate", zeitLauf);
      el.addEventListener("loadedmetadata", meta);
      return () => {
         el.removeEventListener("play", an);
         el.removeEventListener("pause", aus);
         el.removeEventListener("timeupdate", zeitLauf);
         el.removeEventListener("loadedmetadata", meta);
      };
   }, []);

   /* Immer nur EIN Tab spielt. Innerhalb der Seite gibt es ein einziges
    * Audio-Element, aber zwei offene Tabs (etwa VOL. 001 und VOL. 002) wissen
    * nichts voneinander und überlagern sich (Anwenderbefund 31.12.2026). Wer
    * startet, sagt es an, die anderen pausieren. */
   useEffect(() => {
      const el = audio.current;
      if (!el || !("BroadcastChannel" in window)) return;
      const funk = new BroadcastChannel("vidiverify-musik");
      const ansagen = () => funk.postMessage("spielt");
      funk.onmessage = () => el.pause();
      el.addEventListener("play", ansagen);
      return () => {
         el.removeEventListener("play", ansagen);
         funk.close();
      };
   }, []);

   // Am Ende eines Tracks geht es mit dem nächsten weiter - wie eine Platte.
   useEffect(() => {
      const el = audio.current;
      if (!el) return;
      const ende = () => {
         if (lauf && lauf.i < ALBEN[lauf.album].tracks.length - 1) naechster();
         else setLaeuft(false);
      };
      el.addEventListener("ended", ende);
      return () => el.removeEventListener("ended", ende);
   }, [lauf, naechster]);

   useEffect(() => {
      if (audio.current) audio.current.volume = stumm ? 0 : lautstaerke;
   }, [lautstaerke, stumm]);

   /* Sperrbildschirm und Kopfhörertasten am Handy: Titel, Cover und
    * Vor/Zurück wie bei einer Musik-App. */
   useEffect(() => {
      if (!("mediaSession" in navigator) || !lauf) return;
      const al = ALBEN[lauf.album];
      const tr = al.tracks[lauf.i];
      navigator.mediaSession.metadata = new MediaMetadata({
         title: tr.titel,
         artist: "VidiVerify",
         album: `Feel The Sound - Vol. ${al.nr}`,
         artwork: [{ src: coverVon(al), sizes: "900x900", type: "image/jpeg" }],
      });
      navigator.mediaSession.setActionHandler("play", () => void audio.current?.play());
      navigator.mediaSession.setActionHandler("pause", () => audio.current?.pause());
      navigator.mediaSession.setActionHandler("nexttrack", naechster);
      navigator.mediaSession.setActionHandler("previoustrack", voriger);
   }, [lauf, naechster, voriger]);

   // Leertaste spielt und pausiert, Pfeile blättern durch die Alben - ausser in
   // Eingabefeldern, auf Reglern und (nur die Leertaste) auf Knöpfen.
   useEffect(() => {
      const taste = (e: KeyboardEvent) => {
         const z = e.target as HTMLElement;
         if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey
                || z.closest("input, textarea, [role=slider], [role=dialog], [contenteditable]")) return;
            e.preventDefault();
            blaettern(e.key === "ArrowRight" ? 1 : -1);
            return;
         }
         if (e.code !== "Space") return;
         if (z.closest("input, textarea, button, a, [role=slider], [contenteditable]")) return;
         e.preventDefault();
         umschalten();
      };
      window.addEventListener("keydown", taste);
      return () => window.removeEventListener("keydown", taste);
   }, [umschalten, blaettern]);

   useEffect(() => () => { void tonKette.current?.close(); }, []);

   /** Das gezeigte Album teilen, mit `tr` nur diesen Song. */
   const teilen = async (tr?: Album["tracks"][number]) => {
      const song = tr ? `/${tr.nr}` : "";
      zaehlen(`${gezeigt.zaehlung}/share${song}`);
      const url = `https://vidiverify.de/music/vol-${gezeigt.nr}${song}`;
      const daten = {
         title: tr ? `${tr.titel} | VidiVerify` : `FEEL THE SOUND - VOL. ${gezeigt.nr}`,
         text: tr ? t.songText(tr.titel, gezeigt.nr) : gezeigt.teilen[spr],
         url,
      };
      try {
         if (navigator.share) { await navigator.share(daten); return; }
      } catch { return; /* abgebrochen */ }
      try {
         await navigator.clipboard.writeText(url);
         setKopiert(tr?.nr ?? "album");
         setTimeout(() => setKopiert(null), 2200);
      } catch { /* kein Zugriff */ }
   };

   const track = lauf ? laufend.tracks[lauf.i] : null;
   const anteil = track && laenge ? Math.min(1, pos / laenge) : 0;
   const gesamtMin = useMemo(
      () => Math.round(gezeigt.tracks.reduce((s, tr) => s + tr.dauer, 0) / 60), [gezeigt]);
   const spieltHier = laeuft && hierLauf !== null;

   return (
      <main className="vvm" style={farbVariablen(gezeigt)}>
         <style>{CSS}</style>
         {/* Musik ohne Sprechtext: Untertitel gibt es nicht. Die Titel
             stehen in der Liste und in der Player-Leiste. */}
         {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
         <audio ref={audio} preload="auto" />

         {/* ===== Kopf ===== */}
         <section className="vvm-kopf">
            {ALBEN.map((a, i) => (
               <div key={a.nr} aria-hidden="true"
                    className={`vvm-kopf-bild ${a.szene} ${i === album ? "an" : ""}`}>
                  {a.szene === "karibik" && <Palmen />}
               </div>
            ))}
            <div className="vvm-kopf-schleier" aria-hidden="true" />
            <div className="vvm-rahmen vvm-kopf-inhalt">
               <div className="vvm-platte">
                  <Plattenkiste album={album} dreht={spieltHier} onWahl={waehle}
                                blaettern={blaettern} zeigen={t.zeigen} />
                  <div className="vvm-reiter" role="group" aria-label={t.albumwahl}>
                     {[...ALBEN.keys()].reverse().map((i) => (
                        <button key={ALBEN[i].nr} type="button" aria-pressed={i === album}
                                aria-label={`VOL. ${ALBEN[i].nr}`} onClick={() => waehle(i)}>
                           {ALBEN[i].nr}
                        </button>
                     ))}
                  </div>
               </div>

               <div className="vvm-info" key={gezeigt.nr}>
                  <p className="vvm-kicker">{t.praesentiert}</p>
                  <h1 className="vvm-titel">
                     <span>FEEL THE</span> <span className="vvm-verlauf">SOUND</span>
                  </h1>
                  {gezeigt.name && <p className="vvm-albumname">{gezeigt.name}</p>}
                  <p className="vvm-vol">VOL. {gezeigt.nr} <span>·</span> {gezeigt.untertitel[spr]}</p>
                  <ul className="vvm-chips">
                     <li><Disc3 size={13} /> {t.art}</li>
                     <li>{gezeigt.tracks.length} {t.tracks} · {gesamtMin} Min</li>
                     <li>{gezeigt.sprachen[spr]}</li>
                     <li>{gezeigt.genre}</li>
                     <li>{gezeigt.erschienen[spr]}</li>
                  </ul>
                  <div className="vvm-knoepfe">
                     <button type="button" className="vvm-knopf vvm-knopf-haupt" onClick={albumUmschalten}>
                        {spieltHier ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                        {spieltHier ? t.pause : t.abspielen}
                     </button>
                     <a className="vvm-knopf vvm-knopf-laden" href={gezeigt.zip}
                        onClick={() => zaehlen(`${gezeigt.zaehlung}/download/zip`)}>
                        <Download size={18} />
                        <span>
                           {t.laden}
                           <small>{t.ladenHinweis(gezeigt.zipMb, gezeigt.tracks.length)}</small>
                        </span>
                     </a>
                     <button type="button" className="vvm-knopf vvm-knopf-rund" onClick={() => void teilen()}
                             aria-label={t.teilen} title={kopiert === "album" ? t.kopiert : t.teilen}>
                        {kopiert === "album" ? <Check size={18} /> : <Share2 size={18} />}
                     </button>
                  </div>
                  <p className="vvm-motto">
                     <span style={{ color: "var(--a1)" }}>HEAR IT.</span> ANALYZE IT.{" "}
                     <span style={{ color: "var(--akzent)" }}>TRUST IT.</span>
                  </p>
               </div>
            </div>
         </section>

         {/* ===== Titelliste ===== */}
         <section className="vvm-rahmen vvm-liste-bereich">
            <h2 className="vvm-h2">{t.titelliste}</h2>
            <div className="vvm-liste" role="list" key={gezeigt.nr}>
               <div className="vvm-zeile vvm-kopfzeile" aria-hidden="true">
                  <span>#</span><span>{t.spalteTitel}</span><span className="vvm-nur-breit" />
                  <span className="vvm-nur-mittel">{t.spalteSprache}</span>
                  <span style={{ textAlign: "right" }}>{t.spalteDauer}</span><span /><span /><span />
               </div>
               {gezeigt.tracks.map((tr, i) => {
                  const istAktiv = hierLauf === i;
                  const textOffen = offenerText === tr.nr;
                  const spielt = istAktiv && laeuft;
                  return (
                     <div key={tr.nr} role="listitem">
                     <div className={`vvm-zeile ${istAktiv ? "aktiv" : ""}`}
                          onDoubleClick={() => spiele(album, i)}>
                        <button type="button" className="vvm-nr" onClick={() => spiele(album, i)}
                                aria-label={`${spielt ? t.pause : t.spielen}: ${tr.titel}`}>
                           <span className="vvm-nr-zahl">{spielt ? <Equalizer /> : tr.nr}</span>
                           <span className="vvm-nr-icon">
                              {spielt ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
                           </span>
                        </button>
                        <div className="vvm-name">
                           <strong lang={tr.sprache}>{tr.titel}</strong>
                           <span>VidiVerify<i className="vvm-nur-schmal"> · {t.sprachname[tr.sprache]}</i></span>
                        </div>
                        <div className="vvm-nur-breit">
                           <Welle id={`z${gezeigt.nr}-${tr.nr}`} werte={tr.wellen} hoehe={34} aktiv={istAktiv}
                                  anteil={istAktiv ? anteil : 0} label={`${t.wellen}: ${tr.titel}`}
                                  onSprung={(a) => springeRef.current(album, i, a)} />
                        </div>
                        <span className="vvm-nur-mittel vvm-genre">{t.sprachname[tr.sprache]}</span>
                        <span className="vvm-dauer">{zeit(tr.dauer)}</span>
                        {tr.text ? (
                           <button type="button" className={`vvm-track-laden ${textOffen ? "an" : ""}`}
                                   title={t.songtext} aria-label={`${t.songtext}: ${tr.titel}`}
                                   aria-expanded={textOffen}
                                   onClick={() => setOffenerText(textOffen ? null : tr.nr)}>
                              <FileText size={15} />
                           </button>
                        ) : <span />}
                        <button type="button" className={`vvm-track-laden ${kopiert === tr.nr ? "an" : ""}`}
                                title={kopiert === tr.nr ? t.kopiert : t.songTeilen}
                                aria-label={`${t.songTeilen}: ${tr.titel}`}
                                onClick={() => void teilen(tr)}>
                           {kopiert === tr.nr ? <Check size={15} /> : <Share2 size={15} />}
                        </button>
                        <a className="vvm-track-laden" href={tr.datei}
                           download={`VidiVerify - ${tr.nr} - ${tr.titel}.mp3`}
                           title={t.trackLaden} aria-label={`${t.trackLaden}: ${tr.titel}`}
                           onClick={() => zaehlen(`${gezeigt.zaehlung}/download/${tr.nr}`)}>
                           <Download size={15} />
                        </a>
                     </div>
                     {textOffen && <Songtext text={tr.text} sprache={tr.sprache} />}
                     </div>
                  );
               })}
            </div>
         </section>

         {/* ===== Credits und Rückweg zur Software ===== */}
         <section className="vvm-rahmen vvm-unten">
            <div className="vvm-karte">
               <h2 className="vvm-h2">{t.frage}</h2>
               <p>{t.frageText}</p>
               <a className="vvm-knopf vvm-knopf-zweit" href="/">{t.software}</a>
            </div>
            <div className="vvm-karte">
               <h2 className="vvm-h2">{t.credits}</h2>
               <dl className="vvm-credits">
                  <dt>{t.komposition}</dt><dd>VidiVerify-Team · Gera</dd>
                  <dt>{t.produktion}</dt><dd>VidiVerify Studios Gera</dd>
                  <dt>{t.label}</dt><dd>VidiVerify Signal Records</dd>
                  <dt>{t.genre}</dt><dd>{gezeigt.genre}</dd>
                  <dt>{t.format}</dt><dd>{t.formatWert(gezeigt.tracks.length)}</dd>
               </dl>
            </div>
         </section>

         <p className="vvm-rahmen vvm-ki">
            <KiZeichen />
            <span>{t.kiHinweis}</span>
         </p>

         {/* ===== Player-Leiste ===== */}
         {/* `inert`, solange kein Track gewählt ist: Die Leiste steht dann
             unterhalb des Bildrands, ihre Knöpfe sollen nicht per Tab
             erreichbar sein. */}
         <div className={`vvm-player ${track ? "da" : ""}`} inert={!track}
              style={farbVariablen(laufend)}>
            <div className="vvm-player-innen">
               <div className="vvm-player-track">
                  <img src={coverVon(laufend)} alt="" width={48} height={48} />
                  <div>
                     <strong>{track?.titel ?? t.leer}</strong>
                     <span>VidiVerify · VOL. {laufend.nr}</span>
                  </div>
               </div>
               <div className="vvm-player-mitte">
                  <div className="vvm-steuer">
                     <button type="button" onClick={voriger} aria-label={t.zurueck}><SkipBack size={18} fill="currentColor" /></button>
                     <button type="button" className="vvm-play" onClick={umschalten}
                             aria-label={laeuft ? t.pause : t.spielen}>
                        {laeuft ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
                     </button>
                     <button type="button" onClick={naechster} aria-label={t.weiter}
                             disabled={lauf?.i === laufend.tracks.length - 1}><SkipForward size={18} fill="currentColor" /></button>
                  </div>
                  <div className="vvm-zeitleiste">
                     <span>{zeit(pos)}</span>
                     <div className="vvm-player-welle">
                        {track && (
                           <Welle id="player" werte={track.wellen} hoehe={28} aktiv anteil={anteil}
                                  label={t.wellen} onSprung={(a) => lauf && springeRef.current(lauf.album, lauf.i, a)} />
                        )}
                     </div>
                     <span>{zeit(laenge || track?.dauer || 0)}</span>
                  </div>
               </div>
               <div className="vvm-player-rechts">
                  {analyser && <Spektrum analyser={analyser} laeuft={laeuft} farben={laufend.farben} />}
                  <button type="button" onClick={() => setStumm((s) => !s)} aria-label={t.ton}>
                     {stumm || lautstaerke === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  </button>
                  <input type="range" min={0} max={1} step={0.01} value={stumm ? 0 : lautstaerke}
                         aria-label={t.lautstaerke}
                         onChange={(e) => { setLautstaerke(Number(e.target.value)); setStumm(false); }} />
               </div>
            </div>
         </div>
      </main>
   );
}

/** Drei hüpfende Balken für den laufenden Track in der Liste. */
function Equalizer() {
   return (
      <span className="vvm-eq" aria-hidden="true">
         <i /><i /><i />
      </span>
   );
}

/** Songtext unter der Zeile; `[Chorus]` und Ähnliches wird zur Marke. */
function Songtext({ text, sprache }: { text: string; sprache: string }) {
   return (
      <div className="vvm-text">
         {text.split("\n\n").map((strophe, i) => {
            const m = /^\[(.+?)\]\n?([\s\S]*)$/.exec(strophe);
            return (
               <p key={i}>
                  {m && <b>{m[1]}</b>}
                  <span lang={sprache}>{m ? m[2] : strophe}</span>
               </p>
            );
         })}
      </div>
   );
}

/** Das EU-Zeichen für KI-erzeugte Inhalte („AI GENERATED"), nachgezeichnet und
 *  golden gerahmt. Das Zeichen selbst bleibt weiss auf schwarz wie die Vorlage;
 *  das Gold liegt nur aussen herum. Frei nutzbar laut EU-Kommission:
 *  digital-strategy.ec.europa.eu/en/policies/eu-icons-labelling-ai-generated-content */
function KiZeichen() {
   return (
      <span className="vvm-ki-rahmen">
         <span className="vvm-ki-zeichen"><b>AI</b> GENERATED</span>
      </span>
   );
}

const CSS = `
.vvm { color: ${TEXT_PRIMARY}; padding-bottom: 120px; }
.vvm-rahmen { max-width: 1152px; margin: 0 auto; padding: 0 24px; }

/* Kopf */
.vvm-kopf { position: relative; overflow: hidden; padding: 160px 0 64px; }
/* Bühnenlicht in den Coverfarben statt eines unscharfen Coverbilds: Ein
 * Weichzeichner über die ganze Fläche zeigte an den Rändern harte Kanten.
 * Je Album eine Ebene; beim Wechsel blenden sie ineinander. */
.vvm-kopf-bild { position: absolute; inset: 0; opacity: 0; transition: opacity .9s ease; }
.vvm-kopf-bild.an { opacity: 1; }
.vvm-kopf-bild.disco { background:
      radial-gradient(ellipse 45% 60% at 18% 35%, rgba(255,62,165,.22), transparent 70%),
      radial-gradient(ellipse 40% 55% at 85% 20%, rgba(63,182,255,.18), transparent 70%),
      radial-gradient(ellipse 50% 50% at 55% 70%, rgba(155,92,255,.12), transparent 70%); }
/* Sonnenuntergang: tiefe Sonne in der Mitte, Abendrot, türkises Meer. */
.vvm-kopf-bild.karibik { background:
      radial-gradient(circle at 50% 78%, rgba(255,150,80,.32), rgba(255,95,90,.16) 15%, transparent 34%),
      radial-gradient(ellipse 60% 26% at 50% 100%, rgba(34,160,211,.2), transparent 75%),
      radial-gradient(ellipse 75% 70% at 22% 30%, rgba(255,79,134,.26), transparent 72%),
      radial-gradient(ellipse 65% 70% at 88% 18%, rgba(176,77,255,.24), transparent 72%),
      linear-gradient(180deg, rgba(70,20,90,.35), rgba(255,110,70,.12) 75%, transparent); }
.vvm-palme { position: absolute; top: -40px; height: 88%; max-height: 560px; width: auto; fill: #07060f; opacity: .82;
   animation: vvm-wiegen 9s ease-in-out infinite alternate; }
.vvm-palme.links { left: -30px; transform-origin: 14% 28%; }
.vvm-palme.rechts { right: -30px; transform-origin: 86% 28%; animation-duration: 11s; animation-delay: -4s; }
.vvm-kopf-bild:not(.an) .vvm-palme { animation-play-state: paused; }
@keyframes vvm-wiegen { from { transform: rotate(-2.2deg); } to { transform: rotate(2.6deg); } }
.vvm-kopf-schleier { position: absolute; inset: 0;
   background: linear-gradient(180deg, transparent 55%, #060610 100%); }
.vvm-kopf-inhalt { position: relative; display: grid; grid-template-columns: minmax(260px, 420px) 1fr;
   gap: 120px; align-items: center; }

/* Plattenkiste. rang-0 steht vorn, die anderen schauen oben heraus - so weit,
 * dass die Plakette mit der Nummer zu lesen ist. */
.vvm-kiste { position: relative; aspect-ratio: 1; touch-action: pan-y; }
.vvm-huelle { position: absolute; inset: 0; transform-origin: 50% 60%;
   transition: transform .56s cubic-bezier(.3,1.25,.5,1), filter .5s, opacity .4s; }
.vvm-huelle.rang-1 { transform: translate(1%,-13%) rotate(-5deg) scale(.95); filter: brightness(.72); }
.vvm-huelle.rang-2 { transform: translate(-3%,-18%) rotate(4deg) scale(.9); filter: brightness(.5); }
.vvm-huelle.rang-3 { transform: translateY(-14%) scale(.86); opacity: 0; pointer-events: none; }
.vvm-huelle.rang-1:hover { transform: translate(2%,-21%) rotate(-7deg) scale(.96); filter: brightness(1); }
.vvm-huelle.rang-2:hover { transform: translate(-4%,-25%) rotate(6deg) scale(.92); filter: brightness(1); }
.vvm-huelle.steigt, .vvm-huelle.steigt:hover { transform: translate(5%,-52%) rotate(-9deg) scale(.94); filter: brightness(1.08);
   opacity: 1; transition: transform .43s cubic-bezier(.45,0,.3,1), filter .3s; }
.vvm-huelle.sinkt { transform: translate(-4%,24%) rotate(4deg) scale(.92); filter: brightness(.7);
   transition: transform .43s cubic-bezier(.45,0,.4,1), filter .43s; }
.vvm-kiste:not(.ruhe) .vvm-huelle { pointer-events: none; }
.vvm-hervorziehen { position: absolute; inset: 0; z-index: 3; border: none; background: none; cursor: pointer; border-radius: 10px; }
.vvm-reiter { display: flex; justify-content: center; gap: 6px; margin-top: 22px; }
.vvm-reiter button { border: 1px solid rgba(255,255,255,.1); background: rgba(255,255,255,.04); color: ${TEXT_SECONDARY};
   font-family: "JetBrains Mono Variable", monospace; font-size: 12.5px; font-weight: 700; letter-spacing: .08em;
   padding: 7px 16px; border-radius: 999px; cursor: pointer; transition: color .2s, background .2s, border-color .2s; }
.vvm-reiter button:hover { color: #fff; border-color: rgba(255,255,255,.28); }
.vvm-reiter button[aria-pressed=true] { color: #fff; border-color: var(--a2); background: color-mix(in srgb, var(--a2) 22%, transparent); }
.vvm-cover { position: relative; z-index: 2; width: 100%; height: auto; border-radius: 10px;
   box-shadow: 0 30px 80px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.08), 0 0 70px color-mix(in srgb, var(--a2) 18%, transparent); }
.vvm-vinyl { position: absolute; z-index: 1; top: 4%; left: 4%; width: 92%; height: 92%; border-radius: 50%;
   background: repeating-radial-gradient(circle, #14141c 0 2px, #262632 2px 3px);
   box-shadow: 0 20px 50px rgba(0,0,0,.6), 0 0 40px rgba(155,92,255,.18), inset 0 0 0 2px rgba(255,255,255,.12);
   transition: transform .9s cubic-bezier(.22,1,.36,1); display: grid; place-items: center; }
.vvm-vinyl::after { content: ""; position: absolute; inset: 0; border-radius: 50%;
   background: conic-gradient(from 30deg, transparent 0 20%, rgba(255,255,255,.07) 25%, transparent 32% 70%, rgba(255,255,255,.05) 75%, transparent 82%); }
.vvm-vinyl-label { width: 36%; height: 36%; border-radius: 50%; background-size: 280%; background-position: center 30%;
   box-shadow: 0 0 0 4px #0d0d12; position: relative; }
.vvm-vinyl-label::after { content: ""; position: absolute; left: 50%; top: 50%; width: 9%; height: 9%;
   transform: translate(-50%,-50%); border-radius: 50%; background: #060610; }
.vvm-huelle.rang-0:hover .vvm-vinyl, .vvm-huelle.offen .vvm-vinyl, .vvm-huelle.dreht .vvm-vinyl { transform: translateX(24%); }
.vvm-kiste:not(.ruhe) .vvm-huelle .vvm-vinyl { transform: none; transition-duration: .32s; }
.vvm-huelle.dreht .vvm-vinyl { animation: vvm-dreh 1.8s linear infinite; }
@keyframes vvm-dreh { from { transform: translateX(24%) rotate(0); } to { transform: translateX(24%) rotate(360deg); } }

.vvm-kicker { font-family: "JetBrains Mono Variable", monospace; font-size: 12px; letter-spacing: .22em;
   text-transform: uppercase; color: ${TEXT_SECONDARY}; margin-bottom: 14px; }
.vvm-titel { font-size: clamp(48px, 8vw, 96px); line-height: .92; font-weight: 900; letter-spacing: -.03em;
   font-style: italic; margin-bottom: 14px; }
.vvm-verlauf { background: var(--verlauf); -webkit-background-clip: text; background-clip: text; color: transparent;
   padding-right: .08em; }
.vvm-info, .vvm-liste { animation: vvm-ein .6s ease both; }
@keyframes vvm-ein { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
.vvm-albumname { font-size: clamp(24px, 3.4vw, 38px); line-height: 1.1; font-weight: 800; letter-spacing: -.01em;
   color: var(--akzent); margin-bottom: 10px; }
.vvm-vol { font-size: 18px; font-weight: 700; color: ${TEXT_PRIMARY}; margin-bottom: 20px; }
.vvm-vol span { color: var(--a1); margin: 0 6px; }
.vvm-chips { list-style: none; display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 28px; }
.vvm-chips li { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: ${TEXT_SECONDARY};
   padding: 5px 11px; border-radius: 999px; background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.08); }
.vvm-knoepfe { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.vvm-knopf { display: inline-flex; align-items: center; gap: 10px; border: none; cursor: pointer; font-family: inherit;
   font-weight: 700; font-size: 15px; color: #fff; border-radius: 999px; padding: 14px 24px;
   transition: transform .2s, box-shadow .2s, background .2s; text-decoration: none; }
.vvm-knopf:hover { transform: translateY(-2px); }
.vvm-knopf-haupt { background: var(--verlauf); box-shadow: 0 10px 30px color-mix(in srgb, var(--a1) 28%, transparent), inset 0 1px 0 rgba(255,255,255,.3); }
.vvm-knopf-haupt:hover { box-shadow: 0 14px 40px color-mix(in srgb, var(--a2) 40%, transparent), inset 0 1px 0 rgba(255,255,255,.3); }
.vvm-knopf-laden { background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.14); padding: 9px 22px 9px 18px;
   backdrop-filter: blur(12px); }
.vvm-knopf-laden span { display: flex; flex-direction: column; line-height: 1.25; }
.vvm-knopf-laden small { font-size: 11px; font-weight: 500; color: ${TEXT_SECONDARY}; }
.vvm-knopf-laden:hover { background: rgba(255,255,255,.1); border-color: color-mix(in srgb, var(--akzent) 50%, transparent); }
.vvm-knopf-rund { width: 48px; height: 48px; padding: 0; justify-content: center;
   background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.14); }
.vvm-knopf-zweit { background: rgba(106,172,204,.12); border: 1px solid rgba(106,172,204,.35); font-size: 14px; padding: 11px 20px; }
.vvm-motto { margin-top: 26px; font-family: "JetBrains Mono Variable", monospace; font-size: 12px; letter-spacing: .2em;
   color: ${TEXT_PRIMARY}; font-weight: 700; }

/* Liste */
.vvm-liste-bereich { margin-top: 8px; }
.vvm-h2 { font-size: 22px; font-weight: 800; margin-bottom: 16px; letter-spacing: -.01em; }
.vvm-liste { border-radius: 14px; background: rgba(15,15,35,.5); border: 1px solid rgba(255,255,255,.06);
   backdrop-filter: blur(16px); overflow: hidden; }
.vvm-zeile { display: grid; grid-template-columns: 44px minmax(160px, 1.1fr) minmax(200px, 1.6fr) 100px 54px 32px 32px 32px;
   gap: 14px; align-items: center; padding: 10px 16px; border-top: 1px solid rgba(255,255,255,.045);
   transition: background .15s; }
.vvm-zeile:first-child { border-top: none; }
.vvm-zeile:not(.vvm-kopfzeile):hover { background: rgba(255,255,255,.035); }
.vvm-zeile.aktiv { background: linear-gradient(90deg, color-mix(in srgb, var(--a1) 10%, transparent), color-mix(in srgb, var(--akzent) 6%, transparent)); }
.vvm-kopfzeile { font-size: 11px; text-transform: uppercase; letter-spacing: .12em; color: ${TEXT_MUTED}; padding: 12px 16px; }
.vvm-nr { width: 36px; height: 36px; border-radius: 50%; border: none; background: transparent; color: ${TEXT_SECONDARY};
   cursor: pointer; display: grid; place-items: center; font-family: "JetBrains Mono Variable", monospace; font-size: 13px; }
.vvm-nr-icon { display: none; color: #fff; }
.vvm-zeile:hover .vvm-nr-zahl, .vvm-nr:focus-visible .vvm-nr-zahl { display: none; }
.vvm-zeile:hover .vvm-nr-icon, .vvm-nr:focus-visible .vvm-nr-icon { display: grid; }
.vvm-zeile:hover .vvm-nr { background: var(--verlauf); }
.vvm-zeile.aktiv .vvm-nr-zahl { color: var(--a1); }
.vvm-name { min-width: 0; display: flex; flex-direction: column; }
.vvm-name strong { font-size: 14.5px; font-weight: 650; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vvm-name span { font-size: 12px; color: ${TEXT_MUTED}; }
.vvm-zeile.aktiv .vvm-name strong { color: #fff; }
.vvm-genre { font-size: 12.5px; color: ${TEXT_SECONDARY}; }
.vvm-dauer { font-family: "JetBrains Mono Variable", monospace; font-size: 13px; color: ${TEXT_SECONDARY}; text-align: right; }
.vvm-track-laden { width: 32px; height: 32px; border-radius: 8px; display: grid; place-items: center; color: ${TEXT_MUTED};
   transition: color .15s, background .15s; }
.vvm-track-laden { border: none; background: none; cursor: pointer; }
.vvm-track-laden.an { color: var(--akzent); }
.vvm-track-laden:hover { color: #fff; background: rgba(255,255,255,.08); }

.vvm-nur-schmal { display: none; font-style: normal; }
.vvm-text { columns: 3 220px; column-gap: 32px; padding: 18px 24px 8px 74px; background: rgba(0,0,0,.22);
   font-size: 13.5px; line-height: 1.65; color: ${TEXT_SECONDARY}; }
.vvm-text p { break-inside: avoid; margin-bottom: 16px; }
.vvm-text b { display: block; font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: var(--akzent); }
.vvm-text span { white-space: pre-line; }

.vvm-eq { display: inline-flex; gap: 2px; align-items: flex-end; height: 14px; }
.vvm-eq i { width: 3px; background: var(--a1); border-radius: 1px; animation: vvm-eq .9s ease-in-out infinite; }
.vvm-eq i:nth-child(2) { animation-delay: -.3s; background: var(--a2); }
.vvm-eq i:nth-child(3) { animation-delay: -.6s; background: var(--a3); }
@keyframes vvm-eq { 0%,100% { height: 4px; } 50% { height: 14px; } }

/* Unten */
.vvm-unten { display: grid; grid-template-columns: 1.2fr 1fr; gap: 20px; margin-top: 48px; }
.vvm-karte { border-radius: 14px; padding: 26px; background: rgba(15,15,35,.5); border: 1px solid rgba(255,255,255,.06); }
.vvm-karte p { color: ${TEXT_SECONDARY}; font-size: 14.5px; line-height: 1.7; margin-bottom: 18px; }
.vvm-credits { display: grid; grid-template-columns: auto 1fr; gap: 8px 18px; font-size: 14px; }
.vvm-credits dt { color: ${TEXT_MUTED}; }
.vvm-credits dd { color: ${TEXT_PRIMARY}; }

.vvm-ki { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px 10px; margin-top: 26px;
   font-size: 10.5px; line-height: 1.5; color: ${TEXT_MUTED}; text-align: center; }
.vvm-ki-rahmen { display: inline-flex; padding: 1.5px; border-radius: 999px; flex-shrink: 0;
   background: linear-gradient(135deg, #8a6420, #f7e09a 30%, #c99a3a 52%, #fff0b8 70%, #94691f); }
.vvm-ki-zeichen { background: #000; color: #fff; border-radius: 999px; padding: 3px 9px; font-size: 9px; line-height: 1.2;
   font-weight: 500; letter-spacing: .02em; white-space: nowrap; }
.vvm-ki-zeichen b { font-weight: 800; margin-right: 1px; }

/* Player */
.vvm-player { position: fixed; left: 0; right: 0; bottom: 0; z-index: 40; transform: translateY(110%);
   transition: transform .45s cubic-bezier(.22,1,.36,1); background: rgba(10,10,26,.86);
   backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); border-top: 1px solid rgba(255,255,255,.07);
   box-shadow: 0 -12px 40px rgba(0,0,0,.4); }
.vvm-player.da { transform: none; }
.vvm-player::before { content: ""; position: absolute; left: 0; right: 0; top: -1px; height: 1px; background: var(--verlauf); opacity: .7; }
.vvm-player-innen { max-width: 1280px; margin: 0 auto; padding: 10px 24px; display: grid;
   grid-template-columns: minmax(180px, 1fr) minmax(280px, 2fr) minmax(180px, 1fr); gap: 20px; align-items: center; }
.vvm-player button { background: none; border: none; color: ${TEXT_PRIMARY}; cursor: pointer; display: grid; place-items: center;
   width: 34px; height: 34px; border-radius: 50%; }
.vvm-player button:hover:not(:disabled) { color: #fff; background: rgba(255,255,255,.07); }
.vvm-player button:disabled { opacity: .35; cursor: default; }
.vvm-player-track { display: flex; gap: 12px; align-items: center; min-width: 0; }
.vvm-player-track img { width: 48px; height: 48px; border-radius: 6px; flex-shrink: 0; }
.vvm-player-track div { min-width: 0; display: flex; flex-direction: column; }
.vvm-player-track strong { font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vvm-player-track span { font-size: 12px; color: ${TEXT_MUTED}; }
.vvm-player-mitte { display: flex; flex-direction: column; gap: 4px; }
.vvm-steuer { display: flex; justify-content: center; gap: 10px; align-items: center; }
.vvm-player .vvm-play { width: 40px; height: 40px; background: var(--verlauf); color: #fff; }
.vvm-player .vvm-play:hover { background: var(--verlauf); filter: brightness(1.15); }
.vvm-zeitleiste { display: grid; grid-template-columns: 40px 1fr 40px; gap: 10px; align-items: center;
   font-family: "JetBrains Mono Variable", monospace; font-size: 11.5px; color: ${TEXT_SECONDARY}; }
.vvm-zeitleiste span:last-child { text-align: right; }
.vvm-player-welle { min-height: 28px; }
.vvm-player-rechts { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
.vvm-player-rechts input { width: 90px; accent-color: var(--a2); }

/* Feste Mindesthöhe, damit das Cover beim Albumwechsel nicht in der Höhe springt. */
@media (min-width: 761px) { .vvm-info { min-height: 545px; } }

/* Schmaler */
@media (max-width: 1023px) {
   .vvm-nur-breit { display: none; }
   .vvm-zeile { grid-template-columns: 44px 1fr 100px 54px 32px 32px 32px; }
   .vvm-player-rechts canvas { display: none; }
}
@media (max-width: 760px) {
   .vvm-kopf { padding: 132px 0 40px; }
   .vvm-nur-schmal { display: inline; }
   .vvm-name strong { white-space: normal; }
   .vvm-text { padding: 14px 16px 4px; }
   .vvm-palme { height: 330px; opacity: .6; }
   .vvm-palme.links { left: -120px; }
   .vvm-palme.rechts { right: -90px; }
   .vvm-kopf-inhalt { grid-template-columns: 1fr; gap: 36px; }
   .vvm-platte { max-width: 300px; width: 78%; margin: 0 auto 0 0; }
   .vvm-rahmen { padding: 0 16px; }
   .vvm-nur-mittel { display: none; }
   /* Die Länge weicht dem Teilen-Knopf; sie steht in der Player-Leiste. */
   .vvm-zeile { grid-template-columns: 38px 1fr 30px 30px 30px; gap: 6px; padding: 10px 10px; }
   .vvm-zeile > .vvm-dauer, .vvm-kopfzeile > span:nth-child(5) { display: none; }
   .vvm-unten { grid-template-columns: 1fr; }
   .vvm-knopf-laden { flex: 1 1 100%; justify-content: center; order: 3; }
   .vvm-player-innen { grid-template-columns: 1fr auto; gap: 8px 12px; padding: 8px 12px 10px; }
   .vvm-player-mitte { display: contents; }
   .vvm-steuer { grid-column: 2; grid-row: 1; }
   .vvm-zeitleiste { grid-column: 1 / -1; grid-row: 2; }
   .vvm-player-rechts { display: none; }
   .vvm-player-track img { width: 40px; height: 40px; }
}
@media (hover: none) {
   .vvm-nr-icon { display: none !important; }
   .vvm-nr-zahl { display: inline !important; }
   .vvm-zeile:hover .vvm-nr { background: transparent; }
}
@media (prefers-reduced-motion: reduce) {
   .vvm-huelle.dreht .vvm-vinyl, .vvm-palme, .vvm-info, .vvm-liste { animation: none; }
   .vvm-huelle { transition: none; }
   .vvm-eq i { animation: none; height: 10px; }
}
`;
