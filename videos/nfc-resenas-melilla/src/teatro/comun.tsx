import React from "react";
import { AbsoluteFill, Easing, Img, continueRender, delayRender, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import timings from "../timings_teatro.json";

// Una tipografía por acto (todas Google Fonts con licencia OFL, guardadas en public/fuentes).
export const F = {
  playfair: "Teatro Playfair",
  elite: "Teatro Elite",
  fell: "Teatro Fell",
  fellI: "Teatro Fell Italic",
  rye: "Teatro Rye",
  monoton: "Teatro Monoton",
  orbitron: "Teatro Orbitron",
  limelight: "Teatro Limelight",
  abril: "Teatro Abril",
  fraktur: "Teatro Fraktur",
};
if (typeof document !== "undefined") {
  const h = delayRender("fuentes del teatro");
  const caras = [
    [F.playfair, "playfair-900i.ttf", { style: "italic", weight: "900" }],
    [F.elite, "special-elite.ttf", {}],
    [F.fell, "imfell.ttf", {}],
    [F.fellI, "imfell-i.ttf", {}],
    [F.rye, "rye.ttf", {}],
    [F.monoton, "monoton.ttf", {}],
    [F.orbitron, "orbitron-900.ttf", {}],
    [F.limelight, "limelight.ttf", {}],
    [F.abril, "abril.ttf", {}],
    [F.fraktur, "unifraktur.ttf", {}],
  ] as const;
  Promise.all(caras.map(([n, f, d]) => new FontFace(n, `url(${staticFile(`fuentes/${f}`)})`, d as FontFaceDescriptors).load().then((x) => document.fonts.add(x))))
    .then(() => continueRender(h))
    .catch((e) => {
      console.error(e);
      continueRender(h);
    });
}

export const FOTO = staticFile("fotos/melilla-la-vieja-monumenta.jpg");
export const TARJETA = staticFile("tarjeta.png");
export const T = timings;
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const salida = Easing.bezier(0.16, 1, 0.3, 1);
export const ip = (f: number, a: number[], b: number[], e: (t: number) => number = salida) => interpolate(f, a, b, { ...clamp, easing: e });
export const esc = (id: string) => T.escenas.find((e) => e.id === id)!;
/** Fotogramas (relativos a la escena) de los eventos de un tipo. */
export const evf = (tipo: string, escena: string) => T.eventos.filter((e) => e.tipo === tipo && e.escena === escena).map((e) => e.f - esc(escena).from);
/** Fotograma (relativo a la escena) en que empieza la palabra idx de una línea. */
export const pf = (linea: string, idx: number, escena: string) => T.palabras.filter((p) => p.linea === linea)[idx].from - esc(escena).from;
export const muelle = (frame: number, inicio: number, fps: number, damping = 11, stiffness = 220) => {
  const t = (frame - inicio) / fps;
  if (t <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};
export const EMOJI = "'Noto Color Emoji'";

/** Aparece con muelle. */
export const Pop: React.FC<{ en: number; style?: React.CSSProperties; rot?: number; children: React.ReactNode; hasta?: number }> = ({ en, style, rot = 0, children, hasta = 1e9 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < en || frame > hasta + 8) return null;
  const p = muelle(frame, en, fps);
  const s = frame > hasta ? ip(frame, [hasta, hasta + 8], [1, 0], Easing.in(Easing.cubic)) : 1;
  return <div style={{ position: "absolute", ...style, scale: String(Math.max(0, p) * s), rotate: `${rot * p + (1 - p) * -15}deg` }}>{children}</div>;
};

/** La foto de Melilla la Vieja como decorado, con la «luz» de cada acto (filtro CSS). */
export const Decorado: React.FC<{ filtro: string; escala?: number; x?: number; y?: number; style?: React.CSSProperties }> = ({ filtro, escala = 1, x = 0, y = 0, style }) => (
  <AbsoluteFill style={{ overflow: "hidden", ...style }}>
    <Img src={FOTO} style={{ position: "absolute", height: "100%", left: "50%", top: 0, translate: `calc(-50% + ${x}px) ${y}px`, scale: String(escala), filter: filtro, objectFit: "cover", width: "auto", maxWidth: "none", aspectRatio: "4 / 3" }} />
  </AbsoluteFill>
);

/** Grano de película: puntos pseudoaleatorios que cambian cada fotograma. */
export const Grano: React.FC<{ fuerza?: number; cada?: number }> = ({ fuerza = 0.12, cada = 1 }) => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / cada);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity: fuerza * 4 }}>
      <svg width={1080} height={1920}>
        <filter id={`g${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency={0.9} numOctaves={2} seed={seed % 97} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={1080} height={1920} filter={`url(#g${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

export const Vineta: React.FC<{ fuerza?: number; color?: string }> = ({ fuerza = 0.6, color = "0,0,0" }) => (
  <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(${color},${fuerza}) 100%)` }} />
);

/** Telones de terciopelo: apertura 0 = cerrado, 1 = abierto. */
export const Telones: React.FC<{ apertura: number; conBambalina?: boolean }> = ({ apertura, conBambalina = true }) => {
  const frame = useCurrentFrame();
  const ancho = 560;
  const panel = (lado: "izq" | "der") => {
    const dx = apertura * (ancho + 40) * (lado === "izq" ? -1 : 1);
    const ondula = Math.sin(frame / 14 + (lado === "izq" ? 0 : 2)) * 4;
    return (
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          width: ancho,
          [lado === "izq" ? "left" : "right"]: -20,
          translate: `${dx}px 0`,
          background: `repeating-linear-gradient(90deg, #5A0711 0px, #A3121F ${30 + ondula}px, #C41E2C 48px, #A3121F 66px, #5A0711 96px)`,
          boxShadow: "inset 0 -80px 120px rgba(0,0,0,0.55), 0 0 60px rgba(0,0,0,0.8)",
          borderBottom: "26px solid #D4A537",
          transform: `skewX(${(lado === "izq" ? 1 : -1) * apertura * 4}deg)`,
          transformOrigin: "50% 0%",
        }}
      />
    );
  };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {panel("izq")}
      {panel("der")}
      {conBambalina ? (
        <div style={{ position: "absolute", left: -40, right: -40, top: -10, height: 170, background: "repeating-linear-gradient(90deg, #6B0A15 0 40px, #B5172A 60px, #6B0A15 100px)", borderRadius: "0 0 50% 50% / 0 0 60px 60px", borderBottom: "18px solid #D4A537", boxShadow: "0 20px 40px rgba(0,0,0,0.6)" }} />
      ) : null}
    </AbsoluteFill>
  );
};

