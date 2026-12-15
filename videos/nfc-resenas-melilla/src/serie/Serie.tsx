import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Easing, Img, continueRender, delayRender, interpolate, random, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Motor de la «serie de 7» de NFC Melilla. Cada vídeo es un guion (audio/serie/<nombre>.json) con un tema visual
 * (paleta, tipografías, fondo, transición, subtítulos, cámara) y una escena por línea con su «layout».
 * Los tiempos salen de src/serie/timings_<nombre>.json (voz alineada palabra a palabra).
 */

// ------------------------------------------------------------------ tipos
/* eslint-disable @typescript-eslint/no-explicit-any */
type Visual = Record<string, any>;
type Linea = { id: string; escena: string; voz: string; v: Visual };
type Tema = { fondo: string[]; tinta: string; claro: string; acento: string; acento2: string; titulo: string; texto: string; decor: string; entrada: string; subs: string; camara: number };
export type Guion = { titulo: string; tema: Tema; lineas: Linea[] };
export type Tiempos = {
  fps: number;
  total: number;
  escenas: { id: string; from: number; dur: number }[];
  eventos: { escena: string; linea: string; tipo: string; k: number; f: number }[];
  lineas: { id: string; escena: string; from: number; to: number }[];
  palabras: { w: string; from: number; to: number; linea: string }[];
};

// ------------------------------------------------------------------ tipografías (Google Fonts OFL, en public/fuentes)
const FUENTES: Record<string, string> = {
  bebas: "bebas.ttf",
  spacegrotesk: "spacegrotesk-700.ttf",
  anton: "anton.ttf",
  elite: "special-elite.ttf",
  pacifico: "pacifico.ttf",
  fraunces: "fraunces-800.ttf",
  pressstart: "pressstart.ttf",
  bungee: "bungee.ttf",
  archivo: "archivo-900-expanded.ttf",
  caveat: "caveat-700.ttf",
  permanent: "permanent.ttf",
  russo: "russo.ttf",
  lobster: "lobster.ttf",
  orbitron: "orbitron-900.ttf",
  abril: "abril.ttf",
};
const fam = (k: string) => `Serie ${k}`;
if (typeof document !== "undefined") {
  const h = delayRender("fuentes serie");
  Promise.all(Object.entries(FUENTES).map(([k, f]) => new FontFace(fam(k), `url(${staticFile(`fuentes/${f}`)})`).load().then((x) => document.fonts.add(x))))
    .then(() => continueRender(h))
    .catch((e) => {
      console.error(e);
      continueRender(h);
    });
}
const EMOJI = "'Noto Color Emoji'";
const TARJETA = staticFile("tarjeta.png");
const TELEFONO = "+34 603 11 45 26";

// ------------------------------------------------------------------ utilidades
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const salida = Easing.bezier(0.16, 1, 0.3, 1);
const ip = (f: number, a: number[], b: number[], e: (t: number) => number = salida) => interpolate(f, a, b, { ...clamp, easing: e });
const muelle = (frame: number, inicio: number, fps: number, damping = 11, stiffness = 200) => {
  const t = (frame - inicio) / fps;
  if (t <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};
const norm = (w: string) =>
  w
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
const oscuro = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 140;
};

type Ctx = { tema: Tema; T: Tiempos; linea: Linea; i: number; bg: string; fg: string; dur: number; ev: (tipo: string) => number[]; ev1: (tipo: string, def?: number) => number; palabras: { w: string; from: number; to: number }[] };
const C = React.createContext<Ctx>(null as unknown as Ctx);
const useC = () => React.useContext(C);

/** Aparece con muelle. */
const Pop: React.FC<{ en: number; style?: React.CSSProperties; rot?: number; children: React.ReactNode }> = ({ en, style, rot = 0, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < en) return null;
  const p = muelle(frame, en, fps);
  return <div style={{ position: "absolute", ...style, scale: String(Math.max(0, p)), rotate: `${rot * p + (1 - p) * -14}deg` }}>{children}</div>;
};

const Emoji: React.FC<{ e: string; tam: number; style?: React.CSSProperties }> = ({ e, tam, style }) => <div style={{ fontFamily: EMOJI, fontSize: tam, lineHeight: 1, ...style }}>{e}</div>;

