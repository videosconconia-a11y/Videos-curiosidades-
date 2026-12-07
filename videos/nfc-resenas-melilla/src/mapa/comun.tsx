import React from "react";
import { AbsoluteFill, Easing, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import timings from "../timings_mapa.json";

// Fuentes locales (el navegador de render no puede descargar de Google Fonts en este entorno).
const LATIN = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";
const EXT = "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF";
export const TITULAR = "Bricolage NFC";
export const SERIF = "Instrument NFC";
if (typeof document !== "undefined") {
  const h = delayRender("fuentes locales");
  const caras = [
    new FontFace(TITULAR, `url(${staticFile("fuentes/bricolage-latin.woff2")})`, { weight: "200 800", unicodeRange: LATIN }),
    new FontFace(TITULAR, `url(${staticFile("fuentes/bricolage-ext.woff2")})`, { weight: "200 800", unicodeRange: EXT }),
    new FontFace(SERIF, `url(${staticFile("fuentes/serif-latin.woff2")})`, { style: "italic", weight: "400", unicodeRange: LATIN }),
    new FontFace(SERIF, `url(${staticFile("fuentes/serif-ext.woff2")})`, { style: "italic", weight: "400", unicodeRange: EXT }),
  ];
  Promise.all(caras.map((c) => c.load().then((f) => document.fonts.add(f))))
    .then(() => continueRender(h))
    .catch((e) => {
      console.error(e);
      continueRender(h);
    });
}
export const UI = "Inter, 'Noto Color Emoji', sans-serif";
export const EMOJI = "'Noto Color Emoji'";

export const C = {
  noche: "#050a1a",
  azul: "#1f45c8",
  oro: "#ffc531",
  turquesa: "#2ee6c6",
  rojo: "#ff4b5c",
  blanco: "#ffffff",
  gris: "#8a93a8",
};
export const TELEFONO = "+34 603 11 45 26";
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = Easing.bezier(0.22, 1, 0.36, 1);

export const escena = (id: string) => timings.escenas.find((e) => e.id === id)!;
/** Fotogramas (relativos al inicio de la escena) de los eventos de un tipo. */
export const eventos = (id: string, tipo: string) => {
  const base = escena(id).from;
  return timings.eventos.filter((e) => e.escena === id && e.tipo === tipo).map((e) => e.f - base);
};

/** Muelle simple en función de fotogramas. */
export const muelle = (frame: number, inicio: number, fps: number, damping = 13, stiffness = 170) => {
  const t = (frame - inicio) / fps;
  if (t <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  if (z < 1) {
    const wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
  }
  return 1 - Math.exp(-w * t) * (1 + w * t);
};

/** Barrido con desenfoque de movimiento horizontal al entrar y salir de cada escena. */
export const Whip: React.FC<{ children: React.ReactNode; entrada?: boolean; salida?: boolean; id: string }> = ({
  children,
  entrada = true,
  salida = true,
  id,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const n = Math.round(0.13 * fps);
  const inP = entrada ? interpolate(frame, [0, n], [1, 0], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0;
  const outP = salida ? interpolate(frame, [durationInFrames - n, durationInFrames], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) }) : 0;
  const dx = inP * 420 - outP * 420;
  const blur = (inP + outP) * 60;
  return (
    <AbsoluteFill style={{ translate: `${dx}px 0`, filter: blur > 0.5 ? `url(#whip-${id})` : undefined }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id={`whip-${id}`} x="-20%" y="0" width="140%" height="100%">
          <feGaussianBlur stdDeviation={`${blur} 0`} />
        </filter>
      </svg>
      {children}
    </AbsoluteFill>
  );
};

/** Subtítulos estilo TikTok: grupos de 2–3 palabras, con pop y palabra clave en oro. */
export const SubTikTok: React.FC<{ texto: string; dur: number }> = ({ texto, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palabras = texto.split(" ");
  const grupos: string[][] = [];
  for (let i = 0; i < palabras.length; ) {
    const n = palabras[i].length <= 3 || (palabras[i + 1] ?? "").length <= 3 ? 3 : 2;
    grupos.push(palabras.slice(i, i + n));
    i += n;
  }
  const total = texto.length;
  let acc = 0;
  const tramos = grupos.map((g) => {
    const len = g.join(" ").length + 1;
    const ini = (acc / total) * (dur - 0.2 * fps);
    acc += len;
    return { g, ini, fin: (acc / total) * (dur - 0.2 * fps) };
  });
  const k = tramos.findIndex((t) => frame >= t.ini && frame < t.fin);
  const actual = tramos[k === -1 ? tramos.length - 1 : k];
  if (frame > dur) return null;
  const p = interpolate(frame - actual.ini, [0, 0.12 * fps], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2.5)) });
  const clave = (w: string) => /\d|reseña|Melilla|NFC|Google|nunca|siempre|igual/i.test(w);
  return (
    <AbsoluteFill style={{ top: 1290, height: 260, bottom: "auto", alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          fontFamily: TITULAR,
          fontWeight: 800,
          fontSize: 76,
          lineHeight: 1.05,
          textAlign: "center",
          color: "white",
          maxWidth: 860,
          scale: String(0.7 + 0.3 * p),
          opacity: Math.min(1, p * 2),
          WebkitTextStroke: "14px #000",
          paintOrder: "stroke fill",
          textShadow: "0 8px 24px rgba(0,0,0,0.5)",
          letterSpacing: -1,
        }}
      >
        {actual.g.map((w, i) => (
          <span key={i} style={{ color: clave(w) ? C.oro : "white" }}>
            {w}{" "}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const Grano: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ mixBlendMode: "overlay", opacity: 0.22, pointerEvents: "none" }}>
      <svg width="100%" height="100%">
        <filter id={`gr${frame % 29}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 29} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#gr${frame % 29})`} />
      </svg>
    </AbsoluteFill>
  );
};

export const Vineta: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 65% at 50% 45%, transparent 60%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none" }} />
);

/** Titular de marca con palabra en cursiva serif opcional. */
export const Titular: React.FC<{ children: React.ReactNode; size?: number; style?: React.CSSProperties; className?: string }> = ({
  children,
  size = 110,
  style,
  className,
}) => (
  <div
    className={className}
    style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: size, lineHeight: 0.95, letterSpacing: -2, color: "white", textAlign: "center", ...style }}
  >
    {children}
  </div>
);

export const Cursiva: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = C.oro }) => (
  <span style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, color, letterSpacing: 0 }}>{children}</span>
);
