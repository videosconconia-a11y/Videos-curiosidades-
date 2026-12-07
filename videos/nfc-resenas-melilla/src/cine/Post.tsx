import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ORO = "#ffc531";
export const AZUL_NOCHE = "#030714";
export const FUENTE = "Inter, 'Noto Color Emoji', sans-serif";

/** Grano de película determinista (cambia la semilla en cada fotograma). */
export const Grano: React.FC<{ fuerza?: number }> = ({ fuerza = 0.09 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ mixBlendMode: "overlay", opacity: fuerza * 4, pointerEvents: "none" }}>
      <svg width="100%" height="100%">
        <filter id={`g${frame}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={frame % 97} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#g${frame})`} />
      </svg>
    </AbsoluteFill>
  );
};

export const Vineta: React.FC<{ fuerza?: number }> = ({ fuerza = 0.75 }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse 75% 60% at 50% 45%, transparent 55%, rgba(0,0,0,${fuerza}) 100%)`,
      pointerEvents: "none",
    }}
  />
);

/** Bandas de cine que se abren en `abre` (fotograma global) durante `dur` fotogramas. */
export const Bandas: React.FC<{ abre: number; dur?: number; alto?: number }> = ({ abre, dur = 22, alto = 250 }) => {
  const frame = useCurrentFrame();
  const h = interpolate(frame, [abre, abre + dur], [alto, 0], { ...clamp, easing: Easing.bezier(0.7, 0, 0.2, 1) });
  return (
    <>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: h, background: "#000" }} />
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: h, background: "#000" }} />
    </>
  );
};

/** Destello anamórfico horizontal (lente panorámica). */
export const Destello: React.FC<{ y: number; x?: number; desde: number; dur?: number; color?: string; ancho?: number }> = ({
  y,
  x = 540,
  desde,
  dur = 24,
  color = "120,170,255",
  ancho = 1600,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [desde, desde + dur * 0.25, desde + dur], [0, 1, 0], clamp);
  if (p <= 0) return null;
  const dx = interpolate(frame, [desde, desde + dur], [-120, 120], clamp);
  return (
    <div style={{ position: "absolute", left: x - ancho / 2 + dx, top: y - 60, width: ancho, height: 120, mixBlendMode: "screen", opacity: p, pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse 50% 6% at 50% 50%, rgba(${color},1), rgba(${color},0.35) 35%, transparent 70%)` }} />
      <div style={{ position: "absolute", left: ancho / 2 - 70, top: -10, width: 140, height: 140, borderRadius: 999, background: `radial-gradient(circle, rgba(255,255,255,0.95), rgba(${color},0.4) 40%, transparent 70%)` }} />
    </div>
  );
};

export const Flash: React.FC<{ en: number; dur?: number; color?: string; max?: number }> = ({ en, dur = 8, color = "#fff", max = 1 }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [en, en + 1, en + dur], [0, max, 0], clamp);
  return o > 0 ? <AbsoluteFill style={{ background: color, opacity: o, pointerEvents: "none" }} /> : null;
};

/** Fundido a negro / desde negro entre planos. */
export const Fundido: React.FC<{ entrada?: number; salida?: number }> = ({ entrada = 0, salida = 0 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const a = entrada ? interpolate(frame, [0, entrada], [1, 0], clamp) : 0;
  const b = salida ? interpolate(frame, [durationInFrames - salida, durationInFrames], [0, 1], clamp) : 0;
  const o = Math.max(a, b);
  return o > 0 ? <AbsoluteFill style={{ background: "#000", opacity: o }} /> : null;
};

/** Subtítulos de estilo cine: blancos, sin caja, palabra activa en oro. */
export const SubCine: React.FC<{ texto: string; dur: number }> = ({ texto, dur }) => {
  const frame = useCurrentFrame();
  const palabras = texto.split(" ");
  const total = texto.length;
  let acc = 0;
  const o = interpolate(frame, [0, 4, dur - 4, dur], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ top: 1395, bottom: "auto", height: "auto", left: 110, right: 110, width: "auto", alignItems: "center", opacity: o }}>
      <div
        style={{
          textAlign: "center",
          fontFamily: FUENTE,
          fontWeight: 700,
          fontSize: 44,
          lineHeight: 1.3,
          color: "white",
          textShadow: "0 2px 6px rgba(0,0,0,0.9), 0 0 24px rgba(0,0,0,0.7)",
        }}
      >
        {palabras.map((p, i) => {
          const ini = (acc / total) * (dur - 10);
          acc += p.length + 1;
          const on = frame >= ini;
          return (
            <span key={i} style={{ color: on && frame < ini + 7 ? ORO : on ? "white" : "rgba(255,255,255,0.4)" }}>
              {p}{" "}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
