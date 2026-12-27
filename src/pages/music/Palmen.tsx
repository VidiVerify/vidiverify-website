/** Wiegende Palmwedel als Schattenriss für den Kopf eines Karibik-Albums. */

/** Ein Wedel: gebogene Mittelrippe mit hängenden Fiedern, ab (0,0). */
function wedel(winkel: number, laenge: number): string {
   const rad = (winkel * Math.PI) / 180;
   const ex = Math.cos(rad) * laenge;
   const ey = Math.sin(rad) * laenge + laenge * 0.32;
   const cx = Math.cos(rad) * laenge * 0.55;
   const cy = Math.sin(rad) * laenge * 0.55 - laenge * 0.14;
   const punkt = (t: number) => [
      2 * (1 - t) * t * cx + t * t * ex,
      2 * (1 - t) * t * cy + t * t * ey,
   ];
   const f = (n: number) => n.toFixed(1);
   let d = "";
   const N = 38;
   for (let i = 2; i <= N; i++) {
      const t = i / N;
      const [x, y] = punkt(t);
      const [vx, vy] = punkt(t - 0.02);
      const richtung = Math.atan2(y - vy, x - vx);
      const l = laenge * 0.4 * Math.sin(Math.PI * (0.12 + t * 0.8));
      for (const seite of [-1, 1]) {
         const w = richtung + seite * 0.62;
         // Die Spitzen hängen: etwas Schwerkraft auf jede Fieder.
         const sx = x + Math.cos(w) * l;
         const sy = y + Math.sin(w) * l + l * 0.42;
         d += `M${f(vx)} ${f(vy)}Q${f((x + sx) / 2)} ${f((y + sy) / 2 - l * 0.16)} ${f(sx)} ${f(sy)}L${f(x)} ${f(y)}Z`;
      }
   }
   return d;
}

const LINKS = [-28, 2, 30, 58, 88].map((w, i) => wedel(w, 300 - i * 18)).join("");
const RECHTS = [208, 178, 150, 122, 92].map((w, i) => wedel(w, 320 - i * 20)).join("");

export default function Palmen() {
   return (
      <>
         <svg className="vvm-palme links" viewBox="-60 -160 420 560" aria-hidden="true">
            <path d={LINKS} />
         </svg>
         <svg className="vvm-palme rechts" viewBox="-380 -160 440 560" aria-hidden="true">
            <path d={RECHTS} />
         </svg>
      </>
   );
}
