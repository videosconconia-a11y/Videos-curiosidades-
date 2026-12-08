import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import timings from "../timings_bar.json";
import { SERIF, TITULAR } from "../mapa/comun";
import { Movil, PantallaValorar } from "../pasos/Movil";
import { EMOJI, TEXTO } from "../pasos/comun";

/**
 * «Un día en un bar de Melilla». Estética tranquila y actual: degradados malla que cambian con la hora del día,
 * tarjetas de cristal líquido (backdrop-filter), grano de película, tipografía Bricolage + Instrument Serif cursiva,
 * cámara que respira (push-in lento) y transiciones de @remotion/transitions con destellos de luz (@remotion/effects).
 */

// ------------------------------------------------------------------ utilidades
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const suave = Easing.bezier(0.22, 1, 0.36, 1);
const ip = (f: number, a: number[], b: number[], e: (t: number) => number = suave) => interpolate(f, a, b, { ...clamp, easing: e });
const esc = (id: string) => timings.escenas.find((e) => e.id === id)!;
const ev = (tipo: string, escena: string) => timings.eventos.filter((e) => e.tipo === tipo && e.escena === escena).map((e) => e.f - esc(escena).from);
const lin = (id: string, escena: string) => timings.lineas.find((l) => l.id === id)!.from - esc(escena).from;
const muelle = (frame: number, inicio: number, fps: number, damping = 16, stiffness = 120) => {
  const t = (frame - inicio) / fps;
  if (t <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};
/** Entrada suave: aparece subiendo y desenfocándose a nítido. */
const entra = (frame: number, en: number, fps: number) => {
  const p = muelle(frame, en, fps, 18, 110);
  return { opacity: Math.min(1, p * 1.4), translate: `0 ${(1 - p) * 40}px`, filter: p < 0.98 ? `blur(${(1 - p) * 12}px)` : undefined } as React.CSSProperties;
};

const T = { tinta: "#1B1A2E", crema: "#FFF6EA", melocoton: "#FFB38A", coral: "#FF7E6B", oro: "#FFC867", mar: "#2C7DA0", marOsc: "#1B4E6B", menta: "#7FD1B9", lavanda: "#B9A7F5", noche: "#1D1B4B" };

// ------------------------------------------------------------------ piezas de diseño
const Grano: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity: 0.16 }}>
      <svg width="1080" height="1920">
        <filter id="grano">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 7} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="1080" height="1920" filter="url(#grano)" />
      </svg>
    </AbsoluteFill>
  );
};

/** Degradado malla: varias manchas de color que flotan despacio. */
const Malla: React.FC<{ colores: string[]; base: string }> = ({ colores, base }) => {
  const frame = useCurrentFrame();
  const pos = [
    [20, 15],
    [85, 25],
    [70, 80],
    [15, 75],
  ];
  const capas = colores.map((c, i) => {
    const [x, y] = pos[i % 4];
    const dx = Math.sin(frame / (90 + i * 17) + i) * 8;
    const dy = Math.cos(frame / (110 + i * 13) + i * 2) * 8;
    return `radial-gradient(circle at ${x + dx}% ${y + dy}%, ${c} 0%, transparent 55%)`;
  });
  return <AbsoluteFill style={{ background: [...capas, base].join(", ") }} />;
};