/** Público en primera fila (siluetas de cabezas). */
export const Publico: React.FC<{ aplaude?: number; color?: string }> = ({ aplaude = 0, color = "#050307" }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: -40, right: -40, bottom: -40, height: 260 }}>
      {Array.from({ length: 11 }).map((_, i) => {
        const bote = aplaude > 0 ? Math.abs(Math.sin(frame / 4 + i * 1.3)) * 18 * aplaude : Math.sin(frame / 30 + i) * 3;
        const x = i * 108 + (i % 2) * 20;
        const alto = 150 + random(`p${i}`) * 50;
        return (
          <div key={i} style={{ position: "absolute", left: x, bottom: 0, translate: `0 ${-bote}px` }}>
            <div style={{ width: 150, height: alto, background: color, borderRadius: "75px 75px 20px 20px" }} />
            <div style={{ position: "absolute", left: 35, top: -70, width: 80, height: 90, borderRadius: 45, background: color }} />
            {aplaude > 0 ? <div style={{ position: "absolute", left: 50, top: -120 - bote, fontFamily: EMOJI, fontSize: 54, opacity: aplaude }}>{i % 3 ? "👏" : "🙌"}</div> : null}
          </div>
        );
      })}
    </div>
  );
};

/** Haz de foco (cono de luz). */
export const Foco: React.FC<{ x: number; angulo: number; color: string; alto?: number; ancho?: number; opacidad?: number }> = ({ x, angulo, color, alto = 2200, ancho = 700, opacidad = 1 }) => (
  <div style={{ position: "absolute", left: x, top: -100, width: 0, height: 0, opacity: opacidad, pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: -ancho / 2, top: 0, width: ancho, height: alto, background: `linear-gradient(${color}, transparent 85%)`, clipPath: "polygon(46% 0, 54% 0, 100% 100%, 0 100%)", rotate: `${angulo}deg`, transformOrigin: "50% 0%", filter: "blur(10px)", mixBlendMode: "screen" }} />
  </div>
);