// ------------------------------------------------------------------ fondos por tema
const Fondo: React.FC = () => {
  const { tema, bg, i } = useC();
  const frame = useCurrentFrame();
  const d = tema.decor;
  const a = tema.acento;
  const a2 = tema.acento2;
  const capa = (style: React.CSSProperties) => <AbsoluteFill style={{ pointerEvents: "none", ...style }} />;
  return (
    <AbsoluteFill style={{ background: bg, overflow: "hidden" }}>
      {d === "lofi" ? (
        <>
          {capa({ background: `radial-gradient(circle at ${30 + Math.sin(frame / 80) * 10}% 30%, ${a}33, transparent 55%), radial-gradient(circle at 75% 80%, ${a2}33, transparent 55%)` })}
          {Array.from({ length: 26 }).map((_, k) => (
            <div key={k} style={{ position: "absolute", left: random(`lx${k}`) * 1080, top: ((random(`ly${k}`) * 1920 - frame * (0.3 + random(`lv${k}`))) % 1920 + 1920) % 1920, width: 6, height: 6, borderRadius: 3, background: "rgba(255,248,238,0.35)" }} />
          ))}
          <Grano />
        </>
      ) : null}
      {d === "periodico" ? (
        <>
          {capa({ backgroundImage: `radial-gradient(${oscuro(bg) ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.10)"} 3px, transparent 3.5px)`, backgroundSize: "18px 18px", translate: `${(frame * 0.3) % 18}px 0` })}
          {Array.from({ length: 30 }).map((_, k) => (
            <div key={k} style={{ position: "absolute", left: 60 + (k % 2) * 500, top: 80 + Math.floor(k / 2) * 120, width: 440 - random(`pl${k}`) * 160, height: 12, borderRadius: 4, background: oscuro(bg) ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.07)" }} />
          ))}
          {capa({ borderTop: `22px solid ${a}`, borderBottom: `22px solid ${a}` })}
          <Grano fuerza={0.06} />
        </>
      ) : null}
      {d === "mantel" ? (
        <>
          {capa({
            backgroundImage: `repeating-linear-gradient(0deg, ${i % 2 ? "rgba(255,255,255,0.18)" : "rgba(200,16,46,0.16)"} 0 60px, transparent 60px 120px), repeating-linear-gradient(90deg, ${i % 2 ? "rgba(255,255,255,0.18)" : "rgba(200,16,46,0.16)"} 0 60px, transparent 60px 120px)`,
            translate: `0 ${(frame * 0.6) % 120}px`,
          })}
          {capa({ background: "radial-gradient(ellipse at 50% 45%, transparent 40%, rgba(60,20,10,0.35) 100%)" })}
        </>
      ) : null}
      {d === "pixel" ? (
        <>
          {Array.from({ length: 60 }).map((_, k) => {
            const v = 1 + Math.floor(random(`sv${k}`) * 4);
            return <div key={k} style={{ position: "absolute", left: Math.floor(random(`sx${k}`) * 1080 / 8) * 8, top: Math.floor((((random(`sy${k}`) * 1920 + frame * v * 2) % 1920) / 8)) * 8, width: 8, height: 8, background: k % 7 ? "#FFFFFF" : a2, opacity: 0.3 + 0.7 * (Math.floor(frame / 6 + k) % 3 === 0 ? 1 : 0.4) }} />;
          })}
          <div style={{ position: "absolute", left: -540, right: -540, top: 1250, height: 900, perspective: 600, overflow: "hidden" }}>
            <div style={{ position: "absolute", inset: 0, transform: "rotateX(60deg)", transformOrigin: "50% 0%", backgroundImage: `linear-gradient(${a2}88 3px, transparent 3px), linear-gradient(90deg, ${a2}88 3px, transparent 3px)`, backgroundSize: "90px 90px", backgroundPosition: `0 ${(frame * 4) % 90}px` }} />
          </div>
          {capa({ backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.25) 0 2px, transparent 2px 6px)" })}
        </>
      ) : null}
      {d === "limpio" ? (
        <>
          {[a, a2, "#FFFFFF"].map((c, k) => (
            <div key={k} style={{ position: "absolute", width: 700, height: 700, borderRadius: "50%", background: c, opacity: oscuro(bg) ? 0.18 : 0.35, filter: "blur(90px)", left: 540 + Math.sin(frame / 70 + k * 2) * 380 - 350, top: 960 + Math.cos(frame / 90 + k * 2.5) * 650 - 350 }} />
          ))}
          {capa({ backgroundImage: `radial-gradient(${oscuro(bg) ? "rgba(255,255,255,0.15)" : "rgba(29,53,87,0.12)"} 3px, transparent 3.5px)`, backgroundSize: "54px 54px" })}
          {Array.from({ length: 8 }).map((_, k) => (
            <div key={k} style={{ position: "absolute", left: random(`qx${k}`) * 980, top: ((random(`qy${k}`) * 2100 - frame * 1.2) % 2100 + 2100) % 2100 - 100, fontFamily: fam("bungee"), fontSize: 70 + random(`qs${k}`) * 60, color: oscuro(bg) ? "rgba(255,255,255,0.10)" : "rgba(29,53,87,0.08)", rotate: `${random(`qr${k}`) * 40 - 20}deg` }}>?</div>
          ))}
        </>
      ) : null}
      {d === "iso" ? (
        <>
          {capa({ background: `linear-gradient(160deg, ${bg}, ${oscuro(bg) ? "#120A33" : "#D9F7F0"})` })}
          {capa({ backgroundImage: `repeating-linear-gradient(30deg, ${oscuro(bg) ? "rgba(255,255,255,0.06)" : "rgba(45,27,105,0.07)"} 0 2px, transparent 2px 70px), repeating-linear-gradient(150deg, ${oscuro(bg) ? "rgba(255,255,255,0.06)" : "rgba(45,27,105,0.07)"} 0 2px, transparent 2px 70px)`, translate: `0 ${(frame * 0.5) % 140}px` })}
        </>
      ) : null}
      {d === "neon" ? (
        <>
          {capa({ background: `radial-gradient(ellipse at 50% 30%, ${a2}22, transparent 60%), radial-gradient(ellipse at 50% 100%, ${a}44, transparent 60%)` })}
          <div style={{ position: "absolute", left: -540, right: -540, top: 1300, height: 900, perspective: 500, overflow: "hidden" }}>
            <div style={{ position: "absolute", inset: 0, transform: "rotateX(65deg)", transformOrigin: "50% 0%", backgroundImage: `linear-gradient(${a}AA 3px, transparent 3px), linear-gradient(90deg, ${a}AA 3px, transparent 3px)`, backgroundSize: "110px 110px", backgroundPosition: `0 ${(frame * 3) % 110}px`, filter: `drop-shadow(0 0 6px ${a})` }} />
          </div>
          {Array.from({ length: 14 }).map((_, k) => (
            <div key={k} style={{ position: "absolute", left: random(`nx${k}`) * 1080 - 60, top: random(`ny${k}`) * 1200 - 60, width: 120, height: 120, borderRadius: "50%", background: `radial-gradient(circle, ${k % 2 ? a : a2}55, transparent 70%)`, opacity: 0.5 + 0.5 * Math.sin(frame / 20 + k) }} />
          ))}
          {capa({ backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0 2px, transparent 2px 5px)" })}
        </>
      ) : null}
      {d === "pizarra" ? (
        <>
          {capa({ background: `radial-gradient(ellipse at 30% 25%, rgba(255,255,255,0.10), transparent 50%), radial-gradient(ellipse at 75% 70%, rgba(255,255,255,0.07), transparent 55%)` })}
          {["TAPAS", "MENÚ DEL DÍA", "☕ CAFÉ", "RACIONES", "POSTRES", "PINCHOS"].map((t, k) => (
            <div key={k} style={{ position: "absolute", left: 40 + (k % 2) * 560 + random(`pz${k}`) * 80, top: 120 + k * 290, fontFamily: fam("permanent"), fontSize: 64, color: "rgba(255,255,255,0.09)", rotate: `${random(`pr${k}`) * 16 - 8}deg` }}>{t}</div>
          ))}
          {capa({ border: "26px solid #6B4423", boxShadow: "inset 0 0 0 6px #4A2E16, inset 0 0 80px rgba(0,0,0,0.6)" })}
          <Grano fuerza={0.07} />
        </>
      ) : null}
      {d === "rosa" ? (
        <>
          {capa({ background: `linear-gradient(160deg, ${bg}, ${a2}55 60%, ${a}44)` })}
          {[a, a2, "#FFFFFF"].map((c, k) => (
            <div key={k} style={{ position: "absolute", width: 640, height: 640, borderRadius: "50%", background: c, opacity: 0.3, filter: "blur(100px)", left: 540 + Math.sin(frame / 60 + k * 2) * 360 - 320, top: 900 + Math.cos(frame / 80 + k * 2.4) * 640 - 320 }} />
          ))}
          {Array.from({ length: 40 }).map((_, k) => (
            <div key={k} style={{ position: "absolute", left: random(`rx${k}`) * 1080, top: random(`ry${k}`) * 1920, fontSize: 18 + random(`rs${k}`) * 34, color: k % 3 ? "#FFFFFF" : "#FFD54A", opacity: 0.2 + 0.8 * Math.max(0, Math.sin(frame / 9 + k * 1.7)), textShadow: "0 0 10px #FFF" }}>✦</div>
          ))}
        </>
      ) : null}
      {d === "asfalto" ? (
        <>
          {capa({ background: `radial-gradient(ellipse at 50% 40%, #4A4D52, ${bg} 75%)` })}
          {capa({ left: 60, width: 18, background: "#F2C230", opacity: 0.85 })}
          {capa({ left: "auto", right: 60, width: 18, background: "#F2C230", opacity: 0.85 })}
          {Array.from({ length: 8 }).map((_, k) => (
            <div key={k} style={{ position: "absolute", left: 525, width: 30, height: 150, top: ((k * 280 + frame * 14) % 2240) - 280, background: "#F5F5F5", opacity: 0.8 }} />
          ))}
          <Grano fuerza={0.12} />
        </>
      ) : null}
      {d === "circuito" ? (
        <>
          {capa({ background: `radial-gradient(ellipse at 50% 40%, ${bg}, #03140C 80%)` })}
          <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
            {Array.from({ length: 22 }).map((_, k) => {
              const x0 = Math.floor(random(`cx0${k}`) * 12) * 90;
              const y0 = Math.floor(random(`cy0${k}`) * 21) * 90;
              const x1 = x0 + (random(`cx1${k}`) > 0.5 ? 1 : -1) * 270;
              const y1 = y0 + 360;
              const dpath = `M${x0},${y0} L${x0},${y0 + 180} L${x1},${y0 + 180} L${x1},${y1}`;
              const t = ((frame * 6 + k * 97) % 900) / 900;
              return (
                <g key={k}>
                  <path d={dpath} stroke={`${a2}55`} strokeWidth={6} fill="none" />
                  <path d={dpath} stroke={a2} strokeWidth={8} fill="none" strokeDasharray="40 900" strokeDashoffset={-t * 940} style={{ filter: `drop-shadow(0 0 8px ${a2})` }} />
                  <circle cx={x0} cy={y0} r={12} fill="none" stroke={`${a2}88`} strokeWidth={5} />
                  <circle cx={x1} cy={y1} r={12} fill="none" stroke={`${a2}88`} strokeWidth={5} />
                </g>
              );
            })}
          </svg>
        </>
      ) : null}
      {d === "postal" ? (
        <>
          {capa({ backgroundImage: "radial-gradient(rgba(120,90,50,0.10) 2px, transparent 2.5px)", backgroundSize: "26px 26px" })}
          {capa({ border: "34px solid transparent", borderImage: `repeating-linear-gradient(45deg, ${a} 0 40px, #FFFFFF 40px 70px, ${a2} 70px 110px, #FFFFFF 110px 140px) 34` })}
          <div style={{ position: "absolute", right: 70, top: 1620, width: 150, height: 180, background: "#FFF", border: `6px dashed ${a}`, rotate: "6deg", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: EMOJI, fontSize: 80 }}>🌊</div>
          <Grano fuerza={0.07} />
        </>
      ) : null}
      {d === "cuero" ? (
        <>
          {capa({ background: `radial-gradient(ellipse at 40% 30%, ${a}55, transparent 60%), radial-gradient(ellipse at 70% 90%, rgba(0,0,0,0.5), transparent 60%)` })}
          {capa({ inset: 40, border: "6px dashed rgba(255,226,190,0.35)", borderRadius: 30 })}
          <Grano fuerza={0.14} />
        </>
      ) : null}
      {d === "pista" ? (
        <>
          {capa({ background: `linear-gradient(${bg}, ${oscuro(bg) ? "#0B2B66" : "#1E5BB8"})` })}
          {capa({ inset: "120px 90px", border: "12px solid rgba(255,255,255,0.75)" })}
          {capa({ top: 620, bottom: "auto", height: 12, left: 90, right: 90, background: "rgba(255,255,255,0.75)" })}
          {capa({ top: 1300, bottom: "auto", height: 12, left: 90, right: 90, background: "rgba(255,255,255,0.75)" })}
          {capa({ left: 534, right: "auto", width: 12, top: 620, bottom: 620, background: "rgba(255,255,255,0.75)" })}
          {capa({ top: 950, bottom: "auto", height: 26, backgroundImage: "repeating-linear-gradient(90deg, rgba(20,20,20,0.7) 0 4px, transparent 4px 18px)", borderTop: "6px solid #EEE" })}
          {capa({ background: `linear-gradient(115deg, transparent 30%, rgba(255,255,255,${0.06 + 0.03 * Math.sin(frame / 30)}) 45%, transparent 60%)` })}
        </>
      ) : null}
    </AbsoluteFill>
  );
};

const Grano: React.FC<{ fuerza?: number }> = ({ fuerza = 0.08 }) => {
  const frame = useCurrentFrame();
  const s = Math.floor(frame / 2) % 40;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity: fuerza * 5 }}>
      <svg width={540} height={960} style={{ width: 1080, height: 1920 }}>
        <filter id={`gs${s}`}>
          <feTurbulence type="fractalNoise" baseFrequency={0.9} numOctaves={1} seed={s} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={540} height={960} filter={`url(#gs${s})`} />
      </svg>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ piezas comunes
const Titulo: React.FC<{ children: React.ReactNode; tam?: number; color?: string; style?: React.CSSProperties }> = ({ children, tam = 120, color, style }) => {
  const { tema, fg } = useC();
  const pixel = tema.titulo === "pressstart";
  return <div style={{ fontFamily: fam(tema.titulo), fontSize: pixel ? tam * 0.5 : tam, lineHeight: pixel ? 1.4 : 1.02, color: color ?? fg, textAlign: "center", letterSpacing: tema.titulo === "bebas" || tema.titulo === "anton" ? 2 : 0, ...style }}>{children}</div>;
};
const Texto: React.FC<{ children: React.ReactNode; tam?: number; color?: string; style?: React.CSSProperties }> = ({ children, tam = 54, color, style }) => {
  const { tema, fg } = useC();
  const pixel = tema.texto === "pressstart";
  return <div style={{ fontFamily: fam(tema.texto), fontSize: pixel ? tam * 0.5 : tam, lineHeight: pixel ? 1.6 : 1.2, color: color ?? fg, textAlign: "center", ...style }}>{children}</div>;
};

/** Ondas NFC. */
const Ondas: React.FC<{ en: number; x: number; y: number; color: string; n?: number }> = ({ en, x, y, color, n = 3 }) => {
  const frame = useCurrentFrame();
  if (frame < en) return null;
  return (
    <>
      {Array.from({ length: n }).map((_, k) => {
        const t = ((frame - en - k * 8) % 40) / 40;
        if (frame - en - k * 8 < 0) return null;
        return <div key={k} style={{ position: "absolute", left: x - 40 - t * 260, top: y - 40 - t * 260, width: 80 + t * 520, height: 80 + t * 520, borderRadius: "50%", border: `8px solid ${color}`, opacity: 1 - t }} />;
      })}
    </>
  );
};

/** Móvil con pantalla (imagen o contenido). */
const Movil: React.FC<{ ancho?: number; pantalla?: string; children?: React.ReactNode; style?: React.CSSProperties; brillo?: number }> = ({ ancho = 420, pantalla, children, style, brillo = 0 }) => {
  const alto = ancho * 2.06;
  return (
    <div style={{ position: "absolute", width: ancho, height: alto, borderRadius: ancho * 0.13, background: "#0B0B0F", padding: ancho * 0.035, boxShadow: `0 40px 80px rgba(0,0,0,0.45), 0 0 ${60 * brillo}px rgba(255,255,255,${0.6 * brillo})`, ...style }}>
      <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: ancho * 0.1, overflow: "hidden", background: "#FFF" }}>
        {pantalla ? <Img src={staticFile(pantalla)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
        {children}
      </div>
      <div style={{ position: "absolute", left: "50%", top: ancho * 0.06, width: ancho * 0.28, height: ancho * 0.06, borderRadius: 20, background: "#0B0B0F", translate: "-50% 0" }} />
    </div>
  );
};

/** La tarjeta real, con inclinación 3D y brillo que la recorre. */
const Tarjeta: React.FC<{ ancho?: number; rx?: number; ry?: number; style?: React.CSSProperties }> = ({ ancho = 560, rx = 0, ry = 0, style }) => {
  const frame = useCurrentFrame();
  const b = ((frame * 2) % 260) - 80;
  return (
    <div style={{ position: "absolute", width: ancho, height: ancho * 0.993, perspective: 1600, ...style }}>
      <div style={{ width: "100%", height: "100%", transform: `rotateX(${rx}deg) rotateY(${ry}deg)`, borderRadius: ancho * 0.05, overflow: "hidden", boxShadow: "0 40px 90px rgba(0,0,0,0.45)", position: "relative" }}>
        <Img src={TARJETA} style={{ width: "100%", height: "100%" }} />
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(115deg, transparent ${b}%, rgba(255,255,255,0.45) ${b + 8}%, transparent ${b + 16}%)` }} />
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ layouts
/** Texto cinético: la frase aparece en grupos de palabras, al ritmo de la voz. */
const Gancho: React.FC = () => {
  const { linea, palabras, tema, fg } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enf = ((linea.v.enfasis as string[]) ?? []).map(norm);
  const grupos: (typeof palabras)[] = [];
  palabras.forEach((p, k) => {
    const g = grupos[grupos.length - 1];
    if (!g || g.length >= 3 || /[.,:;?!…»]$/.test(palabras[k - 1]?.w ?? "")) grupos.push([p]);
    else g.push(p);
  });
  const gi = Math.max(0, grupos.findIndex((g, k) => frame < (grupos[k + 1]?.[0].from ?? 1e9)));
  const g = grupos[gi] ?? [];
  const e = linea.v.emoji as string | undefined;
  const ANCHO: Record<string, number> = { archivo: 0.92, bungee: 0.86, pressstart: 1.0, pacifico: 0.62, fraunces: 0.62, spacegrotesk: 0.6 };
  const k = ANCHO[tema.titulo] ?? 0.48;
  const larga = Math.max(...g.map((p) => p.w.length), 4);
  const base = tema.titulo === "pressstart" ? 70 : 168;
  const tam = Math.min(base, 940 / (larga * k));
  return (
    <AbsoluteFill>
      {e ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 260, display: "flex", justifyContent: "center", translate: `0 ${Math.sin(frame / 8) * 14}px`, scale: String(0.6 + 0.4 * muelle(frame, 0, fps)) }}>
          <Emoji e={e} tam={230} />
        </div>
      ) : null}
      <div style={{ position: "absolute", left: 60, right: 60, top: 640, bottom: 360, display: "flex", flexWrap: "wrap", alignContent: "center", justifyContent: "center", gap: "10px 28px" }}>
        {g.map((p, k) => {
          const on = frame >= p.from - 2;
          const s = on ? muelle(frame, p.from - 2, fps, 10, 260) : 0;
          const es = enf.includes(norm(p.w));
          return (
            <span key={`${gi}${k}`} style={{ display: "inline-block", scale: String(s), rotate: `${(1 - s) * (k % 2 ? 10 : -10)}deg` }}>
              <span style={{ fontFamily: fam(tema.titulo), fontSize: tam, lineHeight: tema.titulo === "pressstart" ? 1.5 : 1, color: es ? (oscuro(tema.acento) ? fg : tema.tinta) : fg, background: es ? tema.acento : "transparent", padding: es ? "0 18px" : 0, borderRadius: 14, display: "inline-block", rotate: es ? "-3deg" : "0deg", textShadow: es ? "none" : "0 8px 0 rgba(0,0,0,0.15)" }}>{p.w.replace(/[«»"]/g, "")}</span>
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Pantalla partida: ANTES arriba (frío) / DESPUÉS abajo (cálido). */
const Split: React.FC = () => {
  const { linea, ev1, tema, dur } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const des = ev1("despues", dur / 2);
  const p = muelle(frame, des - 4, fps, 13, 160);
  const mitad = (lado: "antes" | "despues") => {
    const v = linea.v[lado];
    const activo = lado === "antes" ? frame < des : frame >= des;
    const fondo = lado === "antes" ? "#2A3550" : tema.acento;
    return (
      <div style={{ position: "absolute", left: 0, right: 0, height: 960, top: lado === "antes" ? 0 : 960, background: fondo, overflow: "hidden", filter: lado === "antes" && !activo ? "grayscale(1) brightness(0.6)" : "none", translate: lado === "despues" ? `0 ${(1 - p) * 960}px` : "0 0", perspective: 1400 }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(255,255,255,0.08) 3px, transparent 3.5px)", backgroundSize: "40px 40px" }} />
        <div style={{ position: "absolute", left: 70, top: lado === "antes" ? 120 : 80, fontFamily: fam(tema.titulo), fontSize: 150, color: lado === "antes" ? "#9FB3CF" : "#FFF8EE", letterSpacing: 6 }}>{lado === "antes" ? "ANTES" : "DESPUÉS"}</div>
        <div style={{ position: "absolute", right: 80, top: lado === "antes" ? 140 : 100, translate: `0 ${Math.sin(frame / 9) * 10}px`, transform: `rotateY(${activo ? Math.sin(frame / 20) * 12 : 0}deg)` }}>
          <Emoji e={v.emoji} tam={260} />
        </div>
        <div style={{ position: "absolute", left: 70, right: 70, top: lado === "antes" ? 470 : 430, fontFamily: fam(tema.texto), fontSize: 76, lineHeight: 1.1, color: "#FFFFFF" }}>{v.texto}</div>
        {lado === "antes" && !activo ? <div style={{ position: "absolute", left: 60, right: 60, top: 520, height: 14, background: "#FF5A5A", rotate: "-4deg", scale: `${ip(frame, [des, des + 10], [0, 1])} 1`, transformOrigin: "0 50%" }} /> : null}
      </div>
    );
  };
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 940, bottom: -40, background: "#1A2238", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: fam(tema.titulo), fontSize: 300, color: "rgba(255,248,238,0.25)", scale: String(1 + 0.08 * Math.sin(frame / 6)) }}>?</div>
      </div>
      {mitad("antes")}
      {mitad("despues")}
      <div style={{ position: "absolute", left: 0, right: 0, top: 940, height: 40, background: "#FFF8EE", rotate: "-2deg", scale: `${ip(frame, [des - 4, des + 10], [0, 1.2])} 1`, boxShadow: "0 0 40px rgba(255,248,238,0.8)" }} />
    </AbsoluteFill>
  );
};

/** Mito con sello de goma. */
const Sello: React.FC = () => {
  const { linea, ev1, tema, dur } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = linea.v;
  const s = ev1("sello", dur * 0.4);
  const ver = ev1("verdad", dur * 0.7);
  const golpe = frame >= s ? Math.exp(-(frame - s) / 4) * Math.sin((frame - s) * 2.2) * 14 : 0;
  const ps = frame >= s ? ip(frame, [s, s + 5], [3, 1], Easing.in(Easing.quad)) : 0;
  return (
    <AbsoluteFill style={{ translate: `${golpe}px ${-golpe}px` }}>
      <div style={{ position: "absolute", left: 70, right: 70, top: 160, display: "flex", alignItems: "center", gap: 24 }}>
        <div style={{ background: tema.acento, color: "#FFF", fontFamily: fam(tema.titulo), fontSize: 90, padding: "0 30px", rotate: "-2deg" }}>MITO Nº {v.n}</div>
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 380, background: "#FFFDF6", border: "6px solid #111", boxShadow: "18px 18px 0 #111", padding: "60px 50px", rotate: "1deg", transform: `perspective(1400px) rotateX(${ip(frame, [0, 20], [30, 4])}deg)` }}>
        <div style={{ fontFamily: fam(tema.texto), fontSize: 82, lineHeight: 1.15, color: "#111" }}>{v.frase}</div>
        {frame >= s ? (
          <div style={{ position: "absolute", right: 30, bottom: -90, scale: String(ps), rotate: "-12deg", border: `12px solid ${tema.acento}`, borderRadius: 20, padding: "6px 36px", fontFamily: fam(tema.titulo), fontSize: 140, color: tema.acento, background: "rgba(255,253,246,0.85)", mixBlendMode: "multiply" }}>{v.sello}</div>
        ) : null}
      </div>
      {frame >= ver ? (
        <div style={{ position: "absolute", left: 60, right: 60, top: 1080, translate: `0 ${(1 - muelle(frame, ver, fps)) * 300}px` }}>
          <div style={{ display: "inline-block", background: tema.acento2, padding: "18px 30px", fontFamily: fam(tema.titulo), fontSize: 84, lineHeight: 1.05, color: "#111", rotate: "-1deg", boxShadow: "12px 12px 0 #111" }}>✔ {v.verdad}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** Lista de ingredientes en una tarjeta de receta. */
const Lista: React.FC = () => {
  const { linea, ev, tema } = useC();
  const frame = useCurrentFrame();
  const items = linea.v.items as { emoji: string; texto: string }[];
  const es = ev("item");
  return (
    <AbsoluteFill style={{ perspective: 1800 }}>
      <div style={{ position: "absolute", left: 70, right: 70, top: 230, height: 1230, background: "#FFFDF7", borderRadius: 30, boxShadow: "0 40px 80px rgba(60,20,10,0.35)", transform: `rotateX(${ip(frame, [0, 24], [40, 8])}deg) rotateZ(-2deg)`, padding: 60, backgroundImage: "repeating-linear-gradient(transparent 0 118px, rgba(200,16,46,0.15) 118px 121px)" }}>
        <div style={{ fontFamily: fam(tema.titulo), fontSize: 130, color: tema.acento, textAlign: "center" }}>{linea.v.titulo}</div>
        {items.map((it, k) => {
          const en = es[k] ?? 1e9;
          const p = ip(frame, [en - 3, en + 10], [0, 1]);
          return (
            <div key={k} style={{ display: "flex", alignItems: "center", gap: 30, marginTop: 70, opacity: p, translate: `${(1 - p) * -120}px 0` }}>
              <Emoji e={it.emoji} tam={130} />
              <div style={{ fontFamily: fam(tema.texto), fontSize: 70, color: tema.tinta, flex: 1 }}>{it.texto}</div>
              <svg width={80} height={80} viewBox="0 0 80 80">
                <path d="M12 44 L32 62 L68 18" stroke={tema.acento2} strokeWidth={12} fill="none" strokeLinecap="round" strokeDasharray={100} strokeDashoffset={100 * (1 - ip(frame, [en + 6, en + 18], [0, 1]))} />
              </svg>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Paso numerado con objetos que aparecen sobre platos. */
const Paso: React.FC = () => {
  const { linea, ev, ev1, tema, fg } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = linea.v;
  const pa = ev1("paso", 0);
  const es = ev("e");
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 200, display: "flex", justifyContent: "center", scale: String(muelle(frame, pa - 3, fps)) }}>
        <div style={{ width: 300, height: 300, borderRadius: "50%", background: tema.acento, border: "12px solid #FFF4E0", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fam("fraunces"), fontSize: 210, color: "#FFF4E0", boxShadow: "0 20px 40px rgba(0,0,0,0.25)" }}>{v.n}</div>
      </div>
      <Titulo tam={120} style={{ position: "absolute", left: 40, right: 40, top: 560, color: fg }}>{v.titulo}</Titulo>
      {(v.emojis as string[]).map((e, k) => (
        <Pop key={k} en={es[k] ?? 1e9} style={{ left: 90 + k * 310, top: 900 }} rot={k % 2 ? 8 : -8}>
          <div style={{ width: 280, height: 280, borderRadius: "50%", background: "#FFFFFF", border: `10px solid ${tema.acento}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 18px 30px rgba(0,0,0,0.25)" }}>
            <Emoji e={e} tam={150} />
          </div>
        </Pop>
      ))}
    </AbsoluteFill>
  );
};

