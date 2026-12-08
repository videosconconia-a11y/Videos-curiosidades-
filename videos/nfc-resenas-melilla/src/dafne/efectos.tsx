import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";

/**
 * Capa de efectos visuales para «Apolo y Dafne»: grano de película, fugas de luz, rayos volumétricos,
 * bokeh, destellos, velas, arquitectura de la Galleria Borghese, chispas de cincel, ondas de lágrimas,
 * confeti dorado, público, ruta del laurel… Todo procedural (SVG/CSS), sin imágenes externas.
 */

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ip = (f: number, a: number[], b: number[], e: (t: number) => number = Easing.inOut(Easing.cubic)) => interpolate(f, a, b, { ...clamp, easing: e });
const ORO = "#D9B45A";
const ORO_CLARO = "#F3DFA2";

/** Grano de película (se renderiza a media resolución y se escala). */
export const Grano: React.FC<{ fuerza?: number }> = ({ fuerza = 0.07 }) => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 2) % 50;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity: fuerza * 5 }}>
      <svg width={960} height={540} style={{ width: 1920, height: 1080 }}>
        <filter id={`grano${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency={0.85} numOctaves={1} seed={seed} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={960} height={540} filter={`url(#grano${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

/** Parpadeo de proyector y rayas verticales sutiles. */
export const Proyector: React.FC = () => {
  const frame = useCurrentFrame();
  const parpadeo = 0.03 + 0.03 * random(`fl${frame}`);
  const raya = random(`r${Math.floor(frame / 6)}`);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "#FFF3D6", opacity: parpadeo * 0.4, mixBlendMode: "soft-light" }} />
      {raya > 0.6 ? <div style={{ position: "absolute", left: 200 + raya * 1500, top: 0, width: 2, height: 1080, background: "rgba(255,240,210,0.12)" }} /> : null}
    </AbsoluteFill>
  );
};

/** Fuga de luz cálida: barrido dorado para las transiciones (t local desde -dur/2 hasta dur/2). */
export const FugaDeLuz: React.FC<{ t: number; dur?: number; tono?: string }> = ({ t, dur = 44, tono = "255,196,110" }) => {
  const p = (t + dur / 2) / dur;
  if (p <= 0 || p >= 1) return null;
  const o = Math.sin(Math.PI * p);
  const x = interpolate(p, [0, 1], [-30, 130]);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      <AbsoluteFill style={{ opacity: o * 0.75, background: `radial-gradient(ellipse 45% 80% at ${x}% 40%, rgba(${tono},0.85), rgba(${tono},0.25) 40%, transparent 70%)` }} />
      <AbsoluteFill style={{ opacity: o * 0.5, background: `radial-gradient(ellipse 25% 50% at ${x + 25}% 70%, rgba(255,120,80,0.6), transparent 70%)` }} />
      <AbsoluteFill style={{ opacity: o * 0.35, background: `linear-gradient(100deg, transparent ${x - 20}%, rgba(255,250,235,0.8) ${x}%, transparent ${x + 15}%)` }} />
    </AbsoluteFill>
  );
};

/** Rayos volumétricos que caen desde arriba y oscilan despacio. */
export const Rayos: React.FC<{ x?: number; n?: number; color?: string; fuerza?: number; abre?: number }> = ({ x = 960, n = 6, color = "255,236,200", fuerza = 1, abre = 26 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      {Array.from({ length: n }).map((_, i) => {
        const ang = (i - (n - 1) / 2) * (abre / n) + Math.sin(frame / 60 + i * 1.7) * 2.5;
        const ancho = 60 + random(`ra${i}`) * 120;
        const o = (0.05 + 0.07 * random(`ro${i}`)) * (0.75 + 0.25 * Math.sin(frame / 25 + i)) * fuerza;
        return (
          <div key={i} style={{ position: "absolute", left: x - ancho / 2, top: -120, width: ancho, height: 1400, transformOrigin: "50% 0%", rotate: `${ang}deg`, background: `linear-gradient(rgba(${color},${o * 2}), rgba(${color},${o}) 50%, transparent 90%)`, filter: "blur(14px)" }} />
        );
      })}
    </AbsoluteFill>
  );
};