/** Tarjeta de cristal líquido. */
const Cristal: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; radio?: number; tinte?: string }> = ({ children, style, radio = 44, tinte = "rgba(255,255,255,0.22)" }) => (
  <div
    style={{
      position: "relative",
      background: `linear-gradient(135deg, rgba(255,255,255,0.38), ${tinte} 45%, rgba(255,255,255,0.12))`,
      backdropFilter: "blur(26px) saturate(170%)",
      WebkitBackdropFilter: "blur(26px) saturate(170%)",
      border: "1.5px solid rgba(255,255,255,0.55)",
      borderRadius: radio,
      boxShadow: "0 30px 60px rgba(30,20,60,0.22), inset 0 1px 0 rgba(255,255,255,0.7), inset 0 -10px 30px rgba(255,255,255,0.08)",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Cámara que respira: push-in lento durante toda la escena. */
const Camara: React.FC<{ children: React.ReactNode; desde?: number; hasta?: number; origen?: string }> = ({ children, desde = 1, hasta = 1.07, origen = "50% 50%" }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const s = interpolate(frame, [0, durationInFrames], [desde, hasta], clamp);
  return <AbsoluteFill style={{ scale: String(s), transformOrigin: origen }}>{children}</AbsoluteFill>;
};

const Hora: React.FC<{ texto: string; emoji: string; en?: number }> = ({ texto, emoji, en = 4 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: 70, top: 150, ...entra(frame, en, fps) }}>
      <Cristal radio={999} style={{ padding: "12px 28px 14px", display: "flex", gap: 12, alignItems: "center" }}>
        <span style={{ fontFamily: EMOJI, fontSize: 38 }}>{emoji}</span>
        <span style={{ fontFamily: TITULAR, fontWeight: 600, fontSize: 38, color: T.tinta, letterSpacing: -0.5 }}>{texto}</span>
      </Cristal>
    </div>
  );
};

/** Personaje plano y moderno (sin contornos). */
const Persona: React.FC<{ piel: string; pelo: string; ropa: string; moño?: boolean; gorra?: boolean; sonrisa?: number; brazo?: number; paso?: number; s?: number }> = ({ piel, pelo, ropa, moño, gorra, sonrisa = 0, brazo = 0, paso = 0, s = 1 }) => {
  const bote = Math.abs(Math.sin(paso * Math.PI)) * -8;
  return (
    <svg viewBox="0 0 220 520" width={220 * s} height={520 * s} style={{ overflow: "visible" }}>
      <g transform={`translate(0 ${bote})`}>
        {/* piernas */}
        <rect x={78} y={330} width={26} height={170} rx={13} fill="#2D2A4A" transform={`rotate(${Math.sin(paso * Math.PI * 2) * 12} 91 335)`} />
        <rect x={116} y={330} width={26} height={170} rx={13} fill="#3A3760" transform={`rotate(${-Math.sin(paso * Math.PI * 2) * 12} 129 335)`} />
        {/* cuerpo */}
        <path d="M58 190 Q110 160 162 190 L172 350 Q110 370 48 350 Z" fill={ropa} />
        {/* brazo con taza */}
        <g transform={`rotate(${-brazo * 95} 156 205)`}>
          <rect x={146} y={200} width={24} height={120} rx={12} fill={ropa} />
          <circle cx={158} cy={322} r={15} fill={piel} />
          {brazo > 0.3 ? <rect x={146} y={318} width={30} height={28} rx={6} fill="#fff" /> : null}
        </g>
        <rect x={52} y={200} width={24} height={120} rx={12} fill={ropa} transform="rotate(8 64 205)" />
        {/* cabeza */}
        <rect x={98} y={148} width={24} height={30} rx={10} fill={piel} />
        <circle cx={110} cy={110} r={52} fill={piel} />
        <path d="M58 104 Q60 50 112 52 Q164 54 162 104 Q150 76 110 78 Q72 78 58 104 Z" fill={pelo} />
        {moño ? <circle cx={110} cy={46} r={24} fill={pelo} /> : null}
        {gorra ? (
          <g>
            <path d="M60 92 Q62 48 110 48 Q158 48 160 92 Z" fill="#3E7CB1" />
            <rect x={130} y={84} width={60} height={12} rx={6} fill="#3E7CB1" />
          </g>
        ) : null}
        {/* cara */}
        <circle cx={94} cy={112} r={5} fill={T.tinta} />
        <circle cx={126} cy={112} r={5} fill={T.tinta} />
        <path d={`M96 ${134} Q110 ${134 + 4 + sonrisa * 12} 124 ${134}`} stroke={T.tinta} strokeWidth={4} fill="none" strokeLinecap="round" />
        <ellipse cx={84} cy={128} rx={9} ry={5} fill="#FF9E9E" opacity={0.35 + sonrisa * 0.4} />
        <ellipse cx={136} cy={128} rx={9} ry={5} fill="#FF9E9E" opacity={0.35 + sonrisa * 0.4} />
      </g>
    </svg>
  );
};

// ================================================================ escenas
const EAmanecer: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [persiana] = ev("persiana", "amanecer");
  const sol = ip(frame, [0, 4.5 * fps], [0, 1], Easing.out(Easing.quad));
  const sube = ip(frame, [persiana, persiana + 1.1 * fps], [0, 1], Easing.inOut(Easing.cubic));
  const brillo = interpolate(sube, [0.3, 1], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <Camara hasta={1.06} origen="50% 70%">
        <AbsoluteFill style={{ background: `linear-gradient(${interpolate(sol, [0, 1], [0, 1]) > 0.5 ? "#FFB38A" : "#9D8BD8"} 0%, #FFD7B5 45%, #FFE9D2 60%)` }} />
        <Malla base="transparent" colores={["rgba(185,167,245,0.65)", "rgba(255,179,138,0.7)", "rgba(255,126,107,0.35)", "rgba(255,200,103,0.45)"]} />
        {/* sol que sale */}
        <div style={{ position: "absolute", left: 540 - 170, top: interpolate(sol, [0, 1], [1080, 760]), width: 340, height: 340, borderRadius: 170, background: "radial-gradient(circle, #FFF3C4 0%, #FFC867 55%, rgba(255,200,103,0) 72%)", filter: "blur(2px)" }} />
        <div style={{ position: "absolute", left: 540 - 450, top: interpolate(sol, [0, 1], [930, 610]), width: 900, height: 900, borderRadius: 450, background: "radial-gradient(circle, rgba(255,214,150,0.55), transparent 60%)" }} />
        {/* silueta de Melilla la Vieja */}
        <svg viewBox="0 0 1080 200" width={1080} height={200} style={{ position: "absolute", left: 0, top: 960 }}>
          <path d="M0 150 L160 140 L220 100 L260 100 L260 70 L300 70 L300 90 L420 90 L420 60 L450 60 L450 40 L480 40 L480 60 L620 60 L620 80 L700 80 L760 120 L900 130 L1080 140 L1080 200 L0 200 Z" fill="#8E6FA8" opacity={0.75} />
        </svg>
        {/* mar */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 1110, bottom: 0, background: "linear-gradient(#7FA6D6, #4F7DB5)" }} />
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: 300 + ((i * 97) % 480) + Math.sin(frame / 20 + i) * 20, top: 1130 + i * 14, width: 120 - i * 8, height: 4, borderRadius: 2, background: "rgba(255,236,190,0.7)", opacity: 0.4 + 0.4 * Math.sin(frame / 9 + i) }} />
        ))}
        {/* fachada del bar */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 1230, bottom: 0, background: "linear-gradient(#FFF1DE, #F6DFC3)" }}>
          {/* toldo festoneado */}
          <div style={{ position: "absolute", left: 80, right: 80, top: 0, height: 120, background: `repeating-linear-gradient(90deg, ${T.coral} 0 70px, ${T.crema} 70px 140px)`, borderRadius: "0 0 18px 18px", boxShadow: "0 16px 30px rgba(120,60,40,0.18)" }} />
          <div style={{ position: "absolute", left: 80, right: 80, top: 112, height: 36, background: `radial-gradient(circle at 35px 0, ${T.coral} 34px, transparent 35px) 0 0 / 140px 36px repeat-x, radial-gradient(circle at 105px 0, ${T.crema} 34px, transparent 35px) 0 0 / 140px 36px repeat-x` }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center", fontFamily: SERIF, fontStyle: "italic", fontSize: 92, color: T.tinta }}>Bar Lola</div>
          {/* ventana con interior cálido y persiana */}
          <div style={{ position: "absolute", left: 160, right: 160, top: 300, height: 360, borderRadius: 28, overflow: "hidden", background: "#3A2A3E" }}>
            <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 50% 70%, rgba(255,200,103,${0.9 * brillo}), rgba(255,140,90,${0.5 * brillo}) 45%, transparent 75%)` }} />
            {[0, 1, 2].map((k) => (
              <div key={k} style={{ position: "absolute", left: 120 + k * 230, top: 60, width: 4, height: 80, background: "rgba(255,230,180,0.6)", opacity: brillo }}>
                <div style={{ position: "absolute", left: -26, top: 78, width: 56, height: 34, borderRadius: "0 0 30px 30px", background: "#FFE3A3", boxShadow: `0 0 60px 20px rgba(255,210,120,${0.6 * brillo})` }} />
              </div>
            ))}
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: `${(1 - sube) * 100}%`, background: "repeating-linear-gradient(#C9C3CF 0 22px, #B3ACBB 22px 26px)", boxShadow: "0 8px 18px rgba(0,0,0,0.25)" }} />
          </div>
        </div>
      </Camara>
      {/* título visible desde el primer fotograma */}
      <div style={{ position: "absolute", left: 60, right: 60, top: 250 }}>
        <Cristal style={{ padding: "40px 46px 46px" }}>
          <div style={{ fontFamily: TITULAR, fontWeight: 700, fontSize: 92, lineHeight: 0.98, letterSpacing: -3, color: T.tinta }}>
            Un día en un bar
            <br />
            de <span style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, letterSpacing: -1 }}>Melilla</span>
          </div>
          <div style={{ fontFamily: TEXTO, fontWeight: 500, fontSize: 34, color: "rgba(27,26,46,0.7)", marginTop: 16 }}>del amanecer a la puesta de sol</div>
        </Cristal>
      </div>
      <Hora texto="7:00" emoji="🌅" en={0} />
    </AbsoluteFill>
  );
};

const ECafe: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [taza] = ev("taza", "cafe");
  const [tostada] = ev("tostada", "cafe");
  const charla = timings.palabras.find((p) => p.linea === "s2" && p.w === "hablando")!.from - esc("cafe").from;
  const giro = interpolate(frame, [0, 6 * fps], [-6, 2]);
  const pt = muelle(frame, tostada - 6, fps, 16, 120);
  const chips = [
    { t: "primer café", e: "☕", en: taza + 4, x: 90, y: 340 },
    { t: "tostada con tomate", e: "🍅", en: tostada + 4, x: 520, y: 1170 },
    { t: "hablando del tiempo", e: "⛅", en: charla - 2, x: 470, y: 1310 },
  ];
  return (
    <AbsoluteFill>
      <Camara hasta={1.08}>
        <Malla base="#F3E3D3" colores={["rgba(255,200,150,0.8)", "rgba(240,210,190,0.9)", "rgba(255,179,138,0.5)", "rgba(220,200,240,0.6)"]} />
        {/* mesa de mármol vista desde arriba */}
        <div style={{ position: "absolute", inset: 0, rotate: `${giro}deg` }}>
          <div style={{ position: "absolute", left: 540 - 520, top: 960 - 520, width: 1040, height: 1040, borderRadius: 520, background: "radial-gradient(circle at 35% 30%, #FFFFFF, #EFE7DE 60%, #E2D6CA)", boxShadow: "0 50px 90px rgba(120,80,60,0.25)" }} />
          {/* taza */}
          <div style={{ position: "absolute", left: 540 - 210, top: 960 - 260, width: 420, height: 420, borderRadius: 210, background: "#F7F2EC", boxShadow: "0 30px 50px rgba(90,60,40,0.25), inset 0 -8px 20px rgba(0,0,0,0.06)" }}>
            <div style={{ position: "absolute", inset: 34, borderRadius: "50%", background: "radial-gradient(circle at 45% 40%, #D8A676, #A86C3E 60%, #7A4A28)" }}>
              {/* corazón de espuma */}
              <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ position: "absolute", inset: 0, rotate: `${frame * 0.15}deg` }}>
                <path d="M50 78 C20 58 20 32 36 30 C44 29 48 34 50 39 C52 34 56 29 64 30 C80 32 80 58 50 78 Z" fill="#F6E3CC" opacity={0.95} />
              </svg>
            </div>
            <div style={{ position: "absolute", right: -70, top: 160, width: 100, height: 70, borderRadius: 35, border: "22px solid #F7F2EC", borderLeft: "none" }} />
          </div>
          {/* platito y cucharilla */}
          <div style={{ position: "absolute", left: 540 + 150, top: 960 + 90, width: 40, height: 220, borderRadius: 20, background: "linear-gradient(90deg,#C9CCD3,#F1F2F5,#B9BCC4)", rotate: "35deg" }} />
          {/* tostada con tomate */}
          <div style={{ position: "absolute", left: 120, top: 1100, width: 360, height: 300, rotate: "-12deg", translate: `${(1 - pt) * -500}px ${(1 - pt) * 200}px` }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: 26, background: "#F7F2EC", boxShadow: "0 24px 40px rgba(90,60,40,0.22)" }} />
            <div style={{ position: "absolute", left: 40, top: 46, width: 280, height: 200, borderRadius: "40px 50px 36px 44px", background: "#D9A15F", boxShadow: "inset 0 0 0 12px #B9773A" }}>
              <div style={{ position: "absolute", inset: 22, borderRadius: 30, background: "radial-gradient(circle at 40% 40%, #F0624F, #D7402F)" }} />
              {[
                [80, 70],
                [160, 110],
                [120, 50],
                [190, 60],
              ].map(([x, y], i) => (
                <div key={i} style={{ position: "absolute", left: x, top: y, width: 22, height: 14, borderRadius: 10, background: "rgba(255,225,120,0.85)" }} />
              ))}
            </div>
          </div>
        </div>
        {/* vapor */}
        <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          {[0, 1, 2].map((k) => {
            const t = frame / 40 + k * 2.1;
            const x = 500 + k * 40;
            return <path key={k} d={`M${x} 760 C ${x + Math.sin(t) * 60} 680, ${x - Math.sin(t + 1) * 60} 600, ${x + Math.sin(t + 2) * 50} 500`} stroke="rgba(255,255,255,0.75)" strokeWidth={18} strokeLinecap="round" fill="none" opacity={0.35 + 0.25 * Math.sin(t * 1.3)} style={{ filter: "blur(6px)" }} />;
          })}
        </svg>
      </Camara>
      {chips.map((c) => (
        <div key={c.t} style={{ position: "absolute", left: c.x, top: c.y, ...entra(frame, c.en, fps) }}>
          <Cristal radio={999} style={{ padding: "16px 32px 18px", display: "flex", gap: 14, alignItems: "center" }}>
            <span style={{ fontFamily: EMOJI, fontSize: 44 }}>{c.e}</span>
            <span style={{ fontFamily: TITULAR, fontWeight: 600, fontSize: 44, color: T.tinta, letterSpacing: -1 }}>{c.t}</span>
          </Cristal>
        </div>
      ))}
      <Hora texto="7:30" emoji="☕" />
    </AbsoluteFill>
  );
};

const ECliente: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [campanilla] = ev("campanilla", "cliente");
  const [sorbo] = ev("sorbo", "cliente");
  const [sonrisa] = ev("sonrisa", "cliente");
  const [sevan] = ev("sevan", "cliente");
  const s4 = lin("s4", "cliente");
  const camina = ip(frame, [campanilla - 6, campanilla + 1.3 * fps], [0, 1], Easing.inOut(Easing.quad));
  const sale = ip(frame, [sevan - 8, sevan + 1.6 * fps], [0, 1], Easing.inOut(Easing.quad));
  const xCliente = interpolate(camina, [0, 1], [-260, 330]) + sale * 900;
  const pasoC = camina > 0 && camina < 1 ? (frame - campanilla) / 18 : sale > 0 && sale < 1 ? (frame - sevan) / 18 : 0;
  const brazo = ip(frame, [sorbo, sorbo + 12], [0, 1]) - ip(frame, [sonrisa + 10, sonrisa + 30], [0, 1]);
  const sonr = ip(frame, [sonrisa - 4, sonrisa + 10], [0, 1]);
  const puerta = interpolate(frame, [campanilla - 8, campanilla + 4, campanilla + 30], [0, 1, 0], clamp) + interpolate(frame, [sevan - 4, sevan + 8, sevan + 34], [0, 1, 0], clamp);
  const corazones = frame >= sonrisa && frame < sonrisa + 1.6 * fps;
  return (
    <AbsoluteFill>
      <Camara hasta={1.05} origen="50% 60%">
        <Malla base="#FBE8D8" colores={["rgba(255,200,103,0.55)", "rgba(255,179,138,0.6)", "rgba(185,167,245,0.4)", "rgba(127,209,185,0.35)"]} />
        {/* pared con azulejos */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 1100, height: 180, background: "repeating-linear-gradient(90deg, #5DA9C9 0 2px, transparent 2px 90px), repeating-linear-gradient(#5DA9C9 0 2px, transparent 2px 90px), #EAF5F8", opacity: 0.8 }} />
        {/* estantería */}
        {[0, 1].map((k) => (
          <div key={k} style={{ position: "absolute", left: 560, top: 560 + k * 170, width: 420, height: 14, borderRadius: 7, background: "#C98F5A" }}>
            {[0, 1, 2, 3, 4].map((j) => (
              <div key={j} style={{ position: "absolute", left: 20 + j * 80, bottom: 14, width: 46, height: 90 + ((j + k) % 3) * 20, borderRadius: "14px 14px 6px 6px", background: ["#7FD1B9", "#FFB38A", "#B9A7F5", "#FFC867", "#FF7E6B"][(j + k * 2) % 5], opacity: 0.9 }} />
            ))}
          </div>
        ))}
        {/* puerta */}
        <div style={{ position: "absolute", left: 40, top: 640, width: 260, height: 640, borderRadius: "130px 130px 0 0", background: "#8FC7DE", overflow: "hidden", boxShadow: "inset 0 0 0 16px #F6E7D6" }}>
          <div style={{ position: "absolute", inset: 16, borderRadius: "116px 116px 0 0", background: "linear-gradient(#FFE2B8, #FFC9A0)", opacity: 0.7 + puerta * 0.3 }} />
        </div>
        <div style={{ position: "absolute", left: 150, top: 610, fontFamily: EMOJI, fontSize: 54, rotate: `${Math.sin(frame / 2) * 18 * puerta}deg`, transformOrigin: "50% 0%" }}>🔔</div>
        {/* Lola tras la barra */}
        <div style={{ position: "absolute", left: 640, top: 760 }}>
          <Persona piel="#E9B48F" pelo="#3B2A2A" ropa="#FF7E6B" moño sonrisa={0.6 + 0.4 * sonr} s={1.1} />
        </div>
        {/* cliente */}
        <div style={{ position: "absolute", left: xCliente, top: 800, opacity: 1 - interpolate(sale, [0.7, 1], [0, 1], clamp) }}>
          <Persona piel="#C98E6B" pelo="#1F1B24" ropa="#3E7CB1" gorra sonrisa={sonr} brazo={Math.max(0, brazo)} paso={pasoC} s={1.05} />
        </div>
        {/* barra */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 1240, height: 60, background: "#E5C9A6", borderRadius: 12, boxShadow: "0 14px 30px rgba(90,60,40,0.2)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 1300, bottom: 0, background: "linear-gradient(#C98F5A, #A8703F)" }} />
        {corazones
          ? [0, 1, 2, 3].map((k) => {
              const t = (frame - sonrisa - k * 7) / (1.2 * fps);
              if (t < 0 || t > 1) return null;
              return (
                <div key={k} style={{ position: "absolute", left: xCliente + 90 + k * 40 + Math.sin(t * 6 + k) * 20, top: 760 - t * 260, fontFamily: EMOJI, fontSize: 52, opacity: 1 - t }}>
                  {k % 2 ? "✨" : "🧡"}
                </div>
              );
            })
          : null}
      </Camara>
      {/* pensamiento de Lola */}
      <div style={{ position: "absolute", right: 60, top: 330, ...entra(frame, s4, fps), opacity: frame >= s4 ? (entra(frame, s4, fps).opacity as number) * (1 - ip(frame, [sevan + 20, sevan + 40], [0, 1])) : 0 }}>
        <Cristal style={{ padding: "26px 34px 30px", maxWidth: 560 }}>
          <div style={{ fontFamily: TITULAR, fontWeight: 600, fontSize: 50, color: T.tinta, letterSpacing: -1, lineHeight: 1.05 }}>
            Le ha <span style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400 }}>encantado</span> <span style={{ fontFamily: EMOJI }}>😊</span>
          </div>
        </Cristal>
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 330, display: "flex", justifyContent: "center", ...entra(frame, sevan + 26, fps), opacity: frame >= sevan + 26 ? (entra(frame, sevan + 26, fps).opacity as number) : 0 }}>
        <Cristal style={{ padding: "26px 40px 30px" }}>
          <div style={{ fontFamily: TITULAR, fontWeight: 600, fontSize: 52, color: T.tinta, letterSpacing: -1, textAlign: "center" }}>
            …y nadie se <span style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400 }}>entera</span>
          </div>
          <div style={{ fontFamily: "DejaVu Sans", fontSize: 54, color: "rgba(27,26,46,0.3)", textAlign: "center", letterSpacing: 8, marginTop: 6 }}>☆☆☆☆☆</div>
        </Cristal>
      </div>
      <Hora texto="11:00" emoji="🔔" />
    </AbsoluteFill>
  );
};

const ETarjeta: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [tarjeta] = ev("tarjeta", "tarjeta");
  const [nfc] = ev("nfc", "tarjeta");
  const estrellas = ev("estrella", "tarjeta");
  const [check] = ev("check", "tarjeta");
  const s6 = lin("s6", "tarjeta");
  const pt = muelle(frame, tarjeta - 8, fps, 15, 110);
  const halo = interpolate(frame, [tarjeta, tarjeta + 20, tarjeta + 70], [0, 1, 0.45], clamp);
  const movil = ip(frame, [s6 - 6, nfc + 4], [0, 1], Easing.inOut(Easing.cubic));
  const ondas = interpolate(frame, [nfc, nfc + 0.9 * fps], [0, 1], clamp);
  const llenas = estrellas.map((e) => muelle(frame, e, fps, 12, 200));
  const pulsar = interpolate(frame, [check - 10, check - 4, check + 4], [1, 0.94, 1], clamp);
  const hecho = frame >= check ? 1 : 0;
  return (
    <AbsoluteFill>
      <Camara hasta={1.06}>
        <Malla base="#2B2140" colores={["rgba(255,200,103,0.5)", "rgba(255,126,107,0.35)", "rgba(185,167,245,0.45)", "rgba(255,179,138,0.35)"]} />
        {/* bokeh cálido */}
        {Array.from({ length: 14 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: (i * 173) % 1080, top: 200 + ((i * 251) % 900), width: 90 + (i % 4) * 40, height: 90 + (i % 4) * 40, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,220,160,0.55), transparent 70%)", translate: `${Math.sin(frame / 60 + i) * 20}px ${Math.cos(frame / 70 + i) * 14}px` }} />
        ))}
        {/* mostrador */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 1240, bottom: 0, background: "linear-gradient(#E9D3B5, #C9A57C)" }} />
        {/* la tarjeta junto a la caja */}
        <div style={{ position: "absolute", left: 540 - 250 - movil * 140, top: 640, width: 500, height: 500, scale: String(0.85 + 0.15 * pt), opacity: Math.min(1, pt * 1.5), rotate: `${-3 + Math.sin(frame / 50) * 1.5}deg` }}>
          <div style={{ position: "absolute", inset: -40, borderRadius: 80, background: `radial-gradient(circle, rgba(255,214,140,${0.8 * halo}), transparent 70%)` }} />
          <Cristal radio={48} style={{ position: "absolute", inset: 0, padding: 22 }}>
            <div style={{ width: "100%", height: "100%", borderRadius: 30, overflow: "hidden" }}>
              <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          </Cristal>
        </div>
        {ondas > 0 && ondas < 1
          ? [0, 0.25, 0.5].map((d) => <div key={d} style={{ position: "absolute", left: 400 - 260, top: 890 - 260, width: 520, height: 520, borderRadius: 260, border: "6px solid rgba(255,230,170,0.9)", scale: String(interpolate(ondas, [d, 1], [0.4, 1.6], clamp)), opacity: interpolate(ondas, [d, d + 0.1, 1], [0, 1, 0], clamp) }} />)
          : null}
        {/* móvil que se acerca */}
        {frame >= s6 - 6 ? (
          <div style={{ position: "absolute", left: interpolate(movil, [0, 1], [1150, 470]), top: interpolate(movil, [0, 1], [1300, 470]), scale: "0.82", rotate: `${(1 - movil) * 20 - 4}deg`, filter: "drop-shadow(0 40px 50px rgba(20,10,40,0.45))" }}>
            <Movil style={{ position: "relative" }}>
              <PantallaValorar llenas={llenas} publicar={pulsar} hecho={hecho} />
            </Movil>
          </div>
        ) : null}
      </Camara>
      <div style={{ position: "absolute", left: 60, top: 300, ...entra(frame, tarjeta + 6, fps), opacity: frame >= tarjeta + 6 ? (entra(frame, tarjeta + 6, fps).opacity as number) * (1 - ip(frame, [s6, s6 + 15], [0, 1])) : 0 }}>
        <Cristal style={{ padding: "24px 34px 28px" }}>
          <div style={{ fontFamily: TITULAR, fontWeight: 600, fontSize: 50, color: T.crema, letterSpacing: -1 }}>
            una tarjeta <span style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400 }}>pequeñita</span>
          </div>
        </Cristal>
      </div>
      <div style={{ position: "absolute", left: 60, top: 300, ...entra(frame, check, fps), opacity: frame >= check ? (entra(frame, check, fps).opacity as number) : 0 }}>
        <Cristal style={{ padding: "24px 34px 28px" }}>
          <div style={{ fontFamily: TITULAR, fontWeight: 600, fontSize: 50, color: T.crema, letterSpacing: -1 }}>
            cinco estrellas <span style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400 }}>en segundos</span>
          </div>
        </Cristal>
      </div>
      <Hora texto="11:15" emoji="✨" />
    </AbsoluteFill>
  );
};

const EAtardecer: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [busca] = ev("busca", "atardecer");
  const [pin] = ev("pin", "atardecer");
  const consulta = "bar cerca del puerto";
  const letras = Math.floor(interpolate(frame, [busca, busca + 1.1 * fps], [0, consulta.length], clamp));
  const pp = muelle(frame, pin, fps, 11, 170);
  const camina = interpolate(frame, [0, 7 * fps], [140, 420]);
  return (
    <AbsoluteFill>
      <Camara hasta={1.06} origen="50% 80%">
        <AbsoluteFill style={{ background: "linear-gradient(#5E4BA8 0%, #C9649A 35%, #FF9A6B 58%, #FFC867 70%)" }} />
        <Malla base="transparent" colores={["rgba(255,126,107,0.45)", "rgba(185,167,245,0.4)", "rgba(255,200,103,0.4)", "rgba(94,75,168,0.4)"]} />
        <div style={{ position: "absolute", left: 540 - 190, top: 990, width: 380, height: 380, borderRadius: 190, background: "radial-gradient(circle, #FFF0C2, #FFB35C 55%, transparent 72%)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 1150, bottom: 0, background: "linear-gradient(#E07A6E, #6B4E8E)" }} />
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: 360 + ((i * 71) % 360) + Math.sin(frame / 18 + i) * 16, top: 1170 + i * 16, width: 140 - i * 10, height: 5, borderRadius: 3, background: "rgba(255,226,170,0.8)", opacity: 0.35 + 0.35 * Math.sin(frame / 8 + i) }} />
        ))}
        {/* paseo marítimo con palmeras */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 1450, bottom: 0, background: "#3B2D5C" }} />
        {[90, 520, 900].map((x, k) => (
          <svg key={x} viewBox="0 0 200 520" width={200} height={520} style={{ position: "absolute", left: x - 100, top: 960, rotate: `${Math.sin(frame / 50 + k) * 1.5}deg`, transformOrigin: "50% 100%" }}>
            <path d="M100 520 Q92 300 110 120" stroke="#2A1F45" strokeWidth={16} fill="none" />
            {[-60, -20, 20, 60, 100, 150].map((a) => (
              <path key={a} d="M110 120 Q160 100 200 140" stroke="#2A1F45" strokeWidth={14} fill="none" strokeLinecap="round" transform={`rotate(${a} 110 120)`} />
            ))}
          </svg>
        ))}
        {/* paseante */}
        <svg viewBox="0 0 100 240" width={100} height={240} style={{ position: "absolute", left: camina, top: 1260 }}>
          <circle cx={50} cy={30} r={22} fill="#2A1F45" />
          <rect x={30} y={56} width={40} height={100} rx={18} fill="#2A1F45" />
          <rect x={32} y={150} width={14} height={80} rx={7} fill="#2A1F45" transform={`rotate(${Math.sin(frame / 7) * 14} 39 150)`} />
          <rect x={54} y={150} width={14} height={80} rx={7} fill="#2A1F45" transform={`rotate(${-Math.sin(frame / 7) * 14} 61 150)`} />
          <rect x={62} y={70} width={12} height={20} rx={3} fill="#FFE9B0" />
        </svg>
      </Camara>
      {/* búsqueda */}
      <div style={{ position: "absolute", left: 70, right: 70, top: 330, ...entra(frame, busca - 4, fps), opacity: frame >= busca - 4 ? (entra(frame, busca - 4, fps).opacity as number) : 0 }}>
        <Cristal radio={999} style={{ padding: "22px 34px 24px", display: "flex", gap: 18, alignItems: "center" }}>
          <span style={{ fontFamily: EMOJI, fontSize: 44 }}>🔎</span>
          <span style={{ fontFamily: TITULAR, fontWeight: 500, fontSize: 46, color: T.crema }}>
            {consulta.slice(0, letras)}
            <span style={{ opacity: frame % 30 < 15 ? 1 : 0 }}>|</span>
          </span>
        </Cristal>
      </div>
      {/* resultado con la reseña nueva */}
      {frame >= pin - 4 ? (
        <div style={{ position: "absolute", left: 90, right: 90, top: 520, scale: String(0.9 + 0.1 * pp), opacity: Math.min(1, pp * 1.6), translate: `0 ${(1 - pp) * 60}px` }}>
          <Cristal style={{ padding: "34px 40px 38px" }} tinte="rgba(255,255,255,0.3)">
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <div style={{ width: 96, height: 96, borderRadius: 30, background: "linear-gradient(135deg,#FF9A6B,#FF7E6B)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: EMOJI, fontSize: 52 }}>☕</div>
              <div>
                <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 64, color: T.crema, lineHeight: 1 }}>Bar Lola</div>
                <div style={{ fontFamily: "DejaVu Sans", fontSize: 38, color: T.oro, letterSpacing: 4 }}>★★★★★</div>
              </div>
            </div>
            <div style={{ marginTop: 22, padding: "18px 22px", borderRadius: 24, background: "rgba(255,255,255,0.16)", fontFamily: TEXTO, fontWeight: 500, fontSize: 34, color: T.crema, lineHeight: 1.25 }}>
              <span style={{ fontFamily: TITULAR, fontWeight: 700, fontSize: 26, color: T.oro, display: "block", marginBottom: 4 }}>RESEÑA NUEVA · hoy</span>
              «Café riquísimo y un trato de diez.»
            </div>
          </Cristal>
        </div>
      ) : null}
      <Hora texto="20:30" emoji="🌇" />
    </AbsoluteFill>
  );
};

const ECierre: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [marca] = ev("marca", "cierre");
  const [telefono] = ev("telefono", "cierre");
  const [pregunta] = ev("pregunta", "cierre");
  const pm = muelle(frame, marca - 6, fps, 14, 120);
  return (
    <AbsoluteFill>
      <Camara hasta={1.05}>
        <AbsoluteFill style={{ background: "linear-gradient(#141238, #2C2468 55%, #5E4BA8)" }} />
        <Malla base="transparent" colores={["rgba(185,167,245,0.35)", "rgba(255,126,107,0.22)", "rgba(127,209,185,0.2)", "rgba(255,200,103,0.18)"]} />
        {Array.from({ length: 40 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: (i * 211) % 1080, top: (i * 137) % 1300, width: 4 + (i % 3) * 2, height: 4 + (i % 3) * 2, borderRadius: 4, background: "#FFF6EA", opacity: interpolate(frame, [i * 3, i * 3 + 30], [0, 0.4 + 0.5 * Math.abs(Math.sin(frame / 25 + i))], clamp) }} />
        ))}
        {/* luna */}
        <div style={{ position: "absolute", right: 120, top: 260, width: 150, height: 150, borderRadius: 75, background: "#FFF3D6", boxShadow: "0 0 80px 30px rgba(255,243,214,0.25)" }} />
        <div style={{ position: "absolute", right: 90, top: 240, width: 150, height: 150, borderRadius: 75, background: "#1E1A4A" }} />
      </Camara>
      <div style={{ position: "absolute", left: 70, right: 70, top: 420, scale: String(0.92 + 0.08 * pm), opacity: Math.min(1, pm * 1.5) }}>
        <Cristal style={{ padding: "40px 44px 44px" }} tinte="rgba(255,255,255,0.14)">
          <div style={{ display: "flex", gap: 34, alignItems: "center" }}>
            <div style={{ width: 300, height: 300, borderRadius: 30, overflow: "hidden", flexShrink: 0, boxShadow: "0 20px 40px rgba(0,0,0,0.3)", rotate: `${Math.sin(frame / 40) * 2 - 3}deg` }}>
              <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div>
              <div style={{ fontFamily: TEXTO, fontWeight: 500, fontSize: 30, color: "rgba(255,246,234,0.75)" }}>tarjetas de reseñas</div>
              <div style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 92, color: T.crema, letterSpacing: -3, lineHeight: 0.95 }}>NFC</div>
              <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 90, color: T.oro, lineHeight: 0.95 }}>Melilla</div>
            </div>
          </div>
          <div style={{ marginTop: 34, display: "flex", justifyContent: "center", ...entra(frame, telefono - 4, fps), opacity: frame >= telefono - 4 ? (entra(frame, telefono - 4, fps).opacity as number) : 0 }}>
            <div style={{ background: T.crema, borderRadius: 999, padding: "18px 44px 22px", fontFamily: TITULAR, fontWeight: 700, fontSize: 70, color: T.tinta, letterSpacing: -1, whiteSpace: "nowrap", boxShadow: "0 16px 40px rgba(0,0,0,0.3)" }}>
              <span style={{ fontFamily: EMOJI, fontSize: 52 }}>📞 </span>+34 603 11 45 26
            </div>
          </div>
        </Cristal>
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, top: 1130, ...entra(frame, pregunta, fps), opacity: frame >= pregunta ? (entra(frame, pregunta, fps).opacity as number) : 0 }}>
        <Cristal style={{ padding: "28px 36px 32px" }} tinte="rgba(255,255,255,0.16)">
          <div style={{ fontFamily: TITULAR, fontWeight: 600, fontSize: 52, color: T.crema, letterSpacing: -1, lineHeight: 1.1 }}>
            ¿Con qué desayuno <span style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400 }}>empiezas el día?</span> <span style={{ fontFamily: EMOJI }}>☕🥐</span>
          </div>
          <div style={{ fontFamily: TEXTO, fontWeight: 500, fontSize: 32, color: "rgba(255,246,234,0.75)", marginTop: 10 }}>Te leo en comentarios 👇</div>
        </Cristal>
      </div>
      <Hora texto="21:00" emoji="🌙" en={6} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ subtítulos tranquilos (frase con la palabra activa encendida)
type Pal = { w: string; from: number; to: number; linea: string };
const SIN_SUBS = new Set(["s9"]);
const frases = (() => {
  const out: Pal[][] = [];
  let actual: Pal[] = [];
  for (const p of timings.palabras as Pal[]) {
    if (SIN_SUBS.has(p.linea)) continue;
    if (actual.length >= 5 || (actual.length && actual[0].linea !== p.linea)) {
      out.push(actual);
      actual = [];
    }
    actual.push(p);
    if (/[.,:!?…]$/.test(p.w) && actual.length >= 2) {
      out.push(actual);
      actual = [];
    }
  }
  if (actual.length) out.push(actual);
  return out;
})();

const Subtitulos: React.FC = () => {
  const frame = useCurrentFrame();
  const idx = frases.findIndex((pg, i) => frame >= pg[0].from - 4 && frame < (frases[i + 1]?.[0].from ?? pg[pg.length - 1].to + 30) - 4);
  if (idx < 0) return null;
  const pg = frases[idx];
  const fin = pg[pg.length - 1].to + 26;
  if (frame > fin) return null;
  const a = interpolate(frame, [pg[0].from - 4, pg[0].from + 4, fin - 8, fin], [0, 1, 1, 0], clamp);
  return (
    <div style={{ position: "absolute", left: 70, right: 130, top: 1490, display: "flex", justifyContent: "center", opacity: a, translate: `0 ${(1 - a) * 14}px` }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 16px", padding: "14px 30px 18px", borderRadius: 30, background: "rgba(20,16,40,0.38)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", border: "1px solid rgba(255,255,255,0.18)" }}>
        {pg.map((p, i) => {
          const dicha = frame >= p.from - 1;
          const activa = dicha && frame < (pg[i + 1]?.from ?? p.to + 10);
          return (
            <span key={i} style={{ fontFamily: TITULAR, fontWeight: 600, fontSize: 56, lineHeight: 1.2, letterSpacing: -0.5, color: activa ? T.oro : "#FFF6EA", opacity: dicha ? 1 : 0.45, textShadow: activa ? "0 0 24px rgba(255,200,103,0.55)" : "none" }}>
              {p.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ transiciones
/** Destello de luz cálida sobre el corte (fuga de luz de película), sin acortar la línea de tiempo. */
const Destello: React.FC<{ seed: number; hue?: number }> = ({ seed, hue = 0 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = interpolate(frame, [0, durationInFrames - 1], [0, 1], clamp);
  const a = Math.sin(p * Math.PI) ** 1.5;
  const x = interpolate(p, [0, 1], [-30, 120]) + seed * 3;
  const y = 30 + Math.sin(seed) * 20;
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: a, filter: `hue-rotate(${hue}deg)` }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 55% 70% at ${x}% ${y}%, rgba(255,190,110,0.95), rgba(255,120,80,0.55) 40%, transparent 70%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 40% 50% at ${110 - x}% ${100 - y}%, rgba(255,230,170,0.7), transparent 65%)` }} />
      <AbsoluteFill style={{ background: `linear-gradient(${100 + seed * 10}deg, transparent 30%, rgba(255,240,210,${0.55 * a}) 50%, transparent 70%)` }} />
    </AbsoluteFill>
  );
};