/** El toque: tarjeta y móvil que se acerca; la pantalla de reseña se abre. */
const Toque: React.FC = () => {
  const { linea, ev1, tema, fg, dur } = useC();
  const frame = useCurrentFrame();
  const v = linea.v;
  const t = ev1("toque", dur * 0.5);
  const acerca = ip(frame, [t - 30, t], [0, 1]);
  const abierto = frame >= t;
  return (
    <AbsoluteFill>
      {v.n ? <Titulo tam={110} style={{ position: "absolute", left: 0, right: 0, top: 150, color: fg }}>{`Paso ${v.n}`}</Titulo> : null}
      <Titulo tam={90} style={{ position: "absolute", left: 40, right: 40, top: 290, color: tema.acento }}>{v.titulo}</Titulo>
      <Tarjeta ancho={560} rx={30} ry={-12} style={{ left: 80, top: 640 }} />
      <Ondas en={t} x={360} y={920} color={tema.acento} />
      <Movil ancho={380} pantalla={abierto ? "pantallas/resena.png" : "pantallas/bloqueo.png"} brillo={abierto ? ip(frame, [t, t + 15], [1, 0]) : 0} style={{ left: interpolate(acerca, [0, 1], [760, 470]), top: interpolate(acerca, [0, 1], [1050, 650]), rotate: `${interpolate(acerca, [0, 1], [18, -6])}deg` }} />
    </AbsoluteFill>
  );
};