/** Bokeh: círculos desenfocados que flotan. */
export const Bokeh: React.FC<{ n?: number; color?: string; zona?: [number, number, number, number]; fuerza?: number; semilla?: string }> = ({ n = 18, color = "243,223,162", zona = [0, 0, 1920, 1080], fuerza = 1, semilla = "bk" }) => {
  const frame = useCurrentFrame();
  const [x0, y0, w, h] = zona;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      {Array.from({ length: n }).map((_, i) => {
        const r = 20 + random(`${semilla}r${i}`) * 70;
        const x = x0 + random(`${semilla}x${i}`) * w + Math.sin(frame / (70 + i * 3) + i) * 40;
        const y = y0 + ((random(`${semilla}y${i}`) * h - frame * (0.15 + random(`${semilla}v${i}`) * 0.3)) % h + h) % h;
        const o = (0.08 + 0.14 * random(`${semilla}o${i}`)) * (0.6 + 0.4 * Math.sin(frame / 20 + i * 2)) * fuerza;
        return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: `radial-gradient(circle, rgba(${color},${o * 1.4}) 0%, rgba(${color},${o}) 55%, rgba(${color},${o * 1.8}) 68%, transparent 72%)`, filter: "blur(2px)" }} />;
      })}
    </AbsoluteFill>
  );
};

/** Destello de cuatro puntas. */
export const Estrella: React.FC<{ x: number; y: number; t: number; tam?: number; color?: string }> = ({ x, y, t, tam = 60, color = "#FFF8E4" }) => {
  if (t <= 0 || t >= 1) return null;
  const s = Math.sin(Math.PI * t);
  return (
    <svg width={tam * 2} height={tam * 2} viewBox="-1 -1 2 2" style={{ position: "absolute", left: x - tam, top: y - tam, overflow: "visible", rotate: `${t * 90}deg`, opacity: s, pointerEvents: "none" }}>
      <path d="M0 -1 C0.06 -0.12 0.12 -0.06 1 0 C0.12 0.06 0.06 0.12 0 1 C-0.06 0.12 -0.12 0.06 -1 0 C-0.12 -0.06 -0.06 -0.12 0 -1 Z" fill={color} transform={`scale(${s})`} style={{ filter: `drop-shadow(0 0 0.08px ${color})` }} />
      <circle r={0.18 * s} fill={color} opacity={0.8} />
    </svg>
  );
};

/** Destellos que recorren una zona (brillos en el mármol o en el oro). */
export const Destellos: React.FC<{ puntos: [number, number][]; cada?: number; tam?: number; semilla?: string; color?: string; desde?: number }> = ({ puntos, cada = 26, tam = 46, semilla = "ds", color, desde = 0 }) => {
  const frame = useCurrentFrame();
  if (frame < desde) return null;
  return (
    <>
      {puntos.map(([x, y], i) => {
        const fase = Math.floor(random(`${semilla}${i}`) * cada);
        const periodo = cada * (2 + Math.floor(random(`${semilla}p${i}`) * 3));
        const t = (((frame - desde + fase * 3) % periodo) + periodo) % periodo / 22;
        return <Estrella key={i} x={x} y={y} t={t} tam={tam * (0.6 + random(`${semilla}t${i}`) * 0.6)} color={color} />;
      })}
    </>
  );
};

/** Llama de vela con su halo y parpadeo. */
export const Vela: React.FC<{ x: number; y: number; escala?: number }> = ({ x, y, escala = 1 }) => {
  const frame = useCurrentFrame();
  const f = 1 + 0.08 * Math.sin(frame * 0.9) + 0.05 * Math.sin(frame * 2.3) + 0.04 * (random(`v${frame}`) - 0.5);
  const lado = Math.sin(frame * 0.5) * 3;
  return (
    <div style={{ position: "absolute", left: x, top: y, scale: String(escala), pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: -260, top: -300, width: 520, height: 520, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,190,100,0.35), rgba(255,160,60,0.1) 45%, transparent 70%)", scale: String(f), mixBlendMode: "screen" }} />
      <div style={{ position: "absolute", left: -22, top: 0, width: 44, height: 150, background: "linear-gradient(90deg, #D9CDB2, #F5EEDC 40%, #BFB197)", borderRadius: "4px 4px 2px 2px" }} />
      <div style={{ position: "absolute", left: -2, top: -14, width: 3, height: 16, background: "#2A1D12" }} />
      <svg width={40} height={70} viewBox="-20 -60 40 70" style={{ position: "absolute", left: -20, top: -68, overflow: "visible" }}>
        <path d={`M0 6 C-12 -4 -10 -26 ${lado} ${-58 * f} C10 -26 12 -4 0 6 Z`} fill="url(#llama)" />
        <path d={`M0 4 C-5 -2 -5 -14 ${lado * 0.6} ${-30 * f} C5 -14 5 -2 0 4 Z`} fill="#FFFBEA" />
        <defs>
          <radialGradient id="llama" cx="0.5" cy="0.8" r="0.8">
            <stop offset="0" stopColor="#FFF4C8" />
            <stop offset="0.5" stopColor="#FFB547" />
            <stop offset="1" stopColor="#E0581E" stopOpacity={0.2} />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
};

/** Luz de vela que tiñe toda la escena (parpadeo cálido). */
export const LuzDeVela: React.FC<{ x: number; y: number; fuerza?: number }> = ({ x, y, fuerza = 1 }) => {
  const frame = useCurrentFrame();
  const f = 0.85 + 0.1 * Math.sin(frame * 0.9) + 0.05 * Math.sin(frame * 2.3);
  return <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "soft-light", opacity: fuerza * f, background: `radial-gradient(circle at ${x}px ${y}px, rgba(255,190,110,0.9), rgba(255,150,60,0.25) 35%, rgba(0,0,0,0.5) 85%)` }} />;
};

