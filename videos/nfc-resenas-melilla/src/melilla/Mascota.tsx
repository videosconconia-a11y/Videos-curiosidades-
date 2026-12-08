import React from "react";
import { interpolate } from "remotion";
import timings from "../timings_melilla.json";

/**
 * «Nefi», la tarjeta NFC con patas. Rig 2D en SVG (skills character-rigging / pose-library-design):
 * piezas independientes con pivote propio (cuerpo, brazos, piernas, ojos, pupilas, cejas, boca),
 * biblioteca de poses que se mezclan con muelle y boca sincronizada con los fonemas de la voz.
 * Espacio del dibujo: 400 x 520, pies en (200, 500).
 */

export type Pose = {
  bi: number; // brazo izquierdo: 0 colgando, 90 horizontal, 160 arriba
  bd: number; // brazo derecho
  rot: number; // inclinación del cuerpo
  y: number; // salto
  ceja: number; // -1 preocupada · 0 · 1 levantada
  mx: number; // mirada
  my: number;
  ojos: number; // apertura: 1 normal, 1.3 sorpresa, 0 = ojos felices en arco
  cara: "sonrisa" | "grin" | "o" | "seria";
  ola?: number; // saludo con la mano
};

const base: Pose = { bi: 10, bd: 10, rot: 0, y: 0, ceja: 0, mx: 0, my: 0, ojos: 1, cara: "sonrisa" };
export const POSES: Record<string, Pose> = {
  idle: base,
  saluda: { ...base, bd: 145, rot: -4, cara: "grin", ola: 1, ceja: 0.3 },
  senalaD: { ...base, bd: 98, rot: 4, mx: 7, ceja: 0.4 },
  senalaArriba: { ...base, bd: 155, bi: 15, mx: 5, my: -8, rot: 3, ceja: 0.5 },
  senalaI: { ...base, bi: 98, rot: -4, mx: -7, ceja: 0.4 },
  sorpresa: { ...base, bi: 55, bd: 55, y: -14, ceja: 1, ojos: 1.3, cara: "o" },
  feliz: { ...base, bi: 150, bd: 150, y: -26, ojos: 0, cara: "grin", ceja: 0.6 },
  piensa: { ...base, bd: 125, bi: 20, rot: 6, mx: 6, my: -7, ceja: 0.7, cara: "seria" },
  presume: { ...base, bi: 70, bd: 70, rot: 0, ceja: 0.5, cara: "grin", ojos: 0 },
  preocupa: { ...base, bi: 30, bd: 30, ceja: -1, cara: "seria", my: 4 },
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mezcla = (a: Pose, b: Pose, t: number): Pose => ({
  bi: lerp(a.bi, b.bi, t),
  bd: lerp(a.bd, b.bd, t),
  rot: lerp(a.rot, b.rot, t),
  y: lerp(a.y, b.y, t),
  ceja: lerp(a.ceja, b.ceja, t),
  mx: lerp(a.mx, b.mx, t),
  my: lerp(a.my, b.my, t),
  ojos: lerp(a.ojos, b.ojos, Math.min(1, t * 1.4)),
  cara: t < 0.5 ? a.cara : b.cara,
  ola: lerp(a.ola ?? 0, b.ola ?? 0, t),
});

/** Muelle analítico (determinista, no depende de fotogramas anteriores). */
export const muelle = (frame: number, inicio: number, fps: number, damping = 12, stiffness = 200) => {
  const t = (frame - inicio) / fps;
  if (t <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  const wd = w * Math.sqrt(Math.max(1e-6, 1 - z * z));
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};

/** Pose en un fotograma a partir de un guion de poses [[fotograma, nombre], ...] (anticipación → acción → pausa). */
export const poseEn = (frame: number, fps: number, guion: [number, string][]): Pose => {
  let i = 0;
  for (let k = 0; k < guion.length; k++) if (frame >= guion[k][0]) i = k;
  const actual = POSES[guion[i][1]];
  if (i === 0) return actual;
  const previa = POSES[guion[i - 1][1]];
  return mezcla(previa, actual, muelle(frame, guion[i][0], fps, 13, 230));
};

// --------------------------------------------------------------- boca
type Forma = { rx: number; ry: number };
const VISEMAS: Record<string, Forma> = {
  A: { rx: 19, ry: 21 },
  E: { rx: 20, ry: 13 },
  I: { rx: 23, ry: 7 },
  O: { rx: 14, ry: 17 },
  U: { rx: 10, ry: 11 },
  c: { rx: 15, ry: 9 },
  M: { rx: 17, ry: 1.5 },
};
const forma = (c: string) => VISEMAS[c] ?? null;

const Boca: React.FC<{ g: number; cara: Pose["cara"] }> = ({ g, cara }) => {
  const c = timings.boca[g] ?? "-";
  const f = forma(c);
  if (f) {
    // suaviza con el fotograma anterior para que no parpadee
    const p = forma(timings.boca[g - 1] ?? "-") ?? { rx: 14, ry: 2 };
    const rx = (f.rx * 2 + p.rx) / 3;
    const ry = (f.ry * 2 + p.ry) / 3;
    if (ry < 3) return <path d={`M${200 - rx} 258 Q200 ${262} ${200 + rx} 258`} stroke="#3A1420" strokeWidth={7} strokeLinecap="round" fill="none" />;
    return (
      <g>
        <ellipse cx={200} cy={258} rx={rx} ry={ry} fill="#5B1626" />
        <ellipse cx={200} cy={258 + ry * 0.55} rx={rx * 0.6} ry={ry * 0.35} fill="#F06A7E" />
        <path d={`M${200 - rx * 0.7} ${258 - ry * 0.75} L${200 + rx * 0.7} ${258 - ry * 0.75}`} stroke="#fff" strokeWidth={Math.min(6, ry * 0.4)} strokeLinecap="round" />
      </g>
    );
  }
  if (cara === "grin")
    return (
      <g>
        <path d="M168 246 Q200 246 232 246 Q228 286 200 287 Q172 286 168 246 Z" fill="#5B1626" />
        <path d="M184 276 Q200 268 216 276 Q210 287 200 287 Q190 287 184 276 Z" fill="#F06A7E" />
        <path d="M170 247 L230 247" stroke="#fff" strokeWidth={7} strokeLinecap="round" />
      </g>
    );
  if (cara === "o") return <ellipse cx={200} cy={262} rx={13} ry={17} fill="#5B1626" />;
  if (cara === "seria") return <path d="M182 260 Q200 256 218 260" stroke="#3A1420" strokeWidth={7} strokeLinecap="round" fill="none" />;
  return <path d="M176 252 Q200 274 224 252" stroke="#3A1420" strokeWidth={7} strokeLinecap="round" fill="none" />;
};

// --------------------------------------------------------------- accesorios
export type Sombrero = "ninguno" | "explorador" | "boina" | "casco";
const Gorro: React.FC<{ tipo: Sombrero }> = ({ tipo }) => {
  if (tipo === "explorador")
    return (
      <g transform="translate(200 66) rotate(-6)">
        <ellipse cx={0} cy={0} rx={128} ry={22} fill="#C9A36A" stroke="#14213D" strokeWidth={7} />
        <path d="M-70 0 Q-66 -70 0 -74 Q66 -70 70 0 Z" fill="#E0BD82" stroke="#14213D" strokeWidth={7} />
        <rect x={-70} y={-18} width={140} height={16} fill="#7A4A21" />
      </g>
    );
  if (tipo === "boina")
    return (
      <g transform="translate(206 70) rotate(10)">
        <ellipse cx={0} cy={-14} rx={108} ry={40} fill="#C7253E" stroke="#14213D" strokeWidth={7} />
        <rect x={-6} y={-70} width={12} height={22} rx={5} fill="#14213D" />
        <path d="M-96 0 Q0 18 96 0" stroke="#14213D" strokeWidth={7} fill="none" />
      </g>
    );
  if (tipo === "casco")
    return (
      <g transform="translate(200 72)">
        <path d="M-104 4 Q-100 -86 0 -88 Q100 -86 104 4 Z" fill="#FFC531" stroke="#14213D" strokeWidth={7} />
        <rect x={-122} y={-6} width={244} height={18} rx={9} fill="#FFC531" stroke="#14213D" strokeWidth={7} />
        <circle cx={0} cy={-46} r={22} fill="#FFF6C9" stroke="#14213D" strokeWidth={6} />
      </g>
    );
  return null;
};

// --------------------------------------------------------------- personaje
export const Mascota: React.FC<{
  x: number;
  y: number; // posición de los pies en el lienzo
  s?: number;
  pose: Pose;
  g: number; // fotograma global (boca)
  f: number; // fotograma para respiración y parpadeo
  sombrero?: Sombrero;
  linterna?: boolean;
  brilla?: number;
  espejo?: boolean;
  aplasta?: number; // squash & stretch: >0 aplasta, <0 estira
}> = ({ x, y, s = 1, pose, g, f, sombrero = "ninguno", linterna, brilla = 0, espejo, aplasta = 0 }) => {
  const respira = Math.sin(f / 13) * 3;
  const ciclo = (f + 37) % 173;
  const parpadeo = ciclo < 7 ? interpolate(ciclo, [0, 3, 7], [1, 0.08, 1]) : 1;
  const ola = (pose.ola ?? 0) * Math.sin(f / 4) * 18;
  const sy = 1 - aplasta * 0.22;
  const sx = 1 + aplasta * 0.18;
  const ojo = (cx: number) => {
    if (pose.ojos < 0.15)
      return <path key={cx} d={`M${cx - 20} 202 Q${cx} 178 ${cx + 20} 202`} stroke="#14213D" strokeWidth={8} strokeLinecap="round" fill="none" />;
    const ap = pose.ojos * parpadeo;
    return (
      <g key={cx}>
        <ellipse cx={cx} cy={196} rx={25} ry={28 * ap} fill="#fff" stroke="#14213D" strokeWidth={6} />
        {ap > 0.3 ? (
          <g>
            <circle cx={cx + pose.mx} cy={198 + pose.my} r={12} fill="#14213D" />
            <circle cx={cx + pose.mx + 4} cy={193 + pose.my} r={4} fill="#fff" />
          </g>
        ) : null}
      </g>
    );
  };
  const cejaY = 160 - pose.ceja * 12;
  return (
    <div style={{ position: "absolute", left: x - 200 * s, top: y - 520 * s, width: 400 * s, height: 520 * s, scale: espejo ? "-1 1" : undefined }}>
      <svg viewBox="-40 -40 480 580" width={480 * s} height={580 * s} style={{ position: "absolute", left: -40 * s, top: -40 * s, overflow: "visible" }}>
        {/* sombra */}
        <ellipse cx={200} cy={504} rx={110 - Math.min(60, -pose.y * 0.8)} ry={16} fill="rgba(0,0,0,0.22)" />
        <g transform={`translate(0 ${pose.y}) translate(200 500) scale(${sx} ${sy}) translate(-200 -500)`}>
          {/* piernas (pivote en la cadera) */}
          {[
            [165, -1],
            [235, 1],
          ].map(([px, lado]) => (
            <g key={px} transform={`rotate(${lado * (pose.y < -5 ? 14 : 0) + Math.sin(f / 13) * 1.5} ${px} 400)`}>
              <path d={`M${px} 395 L${px} 478`} stroke="#14213D" strokeWidth={14} strokeLinecap="round" />
              <ellipse cx={px + lado * 12} cy={484} rx={30} ry={15} fill="#14213D" />
            </g>
          ))}
          <g transform={`rotate(${pose.rot} 200 420) translate(0 ${respira})`}>
            {/* brazo izquierdo (pivote en el hombro 100,250) */}
            <g transform={`rotate(${pose.bi} 100 250)`}>
              <path d="M100 250 Q84 300 88 352" stroke="#14213D" strokeWidth={17} strokeLinecap="round" fill="none" />
              <circle cx={88} cy={360} r={18} fill="#fff" stroke="#14213D" strokeWidth={6} />
            </g>
            {/* brazo derecho */}
            <g transform={`rotate(${-pose.bd + ola} 300 250)`}>
              <path d="M300 250 Q316 300 312 352" stroke="#14213D" strokeWidth={17} strokeLinecap="round" fill="none" />
              <circle cx={312} cy={360} r={18} fill="#fff" stroke="#14213D" strokeWidth={6} />
              {linterna ? (
                <g transform="translate(312 360) rotate(-90)">
                  <rect x={-14} y={-10} width={58} height={22} rx={6} fill="#FFC531" stroke="#14213D" strokeWidth={5} />
                </g>
              ) : null}
            </g>
            {/* cuerpo: la tarjeta */}
            {brilla > 0 ? <rect x={78} y={44} width={244} height={374} rx={42} fill="none" stroke="#FFE45E" strokeWidth={18 * brilla} opacity={brilla} /> : null}
            <rect x={95} y={60} width={210} height={340} rx={30} fill="#fff" stroke="#14213D" strokeWidth={8} />
            <path d="M95 140 L95 90 Q95 60 125 60 L275 60 Q305 60 305 90 L305 140 Z" fill="#1E4FD0" />
            <text x={200} y={112} textAnchor="middle" fontSize={30} fill="#FFC531" fontFamily="DejaVu Sans">
              ★★★★★
            </text>
            <rect x={95} y={60} width={210} height={340} rx={30} fill="none" stroke="#14213D" strokeWidth={8} />
            {/* icono NFC en la barriga */}
            <g transform="translate(200 335)" stroke="#1E4FD0" strokeWidth={6} fill="none" strokeLinecap="round">
              <path d="M-10 -16 Q0 0 -10 16" />
              <path d="M2 -26 Q18 0 2 26" />
              <path d="M14 -36 Q36 0 14 36" />
              <circle cx={-24} cy={0} r={6} fill="#1E4FD0" />
            </g>
            {/* mejillas */}
            <ellipse cx={140} cy={240} rx={17} ry={10} fill="#FF9DB0" opacity={0.75} />
            <ellipse cx={260} cy={240} rx={17} ry={10} fill="#FF9DB0" opacity={0.75} />
            {/* cejas */}
            <path d={`M140 ${cejaY + 6 + pose.ceja * 4} L182 ${cejaY - pose.ceja * 2}`} stroke="#14213D" strokeWidth={8} strokeLinecap="round" />
            <path d={`M218 ${cejaY - pose.ceja * 2} L260 ${cejaY + 6 + pose.ceja * 4}`} stroke="#14213D" strokeWidth={8} strokeLinecap="round" />
            {ojo(162)}
            {ojo(238)}
            <Boca g={g} cara={pose.cara} />
            <Gorro tipo={sombrero} />
          </g>
        </g>
      </svg>
    </div>
  );
};