/** Pregunta frecuente en una tarjeta que gira y muestra la respuesta. */
const Pregunta: React.FC = () => {
  const { linea, ev1, tema, dur } = useC();
  const frame = useCurrentFrame();
  const v = linea.v;
  const r = ev1("respuesta", dur * 0.35);
  const giro = ip(frame, [r - 4, r + 12], [0, 180], Easing.inOut(Easing.cubic));
  const cara = (atras: boolean): React.CSSProperties => ({ position: "absolute", inset: 0, borderRadius: 50, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: atras ? "rotateY(180deg)" : "none", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 60, gap: 40, boxShadow: "0 40px 80px rgba(0,0,0,0.25)" });
  return (
    <AbsoluteFill style={{ perspective: 2200 }}>
      <div style={{ position: "absolute", left: 90, right: 90, top: 330, height: 1050, transformStyle: "preserve-3d", transform: `rotateY(${giro}deg) rotateX(${Math.sin(frame / 25) * 4}deg) translateY(${ip(frame, [0, 18], [200, 0])}px)` }}>
        <div style={{ ...cara(false), background: "#FFFFFF", border: `10px solid ${tema.tinta}` }}>
          <div style={{ background: tema.acento2, color: tema.tinta, fontFamily: fam(tema.titulo), fontSize: 60, padding: "6px 30px", borderRadius: 50 }}>PREGUNTA {v.n}</div>
          <div style={{ fontFamily: fam(tema.titulo), fontSize: 96, lineHeight: 1.1, color: tema.tinta, textAlign: "center" }}>{v.q}</div>
          <div style={{ fontFamily: fam("bungee"), fontSize: 200, color: tema.acento }}>?</div>
        </div>
        <div style={{ ...cara(true), background: tema.acento, border: "10px solid #FFFFFF" }}>
          <Emoji e={v.emoji} tam={230} />
          <div style={{ fontFamily: fam(tema.titulo), fontSize: 92, lineHeight: 1.1, color: "#FFFFFF", textAlign: "center" }}>{v.a}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ plano isométrico del local
const ISO = { ox: 540, oy: 560, s: 62 };
const iso = (x: number, y: number, z = 0): [number, number] => [ISO.ox + (x - y) * ISO.s * 0.866, ISO.oy + (x + y) * ISO.s * 0.5 - z * ISO.s];
const pts = (a: [number, number][]) => a.map((p) => p.join(",")).join(" ");
const Bloque: React.FC<{ x: number; y: number; w: number; d: number; h: number; color: string; lado: string; frente: string }> = ({ x, y, w, d, h, color, lado, frente }) => (
  <g>
    <polygon points={pts([iso(x, y + d, 0), iso(x + w, y + d, 0), iso(x + w, y + d, h), iso(x, y + d, h)])} fill={frente} />
    <polygon points={pts([iso(x + w, y, 0), iso(x + w, y + d, 0), iso(x + w, y + d, h), iso(x + w, y, h)])} fill={lado} />
    <polygon points={pts([iso(x, y, h), iso(x + w, y, h), iso(x + w, y + d, h), iso(x, y + d, h)])} fill={color} />
  </g>
);
const SITIOS: Record<string, { x: number; y: number; z: number }> = { caja: { x: 2.2, y: 1.4, z: 1.2 }, mesa: { x: 3.4, y: 6.4, z: 0.8 }, barra: { x: 8.4, y: 4, z: 1.3 }, puerta: { x: 6.4, y: 10, z: 1.9 } };
const Plano: React.FC = () => {
  const { linea, ev1, tema, fg } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = linea.v;
  const foco = v.foco as string;
  const pin = ev1("pin", 8);
  const s = SITIOS[foco];
  const [fx, fy] = s ? iso(s.x, s.y, s.z) : [540, 900];
  const zoom = s ? ip(frame, [0, 26], [1, 1.45], Easing.inOut(Easing.cubic)) : ip(frame, [0, 60], [0.8, 1]);
  const giro = s ? 0 : ip(frame, [0, 60], [-12, 0]);
  const mueble = tema.acento;
  const C2 = "#B8A6F0";
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, top: 300, width: 1080, height: 1300, transformOrigin: `${fx}px ${fy}px`, scale: String(zoom), translate: s ? `${(540 - fx) * ip(frame, [0, 26], [0, 0.8])}px ${(650 - fy) * ip(frame, [0, 26], [0, 0.8])}px` : "0 0", rotate: `${giro}deg` }}>
        <svg width={1080} height={1300} style={{ overflow: "visible" }}>
          {/* suelo y paredes */}
          <polygon points={pts([iso(0, 0), iso(10, 0), iso(10, 10), iso(0, 10)])} fill="#FFFFFF" />
          {Array.from({ length: 9 }).map((_, k) => (
            <g key={k}>
              <line x1={iso(k + 1, 0)[0]} y1={iso(k + 1, 0)[1]} x2={iso(k + 1, 10)[0]} y2={iso(k + 1, 10)[1]} stroke="#E3DCF7" strokeWidth={2} />
              <line x1={iso(0, k + 1)[0]} y1={iso(0, k + 1)[1]} x2={iso(10, k + 1)[0]} y2={iso(10, k + 1)[1]} stroke="#E3DCF7" strokeWidth={2} />
            </g>
          ))}
          <polygon points={pts([iso(0, 0), iso(10, 0), iso(10, 0, 3), iso(0, 0, 3)])} fill="#D9CCFF" />
          <polygon points={pts([iso(0, 0), iso(0, 10), iso(0, 10, 3), iso(0, 0, 3)])} fill="#C6B5FA" />
          {/* ventana y cuadro */}
          <polygon points={pts([iso(3, 0, 1.2), iso(6, 0, 1.2), iso(6, 0, 2.5), iso(3, 0, 2.5)])} fill="#9DE7DA" />
          <polygon points={pts([iso(0, 3, 1.4), iso(0, 5, 1.4), iso(0, 5, 2.4), iso(0, 3, 2.4)])} fill={tema.acento2} />
          {/* caja */}
          <Bloque x={1} y={1} w={3} d={1.2} h={1.1} color={mueble} lado="#5A1FC0" frente="#6B2BDB" />
          <Bloque x={2.6} y={1.1} w={0.8} d={0.6} h={1.5} color="#333" lado="#111" frente="#222" />
          {/* barra */}
          <Bloque x={8} y={1.5} w={1.3} d={5.5} h={1.2} color={mueble} lado="#5A1FC0" frente="#6B2BDB" />
          {[2.5, 4, 5.5].map((y) => (
            <Bloque key={y} x={7.1} y={y} w={0.5} d={0.5} h={0.7} color={tema.acento2} lado="#00977E" frente="#00A88C" />
          ))}
          {/* mesas */}
          {[
            [2.6, 5.8],
            [2.6, 8.2],
            [5, 7],
          ].map(([x, y], k) => (
            <g key={k}>
              <Bloque x={x - 0.6} y={y + 0.2} w={0.4} d={0.4} h={0.5} color={C2} lado="#8C78D6" frente="#9D8AE0" />
              <Bloque x={x + 1.2} y={y + 0.2} w={0.4} d={0.4} h={0.5} color={C2} lado="#8C78D6" frente="#9D8AE0" />
              <Bloque x={x} y={y} w={1} d={1} h={0.75} color="#FFFFFF" lado="#CFC6EA" frente="#E2DBF5" />
            </g>
          ))}
          {/* puerta */}
          <polygon points={pts([iso(5.8, 10), iso(7.2, 10), iso(7.2, 10, 2.3), iso(5.8, 10, 2.3)])} fill="none" stroke={tema.tinta} strokeWidth={8} />
          <polygon points={pts([iso(6, 10), iso(7, 10), iso(7, 10.2), iso(6, 10.2)])} fill={tema.acento2} />
          {/* tarjetas en cada sitio */}
          {Object.entries(SITIOS).map(([k, p]) => {
            const activa = foco === "todo" || k === foco;
            const [x, y] = iso(p.x, p.y, p.z);
            const pop = activa ? muelle(frame, foco === "todo" ? 10 + Object.keys(SITIOS).indexOf(k) * 8 : pin, fps) : 0;
            return (
              <g key={k} transform={`translate(${x} ${y}) scale(${pop})`}>
                <rect x={-26} y={-60} width={52} height={60} rx={6} fill="#2556D9" stroke="#FFF" strokeWidth={4} />
                <rect x={-26} y={-26} width={52} height={26} fill="#FFF" />
                <text x={0} y={-36} textAnchor="middle" fontSize={20} fill="#FFD54A">★★★</text>
              </g>
            );
          })}
        </svg>
        {/* ondas y chincheta sobre el sitio elegido */}
        {s ? (
          <>
            <Ondas en={pin} x={fx} y={fy - 30} color={tema.acento2} />
            <Pop en={pin} style={{ left: fx - 60, top: fy - 230 }}>
              <div style={{ translate: `0 ${Math.sin(frame / 6) * 10}px` }}>
                <Emoji e="📍" tam={120} />
              </div>
            </Pop>
          </>
        ) : null}
      </div>
      {v.n ? (
        <div style={{ position: "absolute", left: 60, top: 150, width: 170, height: 170, borderRadius: 34, background: tema.acento, color: "#FFF", fontFamily: fam(tema.titulo), fontSize: 120, display: "flex", alignItems: "center", justifyContent: "center", rotate: "-6deg", scale: String(muelle(frame, 0, fps)) }}>{v.n}</div>
      ) : null}
      <Titulo tam={v.n ? 92 : 104} style={{ position: "absolute", left: v.n ? 260 : 40, right: 40, top: v.n ? 175 : 150, textAlign: v.n ? "left" : "center", color: fg }}>{v.titulo}</Titulo>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ arcade
const Hud: React.FC = () => {
  const { linea, ev, ev1, tema, T, i, dur } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = linea.v;
  const modo = v.modo as string;
  const golpe = ev1("golpe", 1e9);
  const aparece = ev1("aparece", 0);
  const power = ev1("power", 1e9);
  const combos = ev("combo");
  const base = T.lineas.slice(0, i).length * 1500;
  const puntos = base + Math.round(ip(frame, [0, dur], [0, 1500], (t) => t) / 50) * 50;
  const vidas = modo === "enemigo" || modo === "laberinto" ? (frame >= golpe ? 2 : 3) : modo === "inicio" ? 3 : 3;
  const sacude = frame >= golpe && frame < golpe + 16 ? Math.sin(frame * 3) * 18 * (1 - (frame - golpe) / 16) : 0;
  const parp = Math.floor(frame / 8) % 2 === 0;
  const amarillo = tema.acento;
  const cian = tema.acento2;
  const px = (tam: number, color = "#FFF"): React.CSSProperties => ({ fontFamily: fam("pressstart"), fontSize: tam, color, lineHeight: 1.5 });
  return (
    <AbsoluteFill style={{ translate: `${sacude}px 0` }}>
      {/* HUD */}
      <div style={{ position: "absolute", left: 50, right: 50, top: 70, display: "flex", justifyContent: "space-between" }}>
        <div style={px(34)}>
          SCORE
          <br />
          <span style={{ color: amarillo }}>{String(puntos).padStart(6, "0")}</span>
        </div>
        <div style={{ ...px(34), textAlign: "right" }}>
          VIDAS
          <br />
          <span style={{ color: "#FF3B5C" }}>{"♥".repeat(vidas)}</span>
          <span style={{ color: "#444" }}>{"♥".repeat(3 - vidas)}</span>
        </div>
      </div>
      {/* título */}
      <div style={{ position: "absolute", left: 40, right: 40, top: 300, textAlign: "center", ...px(64, amarillo), textShadow: `6px 6px 0 #FF2E97`, scale: String(muelle(frame, 0, fps, 9, 300)) }}>{v.titulo}</div>
      <div style={{ position: "absolute", left: 80, right: 80, top: 460, textAlign: "center", ...px(36, cian), border: `6px solid ${cian}`, padding: "24px 20px", background: "rgba(0,0,0,0.5)" }}>{v.texto}</div>
      {/* laberinto */}
      {modo === "laberinto" ? (
        <svg width={1080} height={900} style={{ position: "absolute", left: 0, top: 700 }}>
          {Array.from({ length: 40 }).map((_, k) => {
            const x = 140 + (k % 8) * 100;
            const y = 40 + Math.floor(k / 8) * 140;
            const h = random(`lb${k}`) > 0.5;
            return <rect key={k} x={x} y={y} width={h ? 100 : 16} height={h ? 16 : 140} fill="#3B4BFF" opacity={ip(frame, [k, k + 6], [0, 1])} />;
          })}
          <circle cx={190 + ((frame * 6) % 700)} cy={110 + Math.floor(frame / 40) % 4 * 140} r={30} fill={amarillo} />
        </svg>
      ) : null}
      {/* sprite */}
      {modo !== "laberinto" ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: modo === "jefe" ? 760 : 820, display: "flex", justifyContent: "center", translate: `${modo === "enemigo" ? ip(frame, [aparece, aparece + 30], [500, 0]) : 0}px ${Math.round(Math.sin(frame / 6) * 4) * 6}px` }}>
          {v.sprite === "tarjeta" ? (
            <div style={{ position: "relative", width: 460, height: 460, padding: 16, background: `conic-gradient(from ${frame * 8}deg, #FF2E97, #FFE600, #00F0FF, #7CFF4F, #FF2E97)`, scale: String(muelle(frame, power - 4, fps, 8, 240)) }}>
              <Img src={TARJETA} style={{ width: "100%", height: "100%", imageRendering: "pixelated" }} />
            </div>
          ) : (
            <Emoji e={v.sprite} tam={modo === "jefe" ? 420 : 340} style={{ filter: `drop-shadow(12px 12px 0 #000) ${frame >= golpe && frame < golpe + 10 && parp ? "brightness(3)" : ""}` }} />
          )}
        </div>
      ) : null}
      {/* barra de vida del jefe */}
      {modo === "jefe" ? (
        <div style={{ position: "absolute", left: 140, right: 140, top: 680, height: 40, border: "6px solid #FFF", background: "#300" }}>
          <div style={{ width: `${ip(frame, [golpe, golpe + 20], [100, 10])}%`, height: "100%", background: "#FF3B5C" }} />
        </div>
      ) : null}
      {/* combos */}
      {combos.map((c, k) => (
        <Pop key={k} en={c} style={{ left: 90 + k * 310, top: 1280 }} rot={k % 2 ? 6 : -6}>
          <div style={{ ...px(40, "#111"), background: [amarillo, cian, "#7CFF4F"][k], padding: "20px 24px", boxShadow: "8px 8px 0 #000" }}>x{k + 1}</div>
        </Pop>
      ))}
      {/* impacto */}
      {frame >= golpe && frame < golpe + 30 && modo !== "jefe" ? <div style={{ position: "absolute", left: 0, right: 0, top: 640, textAlign: "center", ...px(80, "#FF3B5C"), opacity: 1 - (frame - golpe) / 30, translate: `0 ${-(frame - golpe) * 3}px` }}>-1 ♥</div> : null}
      {frame >= power ? <div style={{ position: "absolute", left: 0, right: 0, top: 1330, textAlign: "center", ...px(70, "#7CFF4F"), opacity: parp ? 1 : 0.6 }}>+1UP</div> : null}
      {modo === "inicio" ? <div style={{ position: "absolute", left: 0, right: 0, top: 1320, textAlign: "center", ...px(46), opacity: parp ? 1 : 0 }}>PRESS START</div> : null}
      {frame >= golpe && frame < golpe + 6 ? <AbsoluteFill style={{ background: modo === "jefe" ? "#FFF" : "#FF0033", opacity: 0.35 }} /> : null}
      {frame >= power && frame < power + 8 ? <AbsoluteFill style={{ background: "#FFF", opacity: 0.6 * (1 - (frame - power) / 8) }} /> : null}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ POV: primera persona en la mesa
const Mesa: React.FC = () => (
  <div style={{ position: "absolute", inset: -100, background: "repeating-linear-gradient(90deg, #3B2414 0 140px, #47301C 140px 150px, #3E2716 150px 290px)", boxShadow: "inset 0 0 300px rgba(0,0,0,0.85)" }}>
    <div style={{ position: "absolute", left: 160, top: 1120, width: 620, height: 620, borderRadius: "50%", background: "radial-gradient(circle, #F4F4F4 55%, #DADADA 56%, #FFFFFF 70%, #CFCFCF 72%)", boxShadow: "0 20px 40px rgba(0,0,0,0.5)" }}>
      <div style={{ position: "absolute", left: 220, top: 260, width: 140, height: 50, borderRadius: 25, background: "#C9A27A", rotate: "20deg", opacity: 0.7 }} />
    </div>
    <div style={{ position: "absolute", left: 860, top: 1000, width: 180, height: 180, borderRadius: "50%", border: "10px solid rgba(255,255,255,0.5)", background: "radial-gradient(circle, rgba(200,30,60,0.55), rgba(120,10,30,0.4))" }} />
  </div>
);

