/**
 * Die Albumliste der Musikseite - das neueste zuerst.
 *
 * Ein neues Album braucht: die Dateien aus `tools/music/aufbereiten.py`, einen
 * Eintrag hier, `public/music/<vol>/index.html` für die Facebook-Vorschau, je
 * eine Zeile in `public/404.html` und `public/sitemap.xml` und die Vorschau in
 * `public/music/index.html`, die immer das neueste Album zeigt. Danach
 * `node tools/music/teilen.mjs` für die Vorschau der einzelnen Songs.
 */
import VOL001 from "./vol001.json";
import VOL002 from "./vol002.json";

export interface Track {
   nr: string;
   titel: string;
   sprache: string;
   dauer: number;
   genre: string;
   datei: string;
   wellen: number[];
   text: string;
}

interface JeSprache { de: string; en: string }

export interface Album {
   /** Dreistellige Nummer, zugleich Teil der Adresse: `/music/vol-002`. */
   nr: string;
   tracks: Track[];
   zip: string;
   zipMb: number;
   /** Drei Farben des Verlaufs und ein Akzent, aus dem Cover genommen. */
   farben: [string, string, string, string];
   szene: "disco" | "karibik";
   /** Eigener Name des Albums, steht gross über der Zeile mit der Nummer. */
   name?: string;
   untertitel: JeSprache;
   sprachen: JeSprache;
   genre: string;
   erschienen: JeSprache;
   teilen: JeSprache;
   /** Vorsatz der Zählung. VOL. 001 behält den alten, damit seine
    *  bisherigen Zahlen weiterlaufen. */
   zaehlung: string;
}

const RELEASES = "https://github.com/VidiVerify/vidiverify-music/releases/download/";

export const ALBEN: Album[] = [
   {
      nr: "002",
      tracks: VOL002,
      zip: RELEASES + "vol-002/VidiVerify-Feel-The-Sound-VOL-002.zip",
      zipMb: 111,
      farben: ["#ff8a3d", "#ff4f86", "#b04dff", "#22d3c5"],
      szene: "karibik",
      name: "Caribbean Holidays",
      untertitel: {
         de: "Ein Sommer. Acht Sprachen.",
         en: "One summer. Eight languages.",
      },
      sprachen: { de: "8 Sprachen", en: "8 languages" },
      genre: "Latin · Salsa · Reggae",
      erschienen: { de: "Erschienen 27.12.2026", en: "Released 27 Dec 2026" },
      teilen: {
         de: "FEEL THE SOUND - VOL. 002: Caribbean Holidays von VidiVerify, in acht Sprachen.",
         en: "FEEL THE SOUND - VOL. 002: Caribbean Holidays by VidiVerify, in eight languages.",
      },
      zaehlung: "music/vol-002",
   },
   {
      nr: "001",
      tracks: VOL001,
      zip: RELEASES + "vol-001/VidiVerify-Feel-The-Sound-VOL-001.zip",
      zipMb: 57,
      farben: ["#ff3ea5", "#9b5cff", "#3fb6ff", "#3fb6ff"],
      szene: "disco",
      untertitel: {
         de: "Die Features. Der Soundtrack.",
         en: "The features. The soundtrack.",
      },
      sprachen: { de: "Deutsch & Englisch", en: "German & English" },
      genre: "Pop",
      erschienen: { de: "Erschienen 02.10.2026", en: "Released 2 Oct 2026" },
      teilen: {
         de: "FEEL THE SOUND - VOL. 001: der Soundtrack zu VidiVerify.",
         en: "FEEL THE SOUND - VOL. 001: the soundtrack to VidiVerify.",
      },
      zaehlung: "music",
   },
];

export const coverVon = (a: Album) => `/music/vol-${a.nr}/cover.jpg`;
export const verlaufVon = ({ farben: [a, b, c] }: Album) =>
   `linear-gradient(90deg, ${a}, ${b} 55%, ${c})`;

/** Welches Album die Adresse meint (`#music-001`); ohne Angabe das neueste. */
export function albumAusHash(hash: string): number {
   const nr = /^#music-(\d{3})(?:-\d{2})?$/.exec(hash)?.[1];
   return Math.max(0, ALBEN.findIndex((a) => a.nr === nr));
}

/** Der geteilte Song (`#music-002-05`); `null`, wenn keiner gemeint ist. */
export function trackAusHash(hash: string): { album: number; i: number } | null {
   const m = /^#music-(\d{3})-(\d{2})$/.exec(hash);
   if (!m) return null;
   const album = ALBEN.findIndex((a) => a.nr === m[1]);
   const i = ALBEN[album]?.tracks.findIndex((t) => t.nr === m[2]) ?? -1;
   return i < 0 ? null : { album, i };
}