/** Sala de la Galleria Borghese: hornacinas, pilastras y cornisa en penumbra, con paralaje. */
export const Galeria: React.FC<{ dx?: number; luz?: number }> = ({ dx = 0, luz = 1 }) => (
  <AbsoluteFill style={{ pointerEvents: "none", opacity: 0.55 * luz, translate: `${dx}px 0` }}>
    <svg width={2400} height={1080} viewBox="0 0 2400 1080" style={{ position: "absolute", left: -240 }}>
      <defs>
        <linearGradient id="hornacina" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A2C1E" />
          <stop offset="1" stopColor="#120C07" />
        </linearGradient>
        <linearGradient id="pilastra" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2A1F15" />
          <stop offset="0.5" stopColor="#4A3826" />
          <stop offset="1" stopColor="#1E160E" />
        </linearGradient>
      </defs>
      <rect x={0} y={90} width={2400} height={30} fill="#3E2F20" />
      <rect x={0} y={120} width={2400} height={10} fill="#5A4430" />
      {[140, 600, 1700, 2160].map((x, i) => (
        <g key={i}>
          <path d={`M${x} 820 L${x} 340 A110 110 0 0 1 ${x + 220} 340 L${x + 220} 820 Z`} fill="url(#hornacina)" stroke="#5A4430" strokeWidth={4} />
          <ellipse cx={x + 110} cy={520} rx={40} ry={50} fill="#4A3B2C" opacity={0.6} />
          <path d={`M${x + 70} 820 C${x + 70} 640 ${x + 80} 580 ${x + 110} 570 C${x + 140} 580 ${x + 150} 640 ${x + 150} 820 Z`} fill="#4A3B2C" opacity={0.6} />
        </g>
      ))}
      {[420, 880, 1520, 1980].map((x, i) => (
        <rect key={i} x={x} y={130} width={60} height={760} fill="url(#pilastra)" />
      ))}
      <rect x={0} y={880} width={2400} height={200} fill="#140E09" />
      <rect x={0} y={880} width={2400} height={6} fill="#3E2F20" />
      {/* suelo de mármol con losas en perspectiva */}
      {Array.from({ length: 13 }).map((_, i) => (
        <line key={i} x1={1200 + (i - 6) * 120} y1={886} x2={1200 + (i - 6) * 420} y2={1080} stroke="rgba(120,96,70,0.35)" strokeWidth={2} />
      ))}
      <line x1={0} y1={960} x2={2400} y2={960} stroke="rgba(120,96,70,0.3)" strokeWidth={2} />
    </svg>
  </AbsoluteFill>
);