const Pov: React.FC = () => {
  const { linea, ev, ev1, tema, dur } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = linea.v;
  const plano = v.plano as string;
  const neon = (c: string): React.CSSProperties => ({ color: "#FFF", textShadow: `0 0 10px ${c}, 0 0 30px ${c}, 0 0 60px ${c}` });
  if (plano === "mesa" || plano === "cerca") {
    const cerca = plano === "cerca";
    const z = cerca ? ip(frame, [0, dur], [1.6, 1.75], (t) => t) : ip(frame, [0, dur], [1, 1.25], (t) => t);
    const lee = ev1("lee", 1e9);
    return (
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <AbsoluteFill style={{ scale: String(z), transformOrigin: "50% 45%" }}>
          <Mesa />
          <Tarjeta ancho={520} rx={38} ry={0} style={{ left: 280, top: 420 }} />
          <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 35%, transparent 20%, rgba(13,2,33,0.7) 80%)` }} />
          {cerca ? <div style={{ position: "absolute", left: 330, top: 870, width: ip(frame, [lee, lee + 20], [0, 420]), height: 10, background: tema.acento, boxShadow: `0 0 20px ${tema.acento}` }} /> : null}
        </AbsoluteFill>
        {plano === "mesa" ? <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center", fontFamily: fam("bebas"), fontSize: 260, ...neon(tema.acento), scale: String(muelle(frame, 0, fps, 8, 300)) }}>POV</div> : null}
      </AbsoluteFill>
    );
  }
  if (plano === "toque") {
    const t = ev1("toque", 15);
    const ap = ev1("aparece", dur * 0.6);
    const a = ip(frame, [0, t], [0, 1]);
    return (
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <AbsoluteFill style={{ scale: "1.3", transformOrigin: "50% 40%" }}>
          <Mesa />
          <Tarjeta ancho={520} rx={38} style={{ left: 280, top: 420 }} />
        </AbsoluteFill>
        <Ondas en={t} x={540} y={720} color={tema.acento2} />
        <Movil ancho={480} pantalla={frame >= ap ? "pantallas/resena.png" : "pantallas/bloqueo.png"} brillo={frame >= ap ? ip(frame, [ap, ap + 12], [1, 0]) : 0} style={{ left: interpolate(a, [0, 1], [560, 300]), top: interpolate(a, [0, 1], [1500, 560]), rotate: `${interpolate(a, [0, 1], [25, -4])}deg`, transform: `perspective(1600px) rotateX(${interpolate(a, [0, 1], [30, 10])}deg)` }} />
      </AbsoluteFill>
    );
  }
  if (plano === "estrellas" || plano === "respuesta") {
    const es = ev("estrella");
    const esc = ev1("escribe", 1e9);
    const pub = ev1("publicar", 1e9);
    const resp = ev1("respuesta", 1e9);
    const texto = String(v.texto ?? "");
    const n = Math.floor(ip(frame, [esc, esc + 40], [0, texto.length], (t) => t));
    const W = 600;
    const k = W / 690;
    return (
      <AbsoluteFill>
        <Movil ancho={W + 44} pantalla="pantallas/resena.png" style={{ left: 218, top: 360, transform: `perspective(2000px) rotateY(${Math.sin(frame / 30) * 6}deg) rotateX(6deg)` }}>
          {[0, 1, 2, 3, 4].map((s) => {
            const on = plano === "respuesta" || frame >= (es[s] ?? 1e9);
            return <div key={s} style={{ position: "absolute", left: (120 + s * 112) * k - 40, top: 850 * k - 44, width: 80, height: 80, fontSize: 82, lineHeight: "80px", textAlign: "center", color: "#FFC107", scale: on ? String(muelle(frame, plano === "respuesta" ? -20 : es[s], fps, 8, 300)) : "0" }}>★</div>;
          })}
          <div style={{ position: "absolute", left: 66 * k + 30, top: 980 * k + 26, width: 560 * k - 30, background: "#FFF", fontFamily: "Inter, Arial", fontSize: 30, color: "#222", minHeight: 40 }}>{plano === "respuesta" ? texto : texto.slice(0, n)}</div>
          {frame >= pub || plano === "respuesta" ? (
            <div style={{ position: "absolute", inset: 0, background: "rgba(255,255,255,0.92)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, opacity: plano === "respuesta" ? 1 : ip(frame, [pub, pub + 8], [0, 1]) }}>
              <div style={{ width: 160, height: 160, borderRadius: "50%", background: "#1FA855", color: "#FFF", fontSize: 110, display: "flex", alignItems: "center", justifyContent: "center", scale: String(plano === "respuesta" ? 1 : muelle(frame, pub, fps)) }}>✓</div>
              <div style={{ fontFamily: fam("spacegrotesk"), fontSize: 44, color: "#222" }}>¡Reseña publicada!</div>
            </div>
          ) : null}
          {plano === "respuesta" ? (
            <div style={{ position: "absolute", left: 20, right: 20, top: 40, background: "#FFFFFF", borderRadius: 30, boxShadow: "0 20px 40px rgba(0,0,0,0.3)", padding: 26, translate: `0 ${(1 - muelle(frame, resp - 4, fps)) * -400}px`, display: "flex", gap: 18 }}>
              <div style={{ width: 80, height: 80, borderRadius: 20, background: "linear-gradient(135deg, #2556D9, #2AD8CF)", fontFamily: EMOJI, fontSize: 48, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>🍽️</div>
              <div style={{ fontFamily: fam("spacegrotesk"), fontSize: 28, color: "#222", lineHeight: 1.25 }}>
                <b>Tu Negocio</b> te ha respondido
                <br />
                <span style={{ color: "#555" }}>«¡Mil gracias por venir! Os esperamos 😊»</span>
              </div>
            </div>
          ) : null}
        </Movil>
        {plano === "estrellas" && frame >= pub ? <Ondas en={pub} x={540} y={1000} color={tema.acento} n={2} /> : null}
      </AbsoluteFill>
    );
  }
  // salida: calle de noche con un letrero de neón y el contador de reseñas
  const mas = ev1("mas", dur * 0.6);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 140, right: 140, top: 300, height: 900, border: `10px solid ${tema.acento2}`, borderRadius: "300px 300px 0 0", boxShadow: `0 0 40px ${tema.acento2}, inset 0 0 40px ${tema.acento2}`, background: `linear-gradient(rgba(255,200,120,${0.25 + 0.05 * Math.sin(frame / 5)}), rgba(255,140,60,0.05))` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 200, textAlign: "center", fontFamily: fam("pacifico"), fontSize: 120, ...neon(tema.acento), opacity: Math.floor(frame / 4) % 9 === 0 ? 0.5 : 1 }}>Tu Negocio</div>
      <Pop en={mas} style={{ left: 0, right: 0, top: 640, display: "flex", justifyContent: "center" }}>
        <div style={{ fontFamily: fam("bebas"), fontSize: 260, ...neon("#FFC107") }}>+1 ★</div>
      </Pop>
      <div style={{ position: "absolute", left: 0, right: 0, top: 950, display: "flex", justifyContent: "center", translate: `${ip(frame, [0, dur], [-200, 200], (t) => t)}px 0` }}>
        <Emoji e="🚶" tam={260} />
      </div>
    </AbsoluteFill>
  );
};

/** Dato destacado. */
const Dato: React.FC = () => {
  const { linea, T, tema, fg } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = linea.v;
  const evs = T.eventos.filter((e) => e.linea === linea.id);
  const base = T.escenas.find((e) => e.id === linea.escena)!.from;
  const e1 = (evs[0]?.f ?? base) - base;
  const e2 = (evs[1]?.f ?? base + 30) - base;
  const pulso = 1 + 0.06 * Math.sin(frame / 5);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 280, display: "flex", justifyContent: "center" }}>
        <div style={{ width: 460, height: 460, borderRadius: "50%", background: tema.acento, display: "flex", alignItems: "center", justifyContent: "center", scale: String(muelle(frame, 0, fps) * pulso), boxShadow: `0 0 0 ${20 + 10 * Math.sin(frame / 5)}px ${tema.acento}44` }}>
          <Emoji e={v.emoji} tam={250} />
        </div>
      </div>
      <Pop en={e1 - 4} style={{ left: 40, right: 40, top: 840 }}>
        <Titulo tam={130} color={fg}>{v.titulo}</Titulo>
      </Pop>
      <Pop en={e2 - 4} style={{ left: 60, right: 60, top: 1100 }}>
        <Texto tam={70} color={fg}>{v.texto}</Texto>
      </Pop>
    </AbsoluteFill>
  );
};

/** Llamada a la acción con la tarjeta real y el teléfono (solo en pantalla). */
const Cta: React.FC = () => {
  const { linea, ev1, tema, fg } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ta = ev1("tarjeta", 4);
  const te = ev1("telefono", 40);
  const p = muelle(frame, ta - 6, fps, 10, 160);
  return (
    <AbsoluteFill>
      <Titulo tam={110} style={{ position: "absolute", left: 40, right: 40, top: 150, color: fg }}>{linea.v.titulo}</Titulo>
      <div style={{ position: "absolute", left: 230, top: 430, scale: String(p), rotate: `${(1 - p) * 30}deg` }}>
        <Tarjeta ancho={620} rx={Math.sin(frame / 20) * 10} ry={Math.cos(frame / 25) * 14} />
      </div>
      <Ondas en={ta} x={540} y={740} color={tema.acento} n={2} />
      <Pop en={te - 4} style={{ left: 60, right: 60, top: 1160, display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
        <div style={{ background: tema.acento, color: oscuro(tema.acento) ? "#FFF" : "#111", fontFamily: fam("spacegrotesk"), fontSize: 82, padding: "18px 44px", borderRadius: 80, boxShadow: "0 18px 40px rgba(0,0,0,0.3)" }}>📞 {TELEFONO}</div>
        <div style={{ fontFamily: fam("spacegrotesk"), fontSize: 54, color: fg }}>NFC Melilla · 📍 Melilla</div>
      </Pop>
    </AbsoluteFill>
  );
};

/** Cierre: dale like y síguenos. */
const Like: React.FC = () => {
  const { ev1, tema, fg } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const l = ev1("like", 10);
  const s = ev1("sigue", 30);
  const lp = muelle(frame, l - 2, fps, 7, 300);
  const siguiendo = frame >= s;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 300, display: "flex", justifyContent: "center" }}>
        <div style={{ width: 420, height: 420, borderRadius: "50%", background: frame >= l ? "#FF2D55" : "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", scale: String(0.8 + 0.25 * lp), boxShadow: frame >= l ? "0 0 80px rgba(255,45,85,0.6)" : "none" }}>
          <div style={{ fontSize: 260, color: "#FFF", lineHeight: 1 }}>♥</div>
        </div>
        {frame >= l
          ? Array.from({ length: 14 }).map((_, k) => {
              const a = (k / 14) * Math.PI * 2;
              const t = ip(frame, [l, l + 24], [0, 1]);
              return <div key={k} style={{ position: "absolute", left: 540 + Math.cos(a) * 330 * t - 24, top: 210 + Math.sin(a) * 330 * t - 24, fontSize: 52, color: k % 2 ? "#FF2D55" : tema.acento2, opacity: 1 - t }}>♥</div>;
            })
          : null}
      </div>
      <div style={{ position: "absolute", left: 40, right: 40, top: 800, height: 360, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 }}>
        <Titulo tam={tema.titulo === "bebas" || tema.titulo === "anton" ? 120 : 88} color={fg}>Dale like y síguenos</Titulo>
        <Texto tam={52} color={fg}>si te gustan nuestros vídeos</Texto>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1200, display: "flex", justifyContent: "center", scale: String(siguiendo ? muelle(frame, s - 2, fps, 8, 280) * 0.1 + 0.95 : 1) }}>
        <div style={{ background: siguiendo ? "#FFFFFF" : tema.acento, color: siguiendo ? "#111" : oscuro(tema.acento) ? "#FFF" : "#111", fontFamily: fam("spacegrotesk"), fontSize: 66, padding: "22px 60px", borderRadius: 20, border: "4px solid #111", boxShadow: "0 14px 30px rgba(0,0,0,0.3)" }}>{siguiendo ? "✓ Siguiendo" : "+ Seguir"}</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1360, textAlign: "center", fontFamily: fam("spacegrotesk"), fontSize: 50, color: fg, opacity: 0.85 }}>@nfc Melilla</div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ campaña por sectores: layouts nuevos
/** Visor de cámara (REC, fps, esquinas) para planos «grabados». */
const Visor: React.FC<{ fps?: string; color?: string }> = ({ fps: f = "120 FPS · SLOW MO", color = "#FFFFFF" }) => {
  const frame = useCurrentFrame();
  const esq = (st: React.CSSProperties) => <div style={{ position: "absolute", width: 90, height: 90, borderColor: color, borderStyle: "solid", borderWidth: 0, opacity: 0.85, ...st }} />;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {esq({ left: 50, top: 50, borderLeftWidth: 8, borderTopWidth: 8 })}
      {esq({ right: 50, top: 50, borderRightWidth: 8, borderTopWidth: 8 })}
      {esq({ left: 50, bottom: 50, borderLeftWidth: 8, borderBottomWidth: 8 })}
      {esq({ right: 50, bottom: 50, borderRightWidth: 8, borderBottomWidth: 8 })}
      <div style={{ position: "absolute", left: 90, top: 80, display: "flex", alignItems: "center", gap: 14, fontFamily: fam("spacegrotesk"), fontSize: 38, color }}>
        <div style={{ width: 30, height: 30, borderRadius: 15, background: "#FF3040", opacity: Math.floor(frame / 15) % 2 ? 0.25 : 1 }} />
        REC
      </div>
      <div style={{ position: "absolute", right: 90, top: 84, fontFamily: fam("spacegrotesk"), fontSize: 34, color }}>{f}</div>
    </AbsoluteFill>
  );
};

/** Carrera: buscar a mano (arriba, con cronómetro) frente a un toque (abajo). */
const Crono: React.FC = () => {
  const { ev1, tema, dur } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const esc = ev1("escribe", 6);
  const cansa = ev1("cansa", dur * 0.45);
  const toque = ev1("toque", dur * 0.7);
  const abre = ev1("abre", toque + 12);
  const fase2 = toque - 36;
  const seg = (Math.max(0, Math.min(frame, cansa) - esc) / fps) * 4;
  const estados: string[] = [];
  let s = "";
  for (const meta of ["bar de taps", "bar de tapas cent"]) {
    while (!meta.startsWith(s)) {
      s = s.slice(0, -1);
      estados.push(s);
    }
    while (s.length < meta.length) {
      s = meta.slice(0, s.length + 1);
      estados.push(s);
    }
  }
  const k = Math.floor((frame - esc) / 2);
  const texto = k < 0 ? "" : estados[Math.min(k, estados.length - 1)];
  const finTeclea = esc + estados.length * 2;
  const scroll = ip(frame, [finTeclea, cansa], [0, 900], (t) => t);
  const muerto = frame >= cansa;
  const p2 = muelle(frame, fase2, fps, 13, 150);
  const panel = (top: number, fondo: string): React.CSSProperties => ({ position: "absolute", left: 0, right: 0, top, height: 940, background: fondo, overflow: "hidden" });
  return (
    <AbsoluteFill>
      <div style={{ ...panel(0, "rgba(20,14,12,0.78)"), filter: muerto && frame >= fase2 ? "grayscale(1) brightness(0.55)" : "none" }}>
        <div style={{ position: "absolute", left: 60, top: 70, fontFamily: fam(tema.titulo), fontSize: 92, color: "#F3EDE2" }}>SIN TARJETA</div>
        <Movil ancho={320} style={{ left: 90, top: 210 }}>
          <div style={{ position: "absolute", inset: 0, background: "#F4F4F6" }}>
            <div style={{ position: "absolute", left: 14, right: 14, top: 70, height: 56, borderRadius: 28, background: "#FFF", boxShadow: "0 3px 10px rgba(0,0,0,0.15)", display: "flex", alignItems: "center", padding: "0 18px", fontFamily: "Inter, Arial", fontSize: 24, color: "#222", gap: 8 }}>
              🔍 {texto}
              <span style={{ width: 3, height: 28, background: "#2563EB", opacity: Math.floor(frame / 8) % 2 }} />
            </div>
            <div style={{ position: "absolute", left: 14, right: 14, top: 150, translate: `0 ${-scroll}px` }}>
              {Array.from({ length: 14 }).map((_, r) => (
                <div key={r} style={{ height: 110, marginBottom: 14, borderRadius: 16, background: "#FFF", padding: 14, display: "flex", gap: 12, opacity: frame >= finTeclea ? 1 : 0 }}>
                  <div style={{ width: 80, height: 80, borderRadius: 12, background: ["#E6D3C2", "#CFE0D8", "#D8D2E8"][r % 3] }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ height: 16, width: `${60 + random(`cr${r}`) * 35}%`, background: "#BBB", borderRadius: 8 }} />
                    <div style={{ height: 12, width: "40%", background: "#DDD", borderRadius: 6, marginTop: 14 }} />
                    <div style={{ height: 12, width: "70%", background: "#E5E5E5", borderRadius: 6, marginTop: 10 }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Movil>
        <div style={{ position: "absolute", left: 470, top: 250, width: 520, textAlign: "center" }}>
          <div style={{ fontSize: 120, fontFamily: EMOJI, rotate: `${muerto ? 0 : Math.sin(frame / 3) * 8}deg` }}>⏱️</div>
          <div style={{ fontFamily: fam("orbitron"), fontSize: 120, color: muerto ? "#FF5A5A" : "#FFD166", textShadow: `0 0 24px ${muerto ? "#FF5A5A" : "#FFD166"}` }}>{`00:${String(Math.floor(seg)).padStart(2, "0")}`}</div>
          <div style={{ fontFamily: fam("spacegrotesk"), fontSize: 34, color: "#BBB", marginTop: 8 }}>⏩ cámara rápida</div>
        </div>
        {muerto ? (
          <Pop en={cansa} style={{ left: 470, top: 640, width: 520, display: "flex", justifyContent: "center" }} rot={-6}>
            <div style={{ background: "#FF5A5A", color: "#FFF", fontFamily: fam(tema.titulo), fontSize: 52, padding: "10px 26px", borderRadius: 16, whiteSpace: "nowrap" }}>❌ Se cansa y se va</div>
          </Pop>
        ) : null}
      </div>
      <div style={{ ...panel(960, tema.acento), translate: `0 ${(1 - p2) * 960}px` }}>
        <div style={{ position: "absolute", left: 60, top: 50, fontFamily: fam(tema.titulo), fontSize: 92, color: oscuro(tema.acento) ? "#FFF" : "#1B1B1B" }}>CON TARJETA</div>
        <Tarjeta ancho={330} rx={24} ry={-10} style={{ left: 90, top: 180 }} />
        <Ondas en={toque} x={255} y={340} color="#FFFFFF" />
        <Movil ancho={210} pantalla={frame >= abre ? "pantallas/resena.png" : "pantallas/bloqueo.png"} brillo={frame >= abre ? ip(frame, [abre, abre + 12], [1, 0]) : 0} style={{ left: interpolate(ip(frame, [fase2 + 10, toque], [0, 1]), [0, 1], [760, 330]), top: interpolate(ip(frame, [fase2 + 10, toque], [0, 1]), [0, 1], [300, 150]), rotate: "-8deg" }} />
        {frame >= abre ? (
          <Pop en={abre} style={{ left: 600, top: 230, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <div style={{ width: 170, height: 170, borderRadius: "50%", background: "#1FA855", color: "#FFF", fontSize: 120, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 0 14px rgba(255,255,255,0.35)" }}>✓</div>
            <div style={{ fontFamily: fam(tema.titulo), fontSize: 60, color: oscuro(tema.acento) ? "#FFF" : "#1B1B1B" }}>1 toque</div>
          </Pop>
        ) : null}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 936, height: 48, background: "#FFF8EE", scale: `${p2} 1`, boxShadow: "0 0 30px rgba(255,248,238,0.8)" }} />
    </AbsoluteFill>
  );
};

/** Pantalla de bloqueo con notificaciones genéricas de «Nueva reseña» que se apilan. */
const Notifs: React.FC = () => {
  const { linea, ev, tema, fg } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const es = ev("notif");
  const items = linea.v.items as string[];
  const vistas = es.filter((e) => frame >= e).length;
  const vib = es.some((e) => frame >= e && frame < e + 10) ? Math.sin(frame * 2.6) * 9 : 0;
  return (
    <AbsoluteFill>
      {linea.v.titulo ? <Titulo tam={92} style={{ position: "absolute", left: 40, right: 40, top: 130, color: fg }}>{linea.v.titulo}</Titulo> : null}
      <div style={{ position: "absolute", left: 260, top: linea.v.titulo ? 380 : 250, translate: `${vib}px 0`, rotate: `${vib * 0.3}deg` }}>
        <Movil ancho={560} style={{ left: 0, top: 0 }}>
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(170deg, ${tema.acento2}, ${tema.acento} 70%, #111)` }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 110, textAlign: "center", fontFamily: fam("spacegrotesk"), fontSize: 130, color: "#FFF", letterSpacing: -2 }}>21:47</div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 270, textAlign: "center", fontFamily: fam("spacegrotesk"), fontSize: 30, color: "rgba(255,255,255,0.85)" }}>viernes</div>
          <div style={{ position: "absolute", left: 18, right: 18, top: 360, display: "flex", flexDirection: "column", gap: 16 }}>
            {items
              .slice(0, vistas)
              .map((txt, k) => ({ txt, k }))
              .reverse()
              .map(({ txt, k }) => {
                const p = muelle(frame, es[k], fps, 12, 220);
                return (
                  <div key={k} style={{ background: "rgba(255,255,255,0.9)", borderRadius: 30, padding: "18px 20px", display: "flex", gap: 16, alignItems: "center", translate: `0 ${(1 - p) * -80}px`, opacity: Math.min(1, p * 1.5), boxShadow: "0 10px 24px rgba(0,0,0,0.2)" }}>
                    <div style={{ width: 76, height: 76, borderRadius: 20, background: tema.acento, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: EMOJI, fontSize: 44, flexShrink: 0 }}>⭐</div>
                    <div style={{ flex: 1, fontFamily: fam("spacegrotesk"), color: "#1B1B1B" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28 }}>
                        <span>Nueva reseña</span>
                        <span style={{ color: "#777", fontSize: 22 }}>ahora</span>
                      </div>
                      <div style={{ fontSize: 26, color: "#444", marginTop: 4 }}>{txt}</div>
                    </div>
                  </div>
                );
              })}
          </div>
        </Movil>
      </div>
    </AbsoluteFill>
  );
};

