/**
 * Die Plattenkiste: das gewählte Cover vorn, die übrigen Alben dahinter.
 *
 * Der Wechsel ist der Griff eines DJs: Die Platte gleitet in ihre Hülle, die
 * hintere Hülle wird nach oben herausgezogen, die vordere taucht ab, und die
 * neue setzt sich davor. Getauscht wird die Reihenfolge genau dann, wenn beide
 * Hüllen auseinander sind - sonst spränge das Cover sichtbar nach vorn.
 *
 * Die Anzahl der Alben ist beliebig: Der `stapel` hält ihre Reihenfolge, das
 * gewählte rückt jeweils nach vorn. Sichtbar sind die vorderen drei.
 */
import { useEffect, useRef, useState } from "react";
import { ALBEN, coverVon } from "./alben";

type Phase = "ruhe" | "einzug" | "zug" | "ablage";

const DAUER = { einzug: 320, zug: 430, ablage: 560 };

interface Props {
   /** Das gewünschte Album; ändert es sich, läuft der Griff an. */
   album: number;
   dreht: boolean;
   onWahl: (album: number) => void;
   blaettern: (schritt: number) => void;
   zeigen: string;
}

export default function Plattenkiste({ album, dreht, onWahl, blaettern, zeigen }: Props) {
   const [stapel, setStapel] = useState(() =>
      [album, ...ALBEN.map((_, i) => i).filter((i) => i !== album)]);
   const [phase, setPhase] = useState<Phase>("ruhe");
   const [ziel, setZiel] = useState(album);
   const [gezogen, setGezogen] = useState(false);
   const wisch = useRef<{ x: number; y: number } | null>(null);

   const vorn = stapel[0];
   useEffect(() => {
      // Ein Wunsch während des Griffs wartet, bis die Hülle liegt: `phase`
      // steht in den Abhängigkeiten und stösst den nächsten dann an.
      let uhr = 0;
      if (phase === "ruhe") {
         if (album === vorn) return;
         const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
         uhr = window.setTimeout(() => {
            if (ruhig) setStapel((s) => [album, ...s.filter((i) => i !== album)]);
            else { setZiel(album); setPhase("einzug"); }
         }, 0);
      } else if (phase === "einzug") {
         uhr = window.setTimeout(() => setPhase("zug"), DAUER.einzug);
      } else if (phase === "zug") {
         uhr = window.setTimeout(() => {
            setStapel((s) => [ziel, ...s.filter((i) => i !== ziel)]);
            setPhase("ablage");
         }, DAUER.zug);
      } else {
         uhr = window.setTimeout(() => { setGezogen(true); setPhase("ruhe"); }, DAUER.ablage);
      }
      return () => window.clearTimeout(uhr);
   }, [album, phase, vorn, ziel]);

   return (
      <div className={`vvm-kiste ${phase}`}
           onTouchStart={(e) => {
              wisch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
           }}
           onTouchEnd={(e) => {
              const s = wisch.current;
              wisch.current = null;
              if (!s) return;
              const dx = e.changedTouches[0].clientX - s.x;
              const dy = e.changedTouches[0].clientY - s.y;
              if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) blaettern(dx < 0 ? 1 : -1);
           }}>
         {ALBEN.map((a, i) => {
            const rang = stapel.indexOf(i);
            const klassen = [
               "vvm-huelle", `rang-${Math.min(rang, 3)}`,
               rang === 0 && dreht && phase === "ruhe" ? "dreht" : "",
               rang === 0 && gezogen && phase === "ruhe" ? "offen" : "",
               phase === "zug" && i === ziel ? "steigt" : "",
               phase === "zug" && rang === 0 ? "sinkt" : "",
            ].join(" ");
            const cover = coverVon(a);
            return (
               <div key={a.nr} className={klassen} style={{ zIndex: ALBEN.length - rang }}>
                  <div className="vvm-vinyl" aria-hidden="true">
                     <div className="vvm-vinyl-label" style={{ backgroundImage: `url(${cover})` }} />
                  </div>
                  <picture>
                     <source srcSet={cover.replace(".jpg", ".webp")} type="image/webp" />
                     <img src={cover} width={900} height={900} className="vvm-cover" draggable={false}
                          alt={rang === 0 ? `Cover: FEEL THE SOUND - VOL. ${a.nr}, VidiVerify` : ""} />
                  </picture>
                  {/* Nur für Maus und Finger; per Tastatur wählt man über
                      die Reiter darunter. */}
                  {rang > 0 && (
                     <button type="button" className="vvm-hervorziehen" tabIndex={-1}
                             aria-label={`${zeigen} VOL. ${a.nr}`} title={`${zeigen} VOL. ${a.nr}`}
                             onClick={() => onWahl(i)} />
                  )}
               </div>
            );
         })}
      </div>
   );
}