const ESCENAS: Record<string, React.FC> = { amanecer: EAmanecer, cafe: ECafe, cliente: ECliente, tarjeta: ETarjeta, atardecer: EAtardecer, cierre: ECierre };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
/** Qué pasa tras cada escena: transición (solapa) o destello de luz (no solapa). */
const PASO: Record<string, { tipo: "transicion"; n: number; p: () => any } | { tipo: "destello"; n: number; seed: number; hue: number }> = {
  amanecer: { tipo: "destello", n: 50, seed: 3, hue: 0 },
  cafe: { tipo: "transicion", n: 24, p: () => slide({ direction: "from-right" }) },
  cliente: { tipo: "transicion", n: 26, p: () => fade() },
  tarjeta: { tipo: "destello", n: 56, seed: 8, hue: 340 },
  atardecer: { tipo: "transicion", n: 28, p: () => wipe({ direction: "from-top" }) },
};

export const Bar: React.FC = () => {
  const items: React.ReactNode[] = [];
  timings.escenas.forEach((e) => {
    const C = ESCENAS[e.id];
    const paso = PASO[e.id];
    const extra = paso && paso.tipo === "transicion" ? paso.n : 0;
    items.push(
      <TransitionSeries.Sequence key={e.id} durationInFrames={e.dur + extra} name={e.id}>
        <C />
      </TransitionSeries.Sequence>,
    );
    if (!paso) return;
    if (paso.tipo === "transicion") {
      items.push(<TransitionSeries.Transition key={`t-${e.id}`} presentation={paso.p()} timing={e.id === "cafe" ? springTiming({ config: { damping: 200 }, durationInFrames: paso.n }) : linearTiming({ durationInFrames: paso.n, easing: Easing.inOut(Easing.cubic) })} />);
    } else {
      items.push(
        <TransitionSeries.Overlay key={`o-${e.id}`} durationInFrames={paso.n}>
          <Destello seed={paso.seed} hue={paso.hue} />
        </TransitionSeries.Overlay>,
      );
    }
  });
  return (
    <AbsoluteFill style={{ background: T.noche }}>
      <TransitionSeries>{items}</TransitionSeries>
      <Subtitulos />
      <Grano />
      <Audio src={staticFile("mezcla_bar.wav")} />
    </AbsoluteFill>
  );
};