/** Plano macro a cámara lenta: el objeto (emoji) se acerca a la tarjeta; destello y purpurina. */
const Macro: React.FC = () => {
  const { linea, ev1, tema, dur } = useC();
  const frame = useCurrentFrame();
  const t = ev1("toque", dur * 0.45);
  const ab = ev1("abre", t + 20);
  const a = ip(frame, [0, t], [0, 1], Easing.inOut(Easing.sin));
  const colores = [tema.acento, tema.acento2, "#FFD54A", "#FFFFFF"];
  return (
    <AbsoluteFill>
      <Tarjeta ancho={560} rx={18} ry={16} style={{ left: 110, top: 470, scale: String(1 + 0.04 * a) }} />
      <Ondas en={t} x={390} y={750} color={tema.acento} />
      <Emoji e={linea.v.emoji ?? "💅"} tam={520} style={{ position: "absolute", left: interpolate(a, [0, 1], [720, 420]), top: interpolate(a, [0, 1], [1250, 600]), rotate: `${interpolate(a, [0, 1], [25, -8])}deg`, filter: "drop-shadow(0 40px 40px rgba(0,0,0,0.35))" }} />
      {frame >= t
        ? Array.from({ length: 46 }).map((_, k) => {
            const ang = random(`ma${k}`) * Math.PI * 2;
            const p = ip(frame, [t, t + 34], [0, 1]);
            const d = (150 + random(`md${k}`) * 520) * p;
            return <div key={k} style={{ position: "absolute", left: 400 + Math.cos(ang) * d, top: 760 + Math.sin(ang) * d + p * p * 120, fontSize: 30 + random(`ms${k}`) * 50, color: colores[k % 4], opacity: 1 - p, rotate: `${p * 300}deg`, textShadow: `0 0 12px ${colores[k % 4]}` }}>✦</div>;
          })
        : null}
      {frame >= t ? <AbsoluteFill style={{ background: "#FFF", opacity: ip(frame, [t, t + 9], [0.85, 0]) }} /> : null}
      <Pop en={ab} style={{ left: 0, right: 0, top: 1290, display: "flex", justifyContent: "center" }}>
        <div style={{ background: "#FFFFFF", color: "#1B1B1B", fontFamily: fam(tema.titulo), fontSize: 70, padding: "14px 46px", borderRadius: 80, boxShadow: `0 0 50px ${tema.acento}` }}>✓ {linea.v.texto ?? "Reseña abierta"}</div>
      </Pop>
      <Visor />
    </AbsoluteFill>
  );
};

/** ¡Aprobado!: volante que gira, sello y confeti. */
const Volante: React.FC<{ giro: number }> = ({ giro }) => (
  <svg width={560} height={560} viewBox="-140 -140 280 280" style={{ rotate: `${giro}deg` }}>
    <circle r={120} fill="none" stroke="#1C1C1C" strokeWidth={30} />
    <circle r={120} fill="none" stroke="#3A3A3A" strokeWidth={8} strokeDasharray="6 10" />
    <circle r={38} fill="#2A2A2A" stroke="#111" strokeWidth={6} />
    {[90, 210, 330].map((a) => (
      <rect key={a} x={-14} y={30} width={28} height={82} rx={10} fill="#262626" transform={`rotate(${a - 90})`} />
    ))}
    <circle r={14} fill="#C9C9C9" />
  </svg>
);
const Aprobado: React.FC = () => {
  const { linea, ev1, tema, dur, fg } = useC();
  const frame = useCurrentFrame();
  const ap = ev1("aprobado", 10);
  const giro = frame < ap ? ip(frame, [0, ap], [-260, 0], Easing.out(Easing.cubic)) : Math.sin((frame - ap) / 6) * 6 * Math.exp(-(frame - ap) / 30);
  const ps = frame >= ap ? ip(frame, [ap, ap + 6], [3, 1], Easing.in(Easing.quad)) : 0;
  const golpe = frame >= ap ? Math.exp(-(frame - ap) / 4) * Math.sin((frame - ap) * 2.2) * 16 : 0;
  const col = [tema.acento, tema.acento2, "#FFFFFF", "#FF4D6D", "#4DD4FF"];
  return (
    <AbsoluteFill style={{ translate: `${golpe}px ${-golpe}px` }}>
      <div style={{ position: "absolute", left: 260, top: 300 }}>
        <Volante giro={giro} />
      </div>
      {frame >= ap ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 940, display: "flex", justifyContent: "center", scale: String(ps), rotate: "-6deg" }}>
          <div style={{ border: `14px solid ${tema.acento}`, borderRadius: 26, padding: "4px 44px", fontFamily: fam(tema.titulo), fontSize: 120, whiteSpace: "nowrap", color: tema.acento, background: "rgba(0,0,0,0.35)", textShadow: "0 6px 0 rgba(0,0,0,0.4)" }}>{linea.v.sello ?? "¡APROBADO!"}</div>
        </div>
      ) : null}
      {frame >= ap
        ? Array.from({ length: 90 }).map((_, k) => {
            const t0 = ap + random(`cd${k}`) * 20;
            const y = -60 + (frame - t0) * (9 + random(`cv${k}`) * 9);
            if (frame < t0 || y > 2000) return null;
            return <div key={k} style={{ position: "absolute", left: random(`cx${k}`) * 1080 + Math.sin((frame - t0) / 6 + k) * 40, top: y, width: 22, height: 36, background: col[k % 5], rotate: `${(frame - t0) * (5 + k % 7)}deg`, borderRadius: 4 }} />;
          })
        : null}
      {linea.v.titulo ? <Titulo tam={84} style={{ position: "absolute", left: 40, right: 40, top: 1230, color: fg, opacity: ip(frame, [ap + 12, ap + 22], [0, 1]) }}>{linea.v.titulo}</Titulo> : null}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1, height: dur }} />
    </AbsoluteFill>
  );
};