/** Reflejo pulido en el suelo bajo el foco. */
export const BrilloSuelo: React.FC<{ x?: number; ancho?: number; fuerza?: number }> = ({ x = 960, ancho = 900, fuerza = 1 }) => (
  <div style={{ position: "absolute", left: x - ancho / 2, top: 940, width: ancho, height: 160, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(255,236,200,0.22), transparent 70%)", opacity: fuerza, pointerEvents: "none" }} />
);

/** Golpe de cincel: chispas y esquirlas de mármol que saltan desde un punto. */
export const Cincelada: React.FC<{ x: number; y: number; t: number; semilla: string }> = ({ x, y, t, semilla }) => {
  if (t < 0 || t > 24) return null;
  const flash = ip(t, [0, 2, 8], [0, 1, 0]);
  return (
    <div style={{ position: "absolute", left: x, top: y, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: -70, top: -70, width: 140, height: 140, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,250,235,0.95), rgba(255,220,160,0.3) 40%, transparent 70%)", opacity: flash, mixBlendMode: "screen" }} />
      {Array.from({ length: 14 }).map((_, i) => {
        const a = random(`${semilla}a${i}`) * Math.PI * 2;
        const v = 4 + random(`${semilla}v${i}`) * 9;
        const px = Math.cos(a) * v * t;
        const py = Math.sin(a) * v * t + 0.35 * t * t;
        const esquirla = i % 3 === 0;
        return <div key={i} style={{ position: "absolute", left: px, top: py, width: esquirla ? 7 : 3, height: esquirla ? 5 : 3, borderRadius: esquirla ? 1 : 2, rotate: `${t * 30 * (i % 2 ? 1 : -1)}deg`, background: esquirla ? "#EDE6D8" : "#FFE6A8", boxShadow: esquirla ? "none" : "0 0 6px #FFC860", opacity: 1 - t / 24 }} />;
      })}
    </div>
  );
};

/** Cincel y maza (silueta) que golpean. */
export const Herramientas: React.FC<{ x: number; y: number; golpe: number; opacidad: number }> = ({ x, y, golpe, opacidad }) => {
  const sube = interpolate(golpe, [0, 0.15, 1], [0, 1, 0], clamp);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: opacidad, pointerEvents: "none" }}>
      <svg width={260} height={220} viewBox="0 0 260 220" style={{ overflow: "visible" }}>
        <g transform="rotate(-35 40 40)">
          <rect x={30} y={36} width={150} height={10} rx={3} fill="#8A8E94" />
          <path d="M30 36 L10 41 L30 46 Z" fill="#C9CDD2" />
          <rect x={180} y={32} width={56} height={18} rx={6} fill="#6B4A2B" />
        </g>
        <g transform={`translate(${170 + sube * 40} ${-30 - sube * 60}) rotate(${-20 - sube * 25})`}>
          <rect x={-8} y={0} width={16} height={150} rx={6} fill="#5A3D22" />
          <rect x={-40} y={-30} width={80} height={44} rx={10} fill="#7E7A72" />
        </g>
      </svg>
    </div>
  );
};

/** Ondas en el suelo donde caen las lágrimas. */
export const Ondas: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  if (t < 0 || t > 40) return null;
  return (
    <svg width={300} height={80} viewBox="-150 -40 300 80" style={{ position: "absolute", left: x - 150, top: y - 40, overflow: "visible", pointerEvents: "none" }}>
      {[0, 8].map((d) => {
        const tt = t - d;
        if (tt < 0) return null;
        return <ellipse key={d} rx={tt * 3.2} ry={tt * 0.8} fill="none" stroke="rgba(200,226,255,0.7)" strokeWidth={2} opacity={1 - tt / 32} />;
      })}
    </svg>
  );
};

/** Confeti de hojas doradas que caen. */
export const LluviaDorada: React.FC<{ n?: number; desde?: number; semilla?: string; fuerza?: number }> = ({ n = 40, desde = 0, semilla = "ld", fuerza = 1 }) => {
  const frame = useCurrentFrame();
  const f = frame - desde;
  if (f < 0) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: n }).map((_, i) => {
        const inicio = random(`${semilla}i${i}`) * 60;
        const t = (f - inicio) / (120 + random(`${semilla}d${i}`) * 80);
        if (t < 0 || t > 1) return null;
        const x = random(`${semilla}x${i}`) * 1920 + Math.sin(t * 9 + i) * 50;
        const giro = Math.cos(t * 14 + i);
        return (
          <svg key={i} width={36} height={16} viewBox="0 -8 36 16" style={{ position: "absolute", left: x, top: -40 + t * 1160, rotate: `${t * 500 + i * 40}deg`, scale: `${giro} 1`, opacity: fuerza * (1 - t * 0.6) }}>
            <path d="M0 0 C 7 -6, 22 -6, 36 0 C 22 6, 7 6, 0 0 Z" fill={i % 3 ? ORO : ORO_CLARO} />
          </svg>
        );
      })}
    </AbsoluteFill>
  );
};