/** Contadores grandes que suben (o se quedan en cero). */
const Contador: React.FC = () => {
  const { linea, ev, tema } = useC();
  const frame = useCurrentFrame();
  const es = ev("cuenta");
  const cifras = linea.v.cifras as { n: number; etiqueta: string; emoji: string }[];
  return (
    <AbsoluteFill>
      {cifras.map((c, k) => {
        const en = es[k] ?? 1e9;
        const val = Math.round(ip(frame, [en, en + 26], [0, c.n], Easing.out(Easing.quad)));
        const cero = c.n === 0;
        const sh = cero && frame >= en ? Math.sin((frame - en) * 2) * Math.exp(-(frame - en) / 10) * 22 : 0;
        const color = cero ? "#FF4D4D" : tema.acento2;
        return (
          <div key={k} style={{ position: "absolute", left: 70, right: 70, top: 200 + k * 640, height: 580, borderRadius: 40, background: cero ? "rgba(60,8,14,0.85)" : "rgba(0,0,0,0.55)", border: `6px solid ${color}`, boxShadow: `0 0 40px ${color}66, inset 0 0 40px ${color}33`, opacity: ip(frame, [en - 8, en + 2], [0, 1]), translate: `${sh}px ${(1 - ip(frame, [en - 8, en + 4], [0, 1])) * 80}px`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
            <Emoji e={c.emoji} tam={120} />
            <div style={{ fontFamily: fam("russo"), fontSize: 250, lineHeight: 1, color, textShadow: `0 0 30px ${color}` }}>{val}</div>
            <div style={{ fontFamily: fam(tema.texto), fontSize: 58, color: "#FFFFFF", textAlign: "center" }}>{c.etiqueta}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** Búsqueda local con dos fichas genéricas (ejemplo ficticio): el cliente elige la que tiene reseñas recientes. */
const Ficha: React.FC = () => {
  const { linea, ev1, tema, dur } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = linea.v;
  const el = ev1("elige", dur * 0.7);
  const q = String(v.busqueda);
  const n = Math.floor(ip(frame, [2, 2 + q.length * 1.4], [0, q.length], (t) => t));
  const fichas = v.fichas as { nombre: string; resenas: string; ultima: string; reciente: boolean; emoji: string; color: string }[];
  const gana = fichas.findIndex((f) => f.reciente);
  const cur = ip(frame, [el - 22, el - 2], [0, 1], Easing.inOut(Easing.cubic));
  const yGana = 470 + gana * 430 + 170;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 70, right: 70, top: 220, height: 120, borderRadius: 60, background: "#FFFFFF", boxShadow: "0 14px 30px rgba(0,0,0,0.3)", display: "flex", alignItems: "center", padding: "0 40px", gap: 20, fontFamily: "Inter, Arial", fontSize: 50, color: "#222" }}>
        <span style={{ fontFamily: EMOJI }}>🔍</span>
        {q.slice(0, n)}
        <span style={{ width: 4, height: 56, background: tema.acento, opacity: Math.floor(frame / 8) % 2 }} />
      </div>
      {fichas.map((f, k) => {
        const en = 2 + q.length * 1.4 + k * 6;
        const p = muelle(frame, en, fps, 13, 180);
        const elegida = frame >= el && k === gana;
        const apagada = frame >= el && k !== gana;
        return (
          <div key={k} style={{ position: "absolute", left: 70, right: 70, top: 470 + k * 430, height: 380, borderRadius: 34, background: "#FFFFFF", padding: 30, display: "flex", gap: 30, boxShadow: elegida ? `0 0 0 10px ${tema.acento2}, 0 20px 50px rgba(0,0,0,0.35)` : "0 20px 40px rgba(0,0,0,0.3)", opacity: Math.min(1, p) * (apagada ? 0.45 : 1), scale: String((0.9 + 0.1 * Math.min(1, p)) * (elegida ? 1 + 0.04 * ip(frame, [el, el + 8], [0, 1]) : 1)), filter: apagada ? "grayscale(1)" : "none" }}>
            <div style={{ width: 300, height: 320, borderRadius: 24, background: f.color, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: EMOJI, fontSize: 150, flexShrink: 0 }}>{f.emoji}</div>
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 16, fontFamily: fam("spacegrotesk"), color: "#1B1B1B" }}>
              <div style={{ fontSize: 56 }}>{f.nombre}</div>
              <div style={{ fontSize: 40, color: "#555" }}>{f.resenas}</div>
              <div style={{ fontSize: 38, padding: "8px 18px", borderRadius: 14, background: f.reciente ? "#DFF6E6" : "#FDE2E2", color: f.reciente ? "#137A3A" : "#B3261E", alignSelf: "flex-start" }}>Última: {f.ultima}</div>
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: interpolate(cur, [0, 1], [900, 620]), top: interpolate(cur, [0, 1], [1500, yGana]), fontFamily: EMOJI, fontSize: 130, opacity: frame >= el - 24 ? 1 : 0, scale: frame >= el && frame < el + 6 ? "0.85" : "1" }}>👆</div>
      <div style={{ position: "absolute", right: 80, top: 1360, fontFamily: fam("spacegrotesk"), fontSize: 30, color: "rgba(255,255,255,0.75)" }}>Ejemplo ficticio</div>
    </AbsoluteFill>
  );
};

/** Ruta por un esquema de Melilla (no a escala): coche que recorre paradas. */
const RUTA: [number, number][] = [
  [260, 1290],
  [690, 1080],
  [805, 610],
  [430, 760],
  [600, 1330],
];
const Ruta: React.FC = () => {
  const { linea, ev, tema } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const es = ev("parada");
  const paradas = linea.v.paradas as { e: string; t: string }[];
  let x = RUTA[0][0];
  let y = RUTA[0][1];
  for (let k = 0; k < paradas.length; k++) {
    const desde = k === 0 ? Math.max(0, es[0] - 30) : es[k - 1];
    const p = ip(frame, [desde, es[k] ?? 1e9], [0, 1], Easing.inOut(Easing.cubic));
    if (p <= 0) break;
    x = interpolate(p, [0, 1], [RUTA[k][0], RUTA[k + 1][0]]);
    y = interpolate(p, [0, 1], [RUTA[k][1], RUTA[k + 1][1]]);
  }
  const tierra = "M0,0 L600,0 C680,200 640,430 740,520 C890,540 900,700 760,760 C670,880 720,1080 700,1240 C690,1360 650,1460 630,1600 L0,1600 Z";
  return (
    <AbsoluteFill>
      <svg width={1080} height={1600} style={{ position: "absolute", left: 0, top: 120 }}>
        <defs>
          <linearGradient id="mar" x1="0" x2="1">
            <stop offset="0" stopColor="#3FA7D6" />
            <stop offset="1" stopColor="#1D6FA3" />
          </linearGradient>
        </defs>
        <rect width={1080} height={1600} fill="url(#mar)" />
        {Array.from({ length: 12 }).map((_, k) => (
          <path key={k} d={`M${760 + (k % 3) * 100 + ((frame * 0.6) % 40)},${100 + k * 130} q20,-14 40,0 t40,0`} stroke="rgba(255,255,255,0.5)" strokeWidth={5} fill="none" />
        ))}
        <path d={tierra} fill="#F2E3C6" stroke="#FFFFFF" strokeWidth={10} />
        {Array.from({ length: 18 }).map((_, k) => (
          <rect key={k} x={60 + (k % 6) * 90} y={300 + Math.floor(k / 6) * 260} width={60} height={60} rx={8} fill="#E5D2AE" />
        ))}
        <polyline points={RUTA.map((p) => p.join(",")).join(" ")} fill="none" stroke={tema.acento} strokeWidth={12} strokeDasharray="4 26" strokeLinecap="round" />
      </svg>
      {paradas.map((pa, k) => (
        <Pop key={k} en={es[k] ?? 1e9} style={RUTA[k + 1][0] > 650 ? { right: 1080 - RUTA[k + 1][0] - 60, top: RUTA[k + 1][1] + 120 - 150 } : { left: RUTA[k + 1][0] - 60, top: RUTA[k + 1][1] + 120 - 150 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: RUTA[k + 1][0] > 650 ? "flex-end" : "flex-start" }}>
            <div style={{ background: "#FFFFFF", borderRadius: 26, padding: "10px 22px", display: "flex", alignItems: "center", gap: 12, boxShadow: "0 12px 24px rgba(0,0,0,0.3)", whiteSpace: "nowrap", border: `5px solid ${tema.acento}` }}>
              <span style={{ fontFamily: EMOJI, fontSize: 60 }}>{pa.e}</span>
              <span style={{ fontFamily: fam(tema.texto), fontSize: 44, color: "#1B1B1B" }}>{pa.t}</span>
            </div>
            <div style={{ width: 0, height: 0, borderLeft: "18px solid transparent", borderRight: "18px solid transparent", borderTop: `24px solid ${tema.acento}` }} />
          </div>
        </Pop>
      ))}
      <div style={{ position: "absolute", left: x - 70, top: y + 120 - 70, fontFamily: EMOJI, fontSize: 130, filter: "drop-shadow(0 10px 10px rgba(0,0,0,0.35))", translate: `0 ${Math.sin(frame / 2) * 2}px` }}>🚗</div>
      <div style={{ position: "absolute", right: 60, top: 160, width: 120, height: 120, borderRadius: 60, background: "rgba(255,255,255,0.9)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fam("russo"), fontSize: 46, color: "#1D6FA3" }}>N↑</div>
      <div style={{ position: "absolute", left: 40, top: 1420, fontFamily: fam("spacegrotesk"), fontSize: 30, color: "#5B4A2E", background: "rgba(255,255,255,0.75)", padding: "6px 16px", borderRadius: 10 }}>Esquema · no a escala</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: fps * 0 }} />
    </AbsoluteFill>
  );
};

/** Cartera de cuero que se abre y deja salir la tarjeta. */
const Cartera: React.FC = () => {
  const { linea, ev1, fg } = useC();
  const frame = useCurrentFrame();
  const ab = ev1("abre", 15);
  const sa = ev1("sale", ab + 25);
  const giro = ip(frame, [ab - 2, ab + 18], [0, -168], Easing.inOut(Easing.cubic));
  const sube = ip(frame, [sa - 4, sa + 22], [0, 1]);
  const cuero = (c1: string, c2: string): React.CSSProperties => ({ background: `radial-gradient(circle at 30% 20%, ${c1}, ${c2})`, borderRadius: 34, boxShadow: "0 30px 60px rgba(0,0,0,0.45)" });
  const costura: React.CSSProperties = { position: "absolute", inset: 18, border: "4px dashed rgba(255,226,190,0.55)", borderRadius: 22 };
  return (
    <AbsoluteFill style={{ perspective: 2200 }}>
      <div style={{ position: "absolute", left: 150, top: 640, width: 780, height: 520, transformStyle: "preserve-3d", transform: "rotateX(14deg)" }}>
        <div style={{ position: "absolute", inset: 0, ...cuero("#7A4A2A", "#3E2414") }}>
          <div style={costura} />
          {[0, 1, 2].map((k) => (
            <div key={k} style={{ position: "absolute", left: 60, right: 60, top: 70 + k * 40, height: 70, borderRadius: 12, background: ["#2D5DA8", "#C8A24A", "#8A8A8A"][k], opacity: 0.85 }} />
          ))}
        </div>
        <div style={{ position: "absolute", left: 160, top: 40, translate: `0 ${-sube * 640}px`, scale: String(1 + sube * 0.35), zIndex: sube > 0.4 ? 5 : 1 }}>
          <Tarjeta ancho={460} rx={0} ry={0} style={{ position: "relative" }} />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 300, ...cuero("#8A5532", "#4A2C18"), zIndex: 3 }}>
          <div style={costura} />
        </div>
        <div style={{ position: "absolute", inset: 0, transformOrigin: "0% 50%", transform: `rotateY(${giro}deg)`, zIndex: giro > -90 ? 6 : 0, ...cuero(giro > -90 ? "#94603A" : "#5A361E", giro > -90 ? "#4E2E19" : "#2E1A0E") }}>
          <div style={costura} />
          {giro > -90 ? <div style={{ position: "absolute", right: 60, top: "50%", width: 70, height: 70, borderRadius: 35, background: "#C9A15A", translate: "0 -50%", boxShadow: "inset 0 0 0 8px #8B6A30" }} /> : null}
        </div>
      </div>
      {linea.v.titulo ? <Titulo tam={96} style={{ position: "absolute", left: 40, right: 40, top: 1250, color: fg, opacity: ip(frame, [sa + 10, sa + 20], [0, 1]) }}>{linea.v.titulo}</Titulo> : null}
    </AbsoluteFill>
  );
};

/** Marcador de pádel: 40-40, punto de oro, juego. */
const Marcador: React.FC = () => {
  const { linea, ev, ev1, tema, dur } = useC();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const es = ev("punto");
  const oro = es[1] ?? dur * 0.4;
  const gana = ev1("gana", oro + 30);
  const ganado = frame >= gana;
  const fila = (nombre: string, sets: number, juegos: number, pts: string, luz: boolean) => (
    <div style={{ display: "flex", alignItems: "center", height: 150, borderTop: "4px solid #1F2B44", padding: "0 30px", gap: 20 }}>
      <div style={{ flex: 1, fontFamily: fam("russo"), fontSize: 60, color: "#E8EEF9" }}>{nombre}</div>
      <div style={{ width: 90, textAlign: "center", fontFamily: fam("orbitron"), fontSize: 70, color: "#8FA3C8" }}>{sets}</div>
      <div style={{ width: 90, textAlign: "center", fontFamily: fam("orbitron"), fontSize: 70, color: "#8FA3C8" }}>{juegos}</div>
      <div style={{ width: 250, textAlign: "center", fontFamily: fam("orbitron"), fontSize: pts.length > 2 ? 56 : 90, color: luz ? "#7CFF6B" : "#FFD54A", textShadow: `0 0 20px ${luz ? "#7CFF6B" : "#FFD54A"}`, opacity: frame >= es[0] && !ganado && Math.floor(frame / 6) % 2 ? 0.5 : 1 }}>{pts}</div>
    </div>
  );
  const tb = ip(frame, [oro - 20, gana], [0, 1], (t) => t);
  const bx = interpolate(tb, [0, 1], [120, 860]);
  const by = 1250 - Math.abs(Math.sin(tb * Math.PI * 3)) * 260;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 70, right: 70, top: 230, borderRadius: 30, background: "#0A1020", border: "8px solid #2C3A55", boxShadow: "0 30px 60px rgba(0,0,0,0.5)", overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", height: 100, padding: "0 30px", gap: 20, fontFamily: fam("russo"), fontSize: 38, color: "#8FA3C8" }}>
          <div style={{ flex: 1 }}>SET 3 · {linea.v.club ?? "CLUB"}</div>
          <div style={{ width: 90, textAlign: "center" }}>S</div>
          <div style={{ width: 90, textAlign: "center" }}>J</div>
          <div style={{ width: 250, textAlign: "center" }}>PUNTOS</div>
        </div>
        {fila("NOSOTROS", 1, ganado ? 6 : 5, ganado ? "JUEGO" : "40", ganado)}
        {fila("RIVALES", 1, 5, "40", false)}
      </div>
      {frame >= oro && !ganado ? (
        <Pop en={oro} style={{ left: 0, right: 0, top: 820, display: "flex", justifyContent: "center" }} rot={-4}>
          <div style={{ background: "#FFD54A", color: "#1B1B1B", fontFamily: fam("russo"), fontSize: 100, padding: "10px 50px", borderRadius: 20, boxShadow: "0 0 50px #FFD54A" }}>PUNTO DE ORO</div>
        </Pop>
      ) : null}
      {ganado ? (
        <Pop en={gana} style={{ left: 0, right: 0, top: 820, display: "flex", justifyContent: "center" }} rot={3}>
          <div style={{ background: tema.acento2, color: "#1B1B1B", fontFamily: fam("russo"), fontSize: 70, whiteSpace: "nowrap", padding: "10px 40px", borderRadius: 20 }}>¡JUEGO Y PARTIDO!</div>
        </Pop>
      ) : null}
      {frame >= oro - 20 && frame < gana + 4 ? <div style={{ position: "absolute", left: bx - 60, top: by - 60, fontFamily: EMOJI, fontSize: 120, rotate: `${frame * 12}deg` }}>🎾</div> : null}
      {ganado ? <Ondas en={gana} x={860} y={1250} color="#7CFF6B" /> : null}
      <div style={{ position: "absolute", width: 1, height: fps * 0 }} />
    </AbsoluteFill>
  );
};

const LAYOUTS: Record<string, React.FC> = { crono: Crono, notifs: Notifs, macro: Macro, aprobado: Aprobado, contador: Contador, ficha: Ficha, ruta: Ruta, cartera: Cartera, marcador: Marcador, gancho: Gancho, split: Split, sello: Sello, lista: Lista, paso: Paso, toque: Toque, pregunta: Pregunta, plano: Plano, hud: Hud, pov: Pov, dato: Dato, cta: Cta, like: Like };
const SIN_SUBS = ["gancho", "like", "cta"];

// ------------------------------------------------------------------ subtítulos palabra a palabra
const Subs: React.FC = () => {
  const { palabras, tema, linea } = useC();
  const frame = useCurrentFrame();
  if (SIN_SUBS.includes(linea.v.layout)) return null;
  const grupos: (typeof palabras)[] = [];
  palabras.forEach((p) => {
    const g = grupos[grupos.length - 1];
    if (!g || g.length >= 4) grupos.push([p]);
    else g.push(p);
  });
  const g = grupos.find((gr, k) => frame >= gr[0].from - 3 && frame < (grupos[k + 1]?.[0].from ?? gr[gr.length - 1].to + 20) - 3);
  if (!g) return null;
  const st = tema.subs;
  const base: React.CSSProperties = { position: "absolute", left: 60, right: 60, top: linea.v.layout === "split" ? 1520 : linea.v.layout === "pov" && linea.v.plano === "estrellas" ? 1690 : 1560, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 16px", textAlign: "center" };
  const caja: Record<string, React.CSSProperties> = {
    pastilla: { background: "rgba(255,255,255,0.95)", borderRadius: 60, padding: "14px 36px", boxShadow: "0 12px 30px rgba(0,0,0,0.25)" },
    subrayado: { background: "#111", padding: "10px 26px" },
    etiqueta: { background: "#FFF4E0", border: `5px solid ${tema.acento}`, borderRadius: 18, padding: "10px 28px" },
    pixel: { background: "#000", border: "6px solid #FFF", padding: "18px 22px" },
    caja: { background: tema.tinta, borderRadius: 18, padding: "12px 30px" },
    neon: { background: "rgba(13,2,33,0.55)", borderRadius: 20, padding: "6px 26px" },
    tiza: { background: "rgba(20,30,24,0.75)", borderRadius: 14, padding: "8px 26px", border: "3px solid rgba(255,255,255,0.35)" },
    brillo: { background: "rgba(255,255,255,0.92)", borderRadius: 60, padding: "12px 36px", boxShadow: `0 0 40px ${tema.acento}` },
    matricula: { background: "#F7F7F2", border: "6px solid #111", borderRadius: 14, padding: "8px 28px 8px 90px", position: "relative", backgroundImage: "linear-gradient(90deg, #1846B0 0 64px, transparent 64px)" },
    lcd: { background: "rgba(0,0,0,0.8)", border: `4px solid ${tema.acento2}`, borderRadius: 10, padding: "10px 26px", boxShadow: `0 0 24px ${tema.acento2}66` },
  };
  const colorBase: Record<string, string> = { tiza: "#F3F1E8", brillo: "#2B1B2E", matricula: "#111111", lcd: "#B8FFD0", pastilla: "#1B1B1B", subrayado: "#FFFFFF", etiqueta: "#3B1F12", pixel: "#FFFFFF", caja: "#FFFFFF", neon: "#FFFFFF" };
  const font = st === "tiza" ? fam("permanent") : st === "matricula" ? fam("russo") : st === "lcd" ? fam("orbitron") : st === "brillo" ? fam("spacegrotesk") : st === "pixel" ? fam("pressstart") : st === "etiqueta" ? fam("fraunces") : st === "subrayado" ? fam("anton") : st === "neon" ? fam("bebas") : fam("spacegrotesk");
  const tam = st === "lcd" ? 46 : st === "tiza" || st === "matricula" ? 58 : st === "pixel" ? 34 : st === "neon" ? 92 : st === "subrayado" ? 70 : 60;
  return (
    <div style={base}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 16px", ...caja[st] }}>
        {g.map((p, k) => {
          const on = frame >= p.from - 1 && frame < p.to + 4;
          const ya = frame >= p.from - 1;
          return (
            <span key={k} style={{ fontFamily: font, fontSize: tam, lineHeight: st === "pixel" ? 1.6 : 1.15, color: on ? (st === "subrayado" ? "#111" : st === "neon" ? tema.acento2 : tema.acento) : colorBase[st], background: on && st === "subrayado" ? tema.acento2 : "transparent", padding: st === "subrayado" ? "0 8px" : 0, opacity: ya ? 1 : st === "neon" ? 0.7 : 0.45, scale: on ? "1.08" : "1", textShadow: st === "neon" ? `0 0 14px ${on ? tema.acento2 : tema.acento}` : "none", display: "inline-block" }}>
              {p.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ transiciones de entrada
const Entrada: React.FC<{ tipo: string; children: React.ReactNode }> = ({ tipo, children }) => {
  const frame = useCurrentFrame();
  const { tema } = useC();
  const p = ip(frame, [0, 12], [0, 1]);
  if (p >= 1 && tipo !== "corte") return <AbsoluteFill>{children}</AbsoluteFill>;
  if (tipo === "cortina") return <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${(1 - p) * 100}%)` }}>{children}<AbsoluteFill style={{ background: tema.acento, clipPath: `inset(0 ${p * 100}% 0 0)`, opacity: 1 - p }} /></AbsoluteFill>;
  if (tipo === "zoom") return <AbsoluteFill style={{ scale: String(interpolate(p, [0, 1], [1.5, 1])), filter: `blur(${(1 - p) * 16}px)`, opacity: Math.min(1, p * 2) }}>{children}</AbsoluteFill>;
  if (tipo === "giro") return <AbsoluteFill style={{ perspective: 2400 }}><AbsoluteFill style={{ transform: `rotateY(${(1 - p) * -90}deg)`, transformOrigin: "0% 50%" }}>{children}</AbsoluteFill></AbsoluteFill>;
  if (tipo === "iris") return <AbsoluteFill style={{ clipPath: `circle(${p * 120}% at 50% 45%)` }}>{children}</AbsoluteFill>;
  if (tipo === "persiana")
    return (
      <AbsoluteFill>
        {children}
        {Array.from({ length: 10 }).map((_, k) => (
          <div key={k} style={{ position: "absolute", left: 0, right: 0, top: k * 192, height: 192 * (1 - ip(frame, [k * 0.5, 7 + k * 0.5], [0, 1])), background: tema.acento }} />
        ))}
      </AbsoluteFill>
    );
  if (tipo === "volante") return <AbsoluteFill style={{ rotate: `${(1 - p) * -120}deg`, scale: String(0.4 + 0.6 * p), opacity: Math.min(1, p * 2), filter: `blur(${(1 - p) * 10}px)` }}>{children}</AbsoluteFill>;
  if (tipo === "barrido") return <AbsoluteFill style={{ translate: `${(1 - p) * 1080}px 0`, rotate: `${(1 - p) * 6}deg` }}>{children}</AbsoluteFill>;
  if (tipo === "pixel") {
    const n = 12;
    return (
      <AbsoluteFill>
        {children}
        {Array.from({ length: n * 21 }).map((_, k) => (random(`pxe${k}`) > p ? <div key={k} style={{ position: "absolute", left: (k % n) * 90, top: Math.floor(k / n) * 92, width: 90, height: 92, background: "#000" }} /> : null))}
      </AbsoluteFill>
    );
  }
  // corte seco con destello y separación de color
  const f = ip(frame, [0, 4], [1, 0], (t) => t);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ translate: `${f * 18}px 0`, filter: f > 0 ? `drop-shadow(-12px 0 0 ${tema.acento}) drop-shadow(12px 0 0 ${tema.acento2})` : "none" }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ background: "#FFF", opacity: f * 0.7 }} />
    </AbsoluteFill>
  );
};

/** Cámara: acercamiento lento y leve inclinación. */
const Camara: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const { tema, dur, i } = useC();
  const k = tema.camara;
  const z = 1 + 0.035 * k * (frame / Math.max(1, dur));
  const r = (i % 2 ? 1 : -1) * 0.6 * k * Math.sin(frame / 60);
  return <AbsoluteFill style={{ scale: String(z), rotate: `${r}deg` }}>{children}</AbsoluteFill>;
};

// ------------------------------------------------------------------ escena y composición
const Escena: React.FC<{ g: Guion; T: Tiempos; i: number }> = ({ g, T, i }) => {
  const e = T.escenas[i];
  const linea = g.lineas.find((l) => l.escena === e.id)!;
  const tema = g.tema;
  const bg = linea.v.layout === "like" || linea.v.layout === "cta" ? tema.fondo[1] : tema.fondo[i % 2];
  const fg = oscuro(bg) ? tema.claro : tema.tinta;
  const ctx: Ctx = {
    tema,
    T,
    linea,
    i,
    bg,
    fg,
    dur: e.dur,
    ev: (tipo) => T.eventos.filter((x) => x.escena === e.id && x.tipo === tipo).map((x) => x.f - e.from),
    ev1: (tipo, def = 0) => {
      const x = T.eventos.find((y) => y.escena === e.id && y.tipo === tipo);
      return x ? x.f - e.from : def;
    },
    palabras: T.palabras.filter((p) => T.lineas.find((l) => l.id === p.linea)?.escena === e.id).map((p) => ({ w: p.w, from: p.from - e.from, to: p.to - e.from })),
  };
  const L = LAYOUTS[linea.v.layout] ?? Gancho;
  return (
    <C.Provider value={ctx}>
      <Entrada tipo={tema.entrada}>
        <Fondo />
        <Camara>
          <L />
        </Camara>
        <Subs />
      </Entrada>
    </C.Provider>
  );
};

const Progreso: React.FC<{ T: Tiempos; color: string }> = ({ T, color }) => {
  const frame = useCurrentFrame();
  return <div style={{ position: "absolute", left: 0, top: 0, height: 12, width: `${(frame / T.total) * 100}%`, background: color, boxShadow: `0 0 16px ${color}` }} />;
};

export const Serie: React.FC<{ g: Guion; T: Tiempos; audio: string }> = ({ g, T, audio }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    {T.escenas.map((e, i) => (
      <Sequence key={e.id} from={e.from} durationInFrames={e.dur} name={e.id}>
        <Escena g={g} T={T} i={i} />
      </Sequence>
    ))}
    <Progreso T={T} color={g.tema.acento} />
    <Audio src={staticFile(audio)} />
  </AbsoluteFill>
);