/** Público (siluetas de cabezas) que se levanta y aplaude. */
export const Publico: React.FC<{ sube: number; aplaude: number }> = ({ sube, aplaude }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: -60, right: -60, bottom: -30, height: 220, translate: `0 ${(1 - sube) * 220}px`, pointerEvents: "none" }}>
      {Array.from({ length: 16 }).map((_, i) => {
        const bote = Math.abs(Math.sin(frame / 5 + i * 1.3)) * 12 * aplaude;
        const alto = 120 + random(`pb${i}`) * 50;
        return (
          <div key={i} style={{ position: "absolute", left: i * 128 + (i % 2) * 22, bottom: 0, translate: `0 ${-bote}px` }}>
            <div style={{ width: 130, height: alto, background: "#050308", borderRadius: "65px 65px 16px 16px" }} />
            <div style={{ position: "absolute", left: 32, top: -60, width: 66, height: 76, borderRadius: 38, background: "#050308" }} />
            {aplaude > 0.2 ? (
              <>
                <div style={{ position: "absolute", left: 8 + bote, top: -20 - bote * 2, width: 20, height: 40, borderRadius: 10, background: "#050308", rotate: "-20deg" }} />
                <div style={{ position: "absolute", left: 100 - bote, top: -20 - bote * 2, width: 20, height: 40, borderRadius: 10, background: "#050308", rotate: "20deg" }} />
              </>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

/** Ruta del laurel: Aviñón → Roma → Toledo, con arco punteado y ciudades (esquema, no a escala). */
export const Ruta: React.FC<{ p: number; opacidad: number }> = ({ p, opacidad }) => {
  const ciudades = [
    { n: "AVIÑÓN", x: 1180, y: 300 },
    { n: "ROMA", x: 1540, y: 470 },
    { n: "TOLEDO", x: 420, y: 560 },
  ];
  const tramo1 = "M1180 300 Q1400 300 1540 470";
  const tramo2 = "M1540 470 Q1000 180 420 560";
  const p1 = interpolate(p, [0, 0.3], [0, 1], clamp);
  const p2 = interpolate(p, [0.3, 1], [0, 1], clamp);
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: opacidad, pointerEvents: "none" }}>
      <path d={tramo1} stroke={ORO} strokeWidth={3} fill="none" strokeDasharray="10 12" opacity={p1 > 0 ? 1 : 0} mask="url(#m1)" />
      <path d={tramo2} stroke={ORO} strokeWidth={3} fill="none" strokeDasharray="10 12" opacity={p2 > 0 ? 1 : 0} mask="url(#m2)" />
      <defs>
        <mask id="m1">
          <path d={tramo1} stroke="#fff" strokeWidth={10} fill="none" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p1} />
        </mask>
        <mask id="m2">
          <path d={tramo2} stroke="#fff" strokeWidth={10} fill="none" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p2} />
        </mask>
      </defs>
      {ciudades.map((c, i) => {
        const a = interpolate(p, [[0, 0.28, 0.95][i], [0.05, 0.33, 1][i]], [0, 1], clamp);
        return (
          <g key={c.n} opacity={a}>
            <circle cx={c.x} cy={c.y} r={10 + 30 * (1 - a)} fill="none" stroke={ORO_CLARO} strokeWidth={2} opacity={1 - a * 0.6} />
            <circle cx={c.x} cy={c.y} r={8} fill={ORO_CLARO} style={{ filter: `drop-shadow(0 0 8px ${ORO})` }} />
            <text x={c.x} y={c.y + 48} textAnchor="middle" fontFamily="Dafne Cinzel" fontSize={30} letterSpacing={6} fill={ORO_CLARO}>{c.n}</text>
          </g>
        );
      })}
    </svg>
  );
};

/** Halo giratorio de rayos (gloria). */
export const Halo: React.FC<{ x: number; y: number; r: number; fuerza: number }> = ({ x, y, r, fuerza }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", opacity: fuerza, rotate: `${frame / 3}deg`, background: "repeating-conic-gradient(rgba(243,223,162,0.35) 0deg 3deg, transparent 3deg 12deg)", maskImage: "radial-gradient(circle, #000 10%, transparent 70%)", WebkitMaskImage: "radial-gradient(circle, #000 10%, transparent 70%)", mixBlendMode: "screen", pointerEvents: "none" }} />
  );
};

/** Ornamento dorado que se dibuja (para la cartela final). */
export const Ornamento: React.FC<{ p: number; ancho?: number }> = ({ p, ancho = 700 }) => {
  const d = `M0 20 C ${ancho * 0.15} 20 ${ancho * 0.2} 0 ${ancho * 0.3} 10 C ${ancho * 0.38} 18 ${ancho * 0.44} 30 ${ancho * 0.5} 20 C ${ancho * 0.56} 30 ${ancho * 0.62} 18 ${ancho * 0.7} 10 C ${ancho * 0.8} 0 ${ancho * 0.85} 20 ${ancho} 20`;
  return (
    <svg width={ancho} height={40} viewBox={`0 0 ${ancho} 40`} style={{ overflow: "visible" }}>
      <path d={d} stroke={ORO} strokeWidth={2} fill="none" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
      <circle cx={ancho / 2} cy={20} r={6 * p} fill={ORO_CLARO} />
    </svg>
  );
};
