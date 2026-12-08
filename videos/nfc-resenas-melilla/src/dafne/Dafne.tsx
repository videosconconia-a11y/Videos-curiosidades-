import { Audio } from "@remotion/media";
import { evolvePath } from "@remotion/paths";
import React from "react";
import { AbsoluteFill, Easing, continueRender, delayRender, interpolate, random, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import timings from "../timings_dafne.json";
import { Bokeh, BrilloSuelo, Cincelada, Destellos, Estrella, FugaDeLuz, Galeria, Grano, Halo, Herramientas, LluviaDorada, LuzDeVela, Ondas, Ornamento, Proyector, Publico, Rayos, Ruta, Vela } from "./efectos";

/**
 * «APOLO Y DAFNE: DEL LAUREL AL MÁRMOL» — recurso audiovisual (16:9, 1:59) para una exposición oral de Literatura Universal.
 * Hilo conductor: Bernini (Apolo y Dafne, 1622–1625) ↔ Petrarca (Cancionero): el amor imposible que se convierte en laurel,
 * y el laurel que se convierte en símbolo de gloria poética (y que llega a España con el soneto XIII de Garcilaso). Estética de sala de museo, texto mínimo en pantalla.
 */

const CINZEL = "Dafne Cinzel";
const CORM = "Dafne Cormorant";
if (typeof document !== "undefined") {
  const h = delayRender("fuentes Dafne");
  const caras = [
    new FontFace(CINZEL, `url(${staticFile("fuentes/cinzel-400.ttf")})`, { weight: "400" }),
    new FontFace(CINZEL, `url(${staticFile("fuentes/cinzel-700.ttf")})`, { weight: "700" }),
    new FontFace(CORM, `url(${staticFile("fuentes/cormorant-500.ttf")})`, { weight: "500" }),
    new FontFace(CORM, `url(${staticFile("fuentes/cormorant-500i.ttf")})`, { weight: "500", style: "italic" }),
  ];
  Promise.all(caras.map((c) => c.load().then((f) => document.fonts.add(f))))
    .then(() => continueRender(h))
    .catch((e) => {
      console.error(e);
      continueRender(h);
    });
}

const T = timings;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const suave = Easing.inOut(Easing.cubic);
const salida = Easing.bezier(0.16, 1, 0.3, 1);
const ip = (f: number, a: number[], b: number[], e: (t: number) => number = suave) => interpolate(f, a, b, { ...clamp, easing: e });
const esc = (id: string) => T.escenas.find((e) => e.id === id)!;
const CRUCE = 14; // medio fundido encadenado entre escenas (fotogramas)
// cada escena (salvo la primera) arranca CRUCE fotogramas antes para el fundido: sus tiempos locales se desplazan
const off = (id: string) => (id === "roma" ? 0 : CRUCE);
const ev = (tipo: string, escena: string) => T.eventos.find((e) => e.tipo === tipo && e.escena === escena)!.f - esc(escena).from + off(escena);
const durL = (id: string) => esc(id).dur + off(id);
const ORO = "#D9B45A";
const ORO_CLARO = "#F3DFA2";

// ------------------------------------------------------------------ laurel procedural
const HOJA = "M0 0 C 14 -11, 44 -12, 70 0 C 44 12, 14 11, 0 0 Z";
const Rama: React.FC<{ x: number; y: number; ang: number; largo: number; p: number; semilla: string; curva?: number; escala?: number; color?: string }> = ({ x, y, ang, largo, p, semilla, curva = 0.25, escala = 1, color }) => {
  if (p <= 0) return null;
  const r = (ang * Math.PI) / 180;
  const ex = x + Math.cos(r) * largo;
  const ey = y + Math.sin(r) * largo;
  const cx = (x + ex) / 2 - Math.sin(r) * largo * curva;
  const cy = (y + ey) / 2 + Math.cos(r) * largo * curva;
  const tallo = `M${x} ${y} Q${cx} ${cy} ${ex} ${ey}`;
  const ev = evolvePath(Math.min(1, p * 1.15), tallo);
  const pt = (t: number) => {
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const c = t * t;
    const px = a * x + b * cx + c * ex;
    const py = a * y + b * cy + c * ey;
    const dx = 2 * (1 - t) * (cx - x) + 2 * t * (ex - cx);
    const dy = 2 * (1 - t) * (cy - y) + 2 * t * (ey - cy);
    return { px, py, deg: (Math.atan2(dy, dx) * 180) / Math.PI };
  };
  const n = Math.max(4, Math.round(largo / 34));
  const hojas = [];
  for (let i = 0; i < n; i++) {
    const t = 0.12 + (i / n) * 0.86;
    const aparece = interpolate(p, [t * 0.85, t * 0.85 + 0.2], [0, 1], clamp);
    if (aparece <= 0) continue;
    const { px, py, deg } = pt(t);
    const lado = i % 2 ? 1 : -1;
    const tam = (0.55 + random(`${semilla}${i}`) * 0.35) * escala * (1 - t * 0.35);
    const verde = color ?? ["#41672F", "#557F3A", "#6C9448", "#3A5C2A"][i % 4];
    hojas.push(
      <g key={i} transform={`translate(${px} ${py}) rotate(${deg + lado * (38 + random(`${semilla}a${i}`) * 18)}) scale(${tam * aparece})`}>
        <path d={HOJA} fill={verde} />
        <path d="M2 0 L64 0" stroke="rgba(230,240,200,0.45)" strokeWidth={1.6} />
      </g>,
    );
  }
  const punta = pt(1);
  return (
    <g>
      <path d={tallo} fill="none" stroke="#5B4429" strokeWidth={5 * escala} strokeLinecap="round" strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} />
      {hojas}
      {p >= 0.95 ? (
        <g transform={`translate(${punta.px} ${punta.py}) rotate(${punta.deg}) scale(${0.5 * escala})`}>
          <path d={HOJA} fill={color ?? "#6C9448"} />
        </g>
      ) : null}
    </g>
  );
};

// ------------------------------------------------------------------ Dafne en mármol (silueta estilizada inspirada en el grupo de Bernini)
const PIEL = {
  pelo: "M276 196 C230 170 180 180 140 214 C120 232 96 236 70 232 C100 252 132 252 160 244 C130 268 110 282 84 290 C126 296 168 284 206 262 C232 248 254 236 270 230 Z",
  cabeza: "M262 232 C258 196 280 172 310 176 C340 180 352 206 346 236 C342 262 322 282 300 282 C278 282 264 260 262 232 Z",
  cuello: "M286 272 L314 272 L320 310 L280 310 Z",
  torso: "M262 300 C240 360 236 430 250 500 C262 560 270 600 268 640 L352 640 C350 600 356 560 366 500 C382 430 372 360 340 300 Z",
  pierna1: "M268 630 C262 740 250 840 236 960 L300 960 C306 860 312 760 314 640 Z",
  pierna2: "M310 640 C326 760 344 860 372 960 L432 960 C404 850 376 740 352 630 Z",
  manto: "M270 600 C210 630 150 690 96 770 C160 760 218 730 274 690 Z",
  brazo1: "M248 312 C226 270 212 236 214 196 C216 150 230 108 238 64 L252 40 L262 66 C252 110 240 150 240 196 C240 232 256 266 282 302 Z",
  brazo2: "M326 306 C370 290 404 262 414 226 C424 186 442 130 456 90 L472 66 L476 96 C464 136 448 190 440 232 C428 280 392 312 350 326 Z",
};

const Marmol: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => (
  <>
    <defs>
      <clipPath id={`clip${id}`}>{children}</clipPath>
      <linearGradient id={`grad${id}`} x1="0.8" y1="0" x2="0.1" y2="1">
        <stop offset="0" stopColor="#FBF7EE" />
        <stop offset="0.55" stopColor="#E2DACB" />
        <stop offset="1" stopColor="#A89E8E" />
      </linearGradient>
      <filter id={`vetas${id}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.006 0.02" numOctaves={4} seed={7} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.33  0 0 0 0 0.3  -2.2 0 0 0 1.25" />
      </filter>
    </defs>
  </>
);

const DafneFigura: React.FC<{ ramas: number; corteza: number; brillo?: number; id: string }> = ({ ramas, corteza, brillo = 1, id }) => {
  const frame = useCurrentFrame();
  // los trazos (brazos) no recortan en clipPath: se dibujan aparte con el mismo mármol
  return (
    <svg viewBox="0 0 600 1000" width="100%" height="100%" style={{ overflow: "visible", filter: `brightness(${brillo})` }}>
      <Marmol id={id}>{Object.values(PIEL).map((d) => <path key={d} d={d} />)}</Marmol>
      {/* raíces */}
      {corteza > 0.3
        ? [268, 300, 402, 432].map((x, i) => {
            const p = ip(corteza, [0.3, 1], [0, 1]);
            const d = `M${x} 950 C${x + (i % 2 ? 30 : -30)} 985 ${x + (i % 2 ? 60 : -70)} 1000 ${x + (i % 2 ? 90 : -110)} 1030`;
            const e = evolvePath(p, d);
            return <path key={i} d={d} stroke="#6A4E30" strokeWidth={14 - i * 2} fill="none" strokeLinecap="round" strokeDasharray={e.strokeDasharray} strokeDashoffset={e.strokeDashoffset} />;
          })
        : null}
      <g clipPath={`url(#clip${id})`}>
        <rect x={0} y={0} width={600} height={1000} fill={`url(#grad${id})`} />
        <rect x={0} y={0} width={600} height={1000} filter={`url(#vetas${id})`} opacity={0.5} />
        {/* corteza que sube desde los pies */}
        <g opacity={0.95}>
          <rect x={0} y={1000 - corteza * 520} width={600} height={corteza * 520} fill="#6E5236" />
          {Array.from({ length: 26 }).map((_, i) => (
            <path key={i} d={`M${i * 24 + 4} 1000 C${i * 24 + 14} 900 ${i * 24 - 6} 820 ${i * 24 + 8} ${1000 - corteza * 520}`} stroke="#4A3420" strokeWidth={4} fill="none" opacity={corteza > 0 ? 0.8 : 0} />
          ))}
          <rect x={0} y={1000 - corteza * 520 - 40} width={600} height={40} fill="url(#borde)" />
        </g>
        <rect x={0} y={0} width={600} height={1000} fill="url(#sombra)" />
      </g>
      <defs>
        <linearGradient id="borde" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6E5236" stopOpacity={0} />
          <stop offset="1" stopColor="#6E5236" stopOpacity={0.9} />
        </linearGradient>
        <radialGradient id="sombra" cx="0.75" cy="0.15" r="0.9">
          <stop offset="0.3" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.45} />
        </radialGradient>
      </defs>
      {/* laurel que brota de las manos y del pelo */}
      <Rama x={250} y={44} ang={-100} largo={230} p={ip(ramas, [0, 0.8], [0, 1])} semilla="a" curva={-0.2} />
      <Rama x={250} y={44} ang={-145} largo={170} p={ip(ramas, [0.1, 0.9], [0, 1])} semilla="b" curva={0.25} />
      <Rama x={250} y={44} ang={-60} largo={150} p={ip(ramas, [0.2, 1], [0, 1])} semilla="c" curva={-0.3} />
      <Rama x={470} y={72} ang={-70} largo={240} p={ip(ramas, [0.05, 0.85], [0, 1])} semilla="d" curva={0.2} />
      <Rama x={470} y={72} ang={-25} largo={170} p={ip(ramas, [0.15, 0.95], [0, 1])} semilla="e" curva={-0.25} />
      <Rama x={470} y={72} ang={-115} largo={140} p={ip(ramas, [0.25, 1], [0, 1])} semilla="f" curva={0.3} />
      <Rama x={110} y={230} ang={-160} largo={120} p={ip(ramas, [0.4, 1], [0, 1])} semilla="g" escala={0.8} />
      {/* brillo de luz que respira */}
      <circle cx={420} cy={200} r={260} fill="url(#luz)" opacity={0.25 + 0.05 * Math.sin(frame / 30)} />
      <defs>
        <radialGradient id="luz">
          <stop offset="0" stopColor="#FFF6DC" stopOpacity={0.8} />
          <stop offset="1" stopColor="#FFF6DC" stopOpacity={0} />
        </radialGradient>
      </defs>
    </svg>
  );
};

// ------------------------------------------------------------------ Apolo en línea dorada (boceto que se dibuja solo)
const APOLO = [
  "M318 200 C318 168 340 148 364 148 C392 148 410 170 408 200 C406 232 386 250 362 250 C338 250 318 230 318 200 Z",
  "M322 186 C318 150 352 132 384 140 C404 146 414 162 412 182 C396 168 370 162 346 170 Z",
  "M330 262 C306 330 300 420 318 520 L392 520 C410 430 412 340 396 262 Z",
  "M386 280 C440 300 500 330 566 360 L574 384 C506 362 446 338 382 318 Z",
  "M334 282 C290 310 248 350 218 392 L204 380 C230 336 274 296 322 268 Z",
  "M372 512 C396 600 420 700 470 820 L500 812 C460 700 430 600 404 508 Z",
  "M330 512 C300 610 250 720 170 830 L144 816 C214 710 266 600 300 508 Z",
  "M330 270 C270 250 180 270 90 340 C150 340 210 350 260 380 C290 340 314 300 330 270 Z",
];
const ApoloFigura: React.FC<{ p: number }> = ({ p }) => (
  <svg viewBox="0 0 640 1000" width="100%" height="100%" style={{ overflow: "visible" }}>
    <g transform="rotate(8 360 520)">
    {APOLO.map((d, i) => {
      const e = evolvePath(ip(p, [i * 0.07, i * 0.07 + 0.45], [0, 1]), d);
      return <path key={i} d={d} stroke={ORO} strokeWidth={5} fill={`rgba(217,180,90,${0.12 * ip(p, [0.6, 1], [0, 1])})`} strokeLinecap="round" strokeDasharray={e.strokeDasharray} strokeDashoffset={e.strokeDashoffset} style={{ filter: `drop-shadow(0 0 10px rgba(217,180,90,0.7))` }} />;
    })}
    </g>
  </svg>
);

// ------------------------------------------------------------------ Petrarca de perfil, con su capucha roja
const Petrarca: React.FC<{ color?: string; capucha?: string; style?: React.CSSProperties }> = ({ color = "#2A1C12", capucha = "#7A1E1E", style }) => (
  <svg viewBox="0 0 500 600" style={{ overflow: "visible", ...style }}>
    <path d="M80 600 C90 520 130 470 190 450 C170 430 160 410 160 380 C140 370 130 340 140 300 C150 240 190 190 250 180 C300 172 340 190 360 220 C370 240 372 260 368 280 C380 300 392 318 398 332 C402 342 392 346 384 348 C386 360 384 368 378 372 C382 380 380 390 372 394 C376 410 370 424 350 428 C330 432 318 440 316 460 C380 480 430 530 450 600 Z" fill={color} />
    <path d="M136 320 C120 230 170 150 258 146 C332 144 374 186 378 244 C340 222 290 216 250 226 C206 238 176 270 166 340 Z" fill={capucha} />
    <path d="M138 300 C104 370 96 440 108 500 C130 460 150 432 176 414 C160 380 150 344 150 310 Z" fill={capucha} />
    <path d="M80 600 C96 540 126 500 170 480 C150 520 140 560 138 600 Z" fill={capucha} opacity={0.85} />
  </svg>
);

// ------------------------------------------------------------------ elementos de sala
const Sala: React.FC<{ tono?: string; foco?: number }> = ({ tono = "#1B130C", foco = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, ${tono}, #050302 75%)` }}>
      <div style={{ position: "absolute", left: 960 - 520, top: -80, width: 1040, height: 1240, background: "linear-gradient(rgba(255,236,200,0.16), rgba(255,236,200,0.02) 80%)", clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)", filter: "blur(18px)", opacity: foco }} />
      {Array.from({ length: 40 }).map((_, i) => {
        const x = 620 + random(`px${i}`) * 680 + Math.sin(frame / 50 + i) * 20;
        const y = ((random(`py${i}`) * 1100 - frame * (0.2 + random(`pv${i}`) * 0.4)) % 1100 + 1100) % 1100;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: 3, height: 3, borderRadius: 2, background: "rgba(255,240,210,0.5)", opacity: foco * (0.3 + 0.7 * random(`po${i}`)) }} />;
      })}
    </AbsoluteFill>
  );
};

const Pergamino: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #F1E3C4, #CDB487 70%, #8E7247)" }}>
    <AbsoluteFill style={{ opacity: 0.35, mixBlendMode: "multiply" }}>
      <svg width={1920} height={1080}>
        <filter id="papel">
          <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves={4} seed={3} />
          <feColorMatrix type="saturate" values="0.2" />
        </filter>
        <rect width={1920} height={1080} filter="url(#papel)" />
      </svg>
    </AbsoluteFill>
  </AbsoluteFill>
);

const Etiqueta: React.FC<{ texto: string; en: number; hasta: number; claro?: boolean }> = ({ texto, en, hasta, claro = true }) => {
  const frame = useCurrentFrame();
  const o = ip(frame, [en, en + 20], [0, 1]) * ip(frame, [hasta - 20, hasta], [1, 0]);
  const l = ip(frame, [en, en + 30], [0, 120], salida);
  return (
    <div style={{ position: "absolute", left: 120, bottom: 110, display: "flex", alignItems: "center", gap: 24, opacity: o }}>
      <div style={{ width: l, height: 2, background: claro ? ORO : "#6B4A1F" }} />
      <div style={{ fontFamily: CINZEL, fontWeight: 400, fontSize: 34, letterSpacing: 8, color: claro ? ORO_CLARO : "#4A3215" }}>{texto}</div>
    </div>
  );
};

const Vineta: React.FC<{ f?: number }> = ({ f = 0.7 }) => <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, transparent 50%, rgba(0,0,0,${f}) 100%)`, pointerEvents: "none" }} />;

const Pedestal: React.FC<{ left: number; ancho?: number; opacity?: number }> = ({ left, ancho = 520, opacity = 1 }) => (
  <div style={{ position: "absolute", left, top: 930, width: ancho, height: 200, opacity }}>
    <div style={{ height: 26, background: "linear-gradient(#E9E1D2, #B9AF9E)", borderRadius: 4 }} />
    <div style={{ margin: "0 24px", height: 180, background: "linear-gradient(90deg, #4A4238, #8A8070 30%, #6A6155 70%, #3A332B)" }} />
  </div>
);

// ------------------------------------------------------------------ escenas
const BRILLOS_DAFNE: [number, number][] = [[960, 268], [985, 420], [915, 140], [1100, 150], [955, 560], [930, 760], [1040, 700], [870, 300]];
const ERoma: React.FC = () => {
  const frame = useCurrentFrame();
  const dedos = ev("dedos", "roma");
  const corteza = ev("corteza", "roma");
  const d = durL("roma");
  const luz = ip(frame, [0, 50], [0, 1]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sala foco={luz} />
      <Galeria dx={-frame * 0.25} luz={luz} />
      <Rayos fuerza={luz} />
      <div style={{ position: "absolute", inset: 0, scale: String(interpolate(frame, [0, d], [1, 1.07])), transformOrigin: "50% 40%", opacity: luz }}>
      <BrilloSuelo />
      <Pedestal left={700} />
      <div style={{ position: "absolute", left: 702, top: 80, width: 516, height: 860 }}>
        <DafneFigura id="r" ramas={ip(frame, [dedos - 6, dedos + 80], [0, 1], Easing.out(Easing.quad))} corteza={ip(frame, [corteza - 4, corteza + 50], [0, 0.55])} brillo={0.6 + 0.4 * luz} />
      </div>
      </div>
      <Destellos puntos={BRILLOS_DAFNE} desde={40} semilla="rm" />
      <Estrella x={915} y={130} t={(frame - dedos) / 26} tam={110} />
      <Estrella x={1105} y={150} t={(frame - dedos - 8) / 26} tam={90} />
      <Bokeh n={14} zona={[0, 0, 1920, 1080]} fuerza={luz * 0.8} semilla="rbk" />
      <Etiqueta texto="ROMA · 1625" en={30} hasta={d + 10} />
      <Vineta f={0.85} />
    </AbsoluteFill>
  );
};

const LATIN = ["QVISQVIS AMANS SEQVITVR", "FVGITIVAE GAVDIA FORMAE"];
const ETaller: React.FC = () => {
  const frame = useCurrentFrame();
  const v23 = ev("veintitres", "taller");
  const met = ev("metros", "taller");
  const bar = ev("barberini", "taller");
  const amar = ev("amargas", "taller");
  const d = durL("taller");
  const acerca = interpolate(frame, [0, bar - 20], [1.07, 1.22], { ...clamp, easing: suave });
  const placa = ip(frame, [bar - 16, bar + 20], [0, 1]);
  const regla = ip(frame, [met - 6, met + 40], [0, 1], salida);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sala tono="#1E150C" />
      <Galeria dx={-40 - frame * 0.2} luz={1 - placa} />
      <Rayos fuerza={1 - 0.6 * placa} />
      <div style={{ position: "absolute", inset: 0, scale: String(acerca), transformOrigin: "50% 40%", opacity: 1 - 0.7 * placa, filter: `blur(${placa * 6}px)` }}>
        <Pedestal left={700} />
        <div style={{ position: "absolute", left: 702, top: 80, width: 516, height: 860 }}>
          <DafneFigura id="t" ramas={1} corteza={0.55} brillo={1.05} />
        </div>
        {/* regla dorada: casi dos metros y medio */}
        <div style={{ position: "absolute", left: 1290, top: 80, width: 2, height: 850 * regla, background: ORO }} />
        {Array.from({ length: 11 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: 1282, top: 80 + i * 85, width: 18, height: 2, background: ORO, opacity: regla > i / 10 ? 1 : 0 }} />
        ))}
        <div style={{ position: "absolute", left: 1320, top: 470, fontFamily: CINZEL, fontWeight: 700, fontSize: 52, color: ORO_CLARO, letterSpacing: 4, opacity: regla, whiteSpace: "nowrap" }}>2,43 m</div>
      </div>
      {/* golpes de cincel: maza, chispas y esquirlas */}
      {Array.from({ length: 7 }).map((_, i) => {
        const g = met + 6 + i * 20;
        const px = [930, 1010, 960, 1080, 900, 990, 1040][i];
        const py = [300, 450, 620, 220, 520, 760, 380][i];
        return <Cincelada key={i} x={px} y={py} t={frame - g} semilla={`c${i}`} />;
      })}
      <Herramientas x={1040} y={560} golpe={(((frame - met - 6) % 20) + 20) % 20 / 20} opacidad={ip(frame, [met - 10, met + 10], [0, 1]) * ip(frame, [bar - 40, bar - 20], [1, 0])} />
      {/* polvo de mármol del cincel */}
      {Array.from({ length: 26 }).map((_, i) => {
        const t = ((frame + i * 17) % 90) / 90;
        return <div key={i} style={{ position: "absolute", left: 820 + random(`pt${i}`) * 300 + t * 60 * (random(`pd${i}`) - 0.5) * 4, top: 260 + random(`py${i}`) * 300 + t * t * 220, width: 5, height: 5, borderRadius: 3, background: "#F4EEE2", opacity: (1 - t) * 0.6 * (1 - placa) * ip(frame, [met, met + 20], [0, 1]) }} />;
      })}
      {/* 23 años */}
      <div style={{ position: "absolute", left: 170, top: 300, textAlign: "center", opacity: ip(frame, [v23 - 8, v23 + 16], [0, 1]) * ip(frame, [bar - 30, bar - 10], [1, 0]), scale: String(ip(frame, [v23 - 8, v23 + 30], [0.85, 1], salida)) }}>
        <div style={{ fontFamily: CINZEL, fontWeight: 700, fontSize: 260, lineHeight: 1, color: ORO_CLARO, textShadow: `0 0 40px rgba(217,180,90,0.45)` }}>23</div>
        <div style={{ fontFamily: CINZEL, fontSize: 40, letterSpacing: 18, color: ORO, marginTop: 10 }}>AÑOS</div>
      </div>
      {/* la cartela de Barberini, en primer plano */}
      <div style={{ position: "absolute", left: 360, right: 360, top: 330, height: 360, opacity: placa, translate: `0 ${(1 - placa) * 60}px` }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 30, background: "linear-gradient(160deg, #F3EEE4, #CFC6B6 60%, #B5AB99)", boxShadow: "0 40px 80px rgba(0,0,0,0.6), inset 0 0 40px rgba(90,70,40,0.35)" }} />
        <div style={{ position: "absolute", inset: 22, borderRadius: 20, border: "3px solid rgba(110,90,60,0.5)" }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18 }}>
          {LATIN.map((l, i) => (
            <div key={i} style={{ fontFamily: CINZEL, fontWeight: 700, fontSize: 58, letterSpacing: 10, color: "#5A4A33", textShadow: "1px 1px 0 rgba(255,255,255,0.7), -1px -1px 0 rgba(60,40,20,0.35)", clipPath: `inset(0 ${100 - 100 * ip(frame, [bar + i * 25, bar + 45 + i * 25], [0, 1], (t) => t)}% 0 0)` }}>{l}</div>
          ))}
          <div style={{ fontFamily: CINZEL, fontSize: 24, letterSpacing: 6, color: "rgba(90,74,51,0.7)", marginTop: 6 }}>MAFFEO BARBERINI</div>
        </div>
      </div>
      {/* hojas y bayas amargas */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: ip(frame, [amar - 30, amar], [0, 1]) }}>
        <Rama x={560} y={760} ang={-6} largo={800} p={ip(frame, [amar - 40, amar + 30], [0, 1], (t) => t)} semilla="b" curva={0.06} escala={1} />
        {Array.from({ length: 7 }).map((_, i) => {
          const ap = ip(frame, [amar - 5 + i * 4, amar + 15 + i * 4], [0, 1], Easing.out(Easing.back(2)));
          return <circle key={i} cx={640 + i * 105} cy={775 + (i % 2) * 18} r={14 * ap} fill="#2B1A3A" stroke="#5C3B70" strokeWidth={3} />;
        })}
      </svg>
      <Destellos puntos={[[560, 400], [880, 380], [1200, 420], [1420, 470], [700, 560], [1300, 560]]} desde={bar + 20} semilla="pl" cada={20} tam={38} />
      <Bokeh n={12} fuerza={0.7} semilla="tbk" />
      <Etiqueta texto="GALLERIA BORGHESE" en={14} hasta={bar - 20} />
      <Vineta f={0.85} />
      <AbsoluteFill style={{ background: "#000", opacity: ip(frame, [d - 10, d], [0, 0.2]) }} />
    </AbsoluteFill>
  );
};

const EApolo: React.FC = () => {
  const frame = useCurrentFrame();
  const alcanza = ev("alcanza", "apolo");
  const siglos = ev("siglos", "apolo");
  const d = durL("apolo");
  const linea = ip(frame, [siglos - 10, siglos + 50], [0, 1]);
  const anio = Math.round(interpolate(linea, [0, 1], [1625, 1327]));
  const tx = interpolate(linea, [0, 1], [1500, 420]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sala />
      <Galeria dx={-70 - frame * 0.3} />
      <Rayos fuerza={0.8} />
      <div style={{ position: "absolute", inset: 0, scale: "1.07", transformOrigin: "50% 40%" }}>
        <Pedestal left={700} />
        <div style={{ position: "absolute", left: 702, top: 80, width: 516, height: 860 }}>
          <DafneFigura id="a" ramas={1} corteza={0.55} brillo={1} />
        </div>
      </div>
      {/* estela de Apolo: copias fantasma que se quedan atrás mientras corre */}
      {[3, 2, 1].map((k) => (
        <div key={k} style={{ position: "absolute", left: 250 + ip(frame - k * 5, [0, alcanza + 20], [-60, 0], salida) - k * 38 * ip(frame, [alcanza, alcanza + 40], [1, 0]), top: 120, width: 550, height: 860, opacity: 0.18 * (4 - k) * ip(frame, [alcanza + 10, alcanza + 50], [1, 0]), filter: `blur(${k * 2}px)` }}>
          <ApoloFigura p={ip(frame - k * 5, [0, alcanza + 20], [0, 1], (t) => t)} />
        </div>
      ))}
      <div style={{ position: "absolute", left: 250 + ip(frame, [0, alcanza + 20], [-60, 0], salida), top: 120, width: 550, height: 860 }}>
        <ApoloFigura p={ip(frame, [0, alcanza + 20], [0, 1], (t) => t)} />
      </div>
      {/* ráfagas de viento de la carrera */}
      {Array.from({ length: 9 }).map((_, i) => {
        const t = ((frame * 14 + i * 230) % 1600) - 200;
        return <div key={i} style={{ position: "absolute", left: t, top: 200 + random(`w${i}`) * 650, width: 220 + random(`wl${i}`) * 200, height: 2, borderRadius: 2, background: "linear-gradient(90deg, transparent, rgba(243,223,162,0.55), transparent)", opacity: ip(frame, [0, 20, alcanza + 20, alcanza + 60], [0, 1, 1, 0]) }} />;
      })}
      {/* el instante en que la alcanza: destello en la mano */}
      <Estrella x={760} y={420} t={(frame - alcanza) / 30} tam={130} color="#FFF3C4" />
      {/* línea del tiempo que retrocede */}
      {linea > 0 ? (
        <>
          <div style={{ position: "absolute", left: tx, width: 1500 - tx, top: 1000, height: 2, background: `linear-gradient(90deg, ${ORO_CLARO}, ${ORO})` }} />
          <div style={{ position: "absolute", left: tx - 8, top: 992, width: 18, height: 18, borderRadius: 9, background: ORO_CLARO, boxShadow: `0 0 20px ${ORO}` }} />
          <div style={{ position: "absolute", left: tx - 60, top: 930, width: 140, textAlign: "center", fontFamily: CINZEL, fontWeight: 700, fontSize: 44, color: ORO_CLARO, letterSpacing: 4 }}>{anio}</div>
          <div style={{ position: "absolute", left: 1460, top: 1018, fontFamily: CINZEL, fontSize: 26, color: "rgba(243,223,162,0.6)", letterSpacing: 4 }}>1625</div>
          {[1600, 1500, 1400].map((a) => {
            const x = interpolate(a, [1327, 1625], [420, 1500]);
            return tx < x ? (
              <div key={a}>
                <div style={{ position: "absolute", left: x, top: 990, width: 2, height: 22, background: ORO }} />
                <div style={{ position: "absolute", left: x - 40, top: 1022, width: 80, textAlign: "center", fontFamily: CINZEL, fontSize: 20, color: "rgba(243,223,162,0.5)" }}>{a}</div>
              </div>
            ) : null;
          })}
        </>
      ) : null}
      <Vineta f={0.85} />
      <AbsoluteFill style={{ background: "#000", opacity: ip(frame, [d - 10, d], [0, 0.3]) }} />
    </AbsoluteFill>
  );
};

const VERSOS = [
  "Nel dolce tempo de la prima etade,",
  "che nascer vide et anchor quasi in herba",
  "la fera voglia che per mio mal crebbe,",
  "perché cantando il duol si disacerba,",
  "canterò com'io vissi in libertade,",
  "mentre Amor nel mio albergo a sdegno s'ebbe.",
];
const Manuscrito: React.FC<{ p: number }> = ({ p }) => (
  <div style={{ width: 640, height: 820, background: "linear-gradient(#F7EBD0, #E6D1A6)", boxShadow: "0 30px 60px rgba(60,40,10,0.45)", padding: "70px 64px", position: "relative", rotate: "2deg" }}>
    <div style={{ position: "absolute", inset: 22, border: "3px solid rgba(122,30,30,0.5)" }} />
    <div style={{ display: "flex", gap: 20 }}>
      <div style={{ width: 130, height: 140, background: "#1E3A6E", border: `5px solid ${ORO}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: CINZEL, fontWeight: 700, fontSize: 110, color: ORO, flexShrink: 0 }}>N</div>
      <div style={{ fontFamily: CORM, fontStyle: "italic", fontSize: 30, color: "#3A2614", lineHeight: 1.45 }}>
        {VERSOS.slice(0, 3).map((v, i) => (
          <div key={i} style={{ opacity: ip(p, [i * 0.1, i * 0.1 + 0.2], [0, 1]) }}>{i === 0 ? v.slice(1) : v}</div>
        ))}
      </div>
    </div>
    <div style={{ fontFamily: CORM, fontStyle: "italic", fontSize: 30, color: "#3A2614", lineHeight: 1.45, marginTop: 8 }}>
      {VERSOS.slice(3).map((v, i) => (
        <div key={i} style={{ opacity: ip(p, [0.3 + i * 0.1, 0.5 + i * 0.1], [0, 1]) }}>{v}</div>
      ))}
    </div>
    <div style={{ marginTop: 40, display: "flex", justifyContent: "center", opacity: ip(p, [0.6, 0.9], [0, 1]) }}>
      <svg width={420} height={120} viewBox="0 0 420 120" style={{ overflow: "visible" }}>
        <Rama x={20} y={80} ang={-8} largo={380} p={ip(p, [0.5, 1], [0, 1])} semilla="m" curva={0.1} escala={0.7} />
      </svg>
    </div>
  </div>
);

const EAvinon: React.FC = () => {
  const frame = useCurrentFrame();
  const laura = ev("laura", "avinon");
  const canc = ev("cancionero", "avinon");
  const poemas = ev("poemas", "avinon");
  const d = durL("avinon");
  const nombreSale = ip(frame, [canc - 20, canc], [1, 0]);
  return (
    <AbsoluteFill>
      <Pergamino />
      <LuzDeVela x={900} y={560} fuerza={0.55} />
      {/* pétalos que caen: Laura */}
      {Array.from({ length: 16 }).map((_, i) => {
        const t = ((frame + i * 37) % 260) / 260;
        return <div key={i} style={{ position: "absolute", left: 200 + random(`pe${i}`) * 1600 + Math.sin(t * 7 + i) * 50, top: -30 + t * 1140, width: 22, height: 14, borderRadius: "70% 30% 70% 30%", rotate: `${t * 600 + i * 40}deg`, background: "linear-gradient(135deg, #D9707A, #9E2B3A)", opacity: 0.55 * ip(frame, [laura - 10, laura + 30], [0, 1]) }} />;
      })}
      <Vela x={900} y={600} escala={0.9} />
      <div style={{ position: "absolute", left: 170, top: 190, width: 620, height: 744, opacity: ip(frame, [0, 30], [0, 1]), translate: `${ip(frame, [0, 60], [-40, 0], salida)}px 0` }}>
        <Petrarca style={{ width: "100%", height: "100%" }} />
      </div>
      <div style={{ position: "absolute", left: 960, top: 380, width: 800, textAlign: "center", opacity: ip(frame, [laura - 6, laura + 24], [0, 1]) * nombreSale, filter: `blur(${ip(frame, [laura - 6, laura + 24], [10, 0])}px)` }}>
        <div style={{ fontFamily: CORM, fontStyle: "italic", fontWeight: 500, fontSize: 220, color: "#5B1414", textShadow: "0 0 40px rgba(255,240,210,0.9)" }}>Laura</div>
      </div>
      <div style={{ position: "absolute", left: 1080, top: 120, opacity: ip(frame, [canc - 10, canc + 20], [0, 1]), translate: `0 ${ip(frame, [canc - 10, canc + 30], [60, 0], salida)}px` }}>
        <Manuscrito p={ip(frame, [canc, canc + 120], [0, 1], (t) => t)} />
      </div>
      <div style={{ position: "absolute", left: 830, top: 760, fontFamily: CINZEL, fontWeight: 700, fontSize: 150, color: "#7A1E1E", letterSpacing: 6, opacity: ip(frame, [poemas - 30, poemas], [0, 1]), scale: String(ip(frame, [poemas - 30, poemas + 10], [0.8, 1], salida)), textShadow: "0 6px 20px rgba(255,240,210,0.9)" }}>366</div>
      <Destellos puntos={[[1150, 280], [1300, 330], [1500, 300]]} desde={canc} semilla="ms" color="#FFE7A0" tam={36} />
      <Estrella x={1240} y={410} t={(frame - laura) / 30} tam={120} color="#FFF1C9" />
      <Etiqueta texto="AVIÑÓN · 1327" en={14} hasta={d + 10} claro={false} />
      <Vineta f={0.35} />
    </AbsoluteFill>
  );
};

const EClave: React.FC = () => {
  const frame = useCurrentFrame();
  const laura = ev("laura", "clave");
  const lauro = ev("lauro", "clave");
  const brisa = ev("brisa", "clave");
  const oro = ev("oro", "clave");
  const simbolo = ev("simbolo", "clave");
  const cambio = ip(frame, [lauro - 4, lauro + 16], [0, 1]);
  const apaga = ip(frame, [simbolo - 30, simbolo], [1, 0.25]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sala tono="#16110A" foco={0.6} />
      <Rayos fuerza={0.6} n={5} />
      <Bokeh n={20} fuerza={0.9} semilla="cbk" />
      {/* onda de luz cuando Laura se vuelve laurel */}
      {[0, 10, 20].map((k) => {
        const t = (frame - lauro - k) / 50;
        return t > 0 && t < 1 ? <div key={k} style={{ position: "absolute", left: 960 - t * 900, top: 370 - t * 900, width: t * 1800, height: t * 1800, borderRadius: "50%", border: `3px solid rgba(156,194,122,${0.6 * (1 - t)})`, boxShadow: `0 0 30px rgba(156,194,122,${0.4 * (1 - t)})` }} /> : null;
      })}
      {/* la palabra que cambia: Laura → lauro */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", fontFamily: CORM, fontStyle: "italic", fontWeight: 500, fontSize: 230, color: ORO_CLARO, opacity: ip(frame, [laura - 6, laura + 20], [0, 1]) * apaga, letterSpacing: 4 }}>
        <span>{cambio < 0.5 ? "L" : "l"}aur</span>
        <span style={{ display: "inline-block", position: "relative", width: 110 }}>
          <span style={{ position: "absolute", left: 0, opacity: 1 - cambio, translate: `0 ${-cambio * 40}px` }}>a</span>
          <span style={{ position: "absolute", left: 0, opacity: cambio, translate: `0 ${(1 - cambio) * 40}px`, color: "#9CC27A" }}>o</span>
          &nbsp;
        </span>
      </div>
      {/* rama que nace bajo la palabra */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <Rama x={560} y={600} ang={-4} largo={820} p={ip(frame, [lauro, lauro + 90], [0, 1], (t) => t)} semilla="k" curva={0.08} escala={1.2} />
      </svg>
      {/* l'aura: la brisa */}
      <div style={{ position: "absolute", left: 300, top: 760, opacity: ip(frame, [brisa - 6, brisa + 20], [0, 1]) * apaga }}>
        <div style={{ fontFamily: CORM, fontStyle: "italic", fontSize: 110, color: "#CFE3F0" }}>l'aura</div>
        {[0, 1, 2].map((i) => {
          const x = ((frame * 6 + i * 140) % 520) - 60;
          return <div key={i} style={{ position: "absolute", left: x, top: 150 + i * 22, width: 160, height: 3, borderRadius: 2, background: "linear-gradient(90deg, transparent, rgba(207,227,240,0.8), transparent)" }} />;
        })}
      </div>
      {/* l'auro: el oro */}
      <div style={{ position: "absolute", right: 300, top: 760, opacity: ip(frame, [oro - 6, oro + 20], [0, 1]) * apaga }}>
        <div style={{ fontFamily: CORM, fontStyle: "italic", fontSize: 110, backgroundImage: `linear-gradient(100deg, #B8892E ${(frame * 2) % 200 - 60}%, #FFF3C4 ${(frame * 2) % 200 - 40}%, #B8892E ${(frame * 2) % 200 - 20}%)`, WebkitBackgroundClip: "text", color: "transparent" }}>l'auro</div>
      </div>
      <Destellos puntos={[[1460, 800], [1560, 780], [1660, 820], [1520, 850]]} desde={oro} semilla="au" color="#FFF3C4" cada={16} tam={40} />
      <Estrella x={1240} y={380} t={(frame - lauro) / 30} tam={140} color="#E8F5D0" />
      <Vineta f={0.8} />
    </AbsoluteFill>
  );
};

const EMetamorfosis: React.FC = () => {
  const frame = useCurrentFrame();
  const tr = ev("transforma", "metamorfosis");
  const dafne = ev("dafne", "metamorfosis");
  const poesia = ev("poesia", "metamorfosis");
  const crece = ip(frame, [tr - 4, tr + 90], [0, 1], (t) => t);
  const luzD = ip(frame, [dafne - 10, dafne + 20], [0.35, 1]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sala tono="#120E08" />
      <Rayos x={1450} fuerza={luzD * 0.9} n={5} />
      <Halo x={1453} y={420} r={520} fuerza={0.7 * ip(frame, [dafne - 10, dafne + 30], [0, 1])} />
      {/* hilo de luz que une al poeta con Dafne */}
      {frame > dafne - 10 ? (
        <>
          <div style={{ position: "absolute", left: 700, top: 452, width: 520 * ip(frame, [dafne - 10, dafne + 20], [0, 1]), height: 3, background: `linear-gradient(90deg, ${ORO_CLARO}, ${ORO})`, boxShadow: `0 0 20px ${ORO}`, opacity: ip(frame, [poesia, poesia + 30], [1, 0.3]) }} />
          {Array.from({ length: 6 }).map((_, i) => {
            const t = ((frame - dafne + i * 10) % 60) / 60;
            return <div key={i} style={{ position: "absolute", left: 700 + t * 520, top: 446, width: 14, height: 14, borderRadius: 7, background: ORO_CLARO, boxShadow: `0 0 14px ${ORO}`, opacity: Math.sin(Math.PI * t) }} />;
          })}
        </>
      ) : null}
      {/* Petrarca se vuelve laurel */}
      <div style={{ position: "absolute", left: 260, top: 300, width: 520, height: 624 }}>
        <svg viewBox="0 0 500 600" width="100%" height="100%" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <Rama x={250} y={170} ang={-95} largo={330} p={crece} semilla="p1" curva={-0.15} escala={1.1} />
          <Rama x={220} y={180} ang={-140} largo={260} p={ip(crece, [0.1, 1], [0, 1])} semilla="p2" curva={0.2} />
          <Rama x={300} y={180} ang={-50} largo={260} p={ip(crece, [0.15, 1], [0, 1])} semilla="p3" curva={-0.2} />
          <Rama x={160} y={300} ang={-170} largo={200} p={ip(crece, [0.3, 1], [0, 1])} semilla="p4" curva={0.2} />
        </svg>
        <Petrarca color={interpolate(crece, [0, 1], [0, 1]) > 0.5 ? "#3B2A1A" : "#2A1C12"} capucha="#7A1E1E" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", filter: `drop-shadow(0 0 30px rgba(255,236,200,${0.15 + 0.2 * crece}))` }} />
      </div>
      {/* Dafne al otro lado, como un espejo */}
      <Pedestal left={1200} ancho={480} opacity={luzD} />
      <div style={{ position: "absolute", left: 1210, top: 120, width: 486, height: 810, opacity: luzD }}>
        <DafneFigura id="m" ramas={1} corteza={0.55} brillo={luzD} />
      </div>
      {/* cita de la canción 23 */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 960, textAlign: "center", opacity: ip(frame, [tr + 20, tr + 50], [0, 1]) * ip(frame, [poesia + 20, poesia + 40], [1, 0]) }}>
        <span style={{ fontFamily: CORM, fontStyle: "italic", fontSize: 44, color: ORO_CLARO }}>«facendomi d'uom vivo un lauro verde»</span>
        <span style={{ fontFamily: CINZEL, fontSize: 22, color: "rgba(243,223,162,0.6)", letterSpacing: 4, marginLeft: 24 }}>CANZONIERE, 23</span>
      </div>
      <Destellos puntos={[[1370, 330], [1440, 480], [1530, 210], [1400, 700]]} desde={dafne} semilla="mt" />
      <Bokeh n={12} fuerza={0.6} semilla="mbk" />
      {/* hojas que se vuelven chispas doradas (poesía) */}
      {frame >= poesia - 10
        ? Array.from({ length: 30 }).map((_, i) => {
            const t = (frame - poesia + 10 - i * 2) / 70;
            if (t < 0 || t > 1) return null;
            return <div key={i} style={{ position: "absolute", left: 420 + random(`sx${i}`) * 300 + Math.sin(t * 6 + i) * 30, top: 400 - t * 380, width: 8, height: 8, borderRadius: 4, background: ORO_CLARO, boxShadow: `0 0 14px ${ORO}`, opacity: 1 - t }} />;
          })
        : null}
      <Vineta f={0.85} />
    </AbsoluteFill>
  );
};

const CAPITOLIO = [
  "M560 900 L1360 900",
  "M580 872 L1340 872",
  "M600 844 L1320 844",
  "M620 560 L1300 560 L1300 600 L620 600 Z",
  "M600 560 L960 400 L1320 560",
  "M660 600 L660 844 M720 600 L720 844",
  "M780 600 L780 844 M840 600 L840 844",
  "M1080 600 L1080 844 M1140 600 L1140 844",
  "M1200 600 L1200 844 M1260 600 L1260 844",
  "M900 844 L900 680 C900 640 1020 640 1020 680 L1020 844",
];
const Corona: React.FC<{ p?: number }> = ({ p = 1 }) => (
  <svg viewBox="-200 -200 400 400" width={400} height={400} style={{ overflow: "visible" }}>
    {Array.from({ length: 2 }).map((_, lado) =>
      Array.from({ length: 11 }).map((_, i) => {
        const a = (lado ? 1 : -1) * (100 - i * 15) * (Math.PI / 180) + Math.PI / 2;
        const x = Math.cos(a) * 150;
        const y = Math.sin(a) * 150;
        const ap = interpolate(p, [i / 13, i / 13 + 0.2], [0, 1], clamp);
        return (
          <g key={`${lado}${i}`} transform={`translate(${x} ${y}) rotate(${(a * 180) / Math.PI + (lado ? -60 : 60) + 90}) scale(${0.75 * ap})`}>
            <path d={HOJA} fill={["#557F3A", "#6C9448", "#41672F"][i % 3]} />
          </g>
        );
      }),
    )}
  </svg>
);

const ECorona: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cap = ev("capitolio", "corona");
  const cor = ev("corona", "corona");
  const glo = ev("gloria", "corona");
  const d = durL("corona");
  const baja = ip(frame, [cor - 10, cor + 40], [0, 1], Easing.out(Easing.back(1.2)));
  const rayos = ip(frame, [glo - 20, glo + 30], [0, 1]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #1D1830, #06050B 75%)" }} />
      {/* rayos de gloria */}
      <AbsoluteFill style={{ opacity: rayos * 0.6, background: `repeating-conic-gradient(from ${frame / 4}deg at 560px 420px, rgba(243,223,162,0.18) 0deg 6deg, transparent 6deg 18deg)`, maskImage: "radial-gradient(circle at 560px 420px, #000 0, transparent 70%)", WebkitMaskImage: "radial-gradient(circle at 560px 420px, #000 0, transparent 70%)" }} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: 0.55 }}>
        {CAPITOLIO.map((p, i) => {
          const e = evolvePath(ip(frame, [i * 8, i * 8 + 70], [0, 1]), p);
          return <path key={i} d={p} stroke={ORO} strokeWidth={3} fill="none" strokeDasharray={e.strokeDasharray} strokeDashoffset={e.strokeDashoffset} transform="translate(260 40)" />;
        })}
      </svg>
      <div style={{ position: "absolute", left: 300, top: 300, width: 540, height: 648, opacity: ip(frame, [cap - 30, cap], [0, 1]), translate: `${ip(frame, [cap - 30, cap + 20], [-40, 0], salida)}px 0` }}>
        <Petrarca color="#0E0B14" capucha="#6E1A1A" style={{ width: "100%", height: "100%", filter: "drop-shadow(0 0 30px rgba(243,223,162,0.35))" }} />
      </div>
      {/* corona de laurel que desciende sobre su cabeza */}
      <div style={{ position: "absolute", left: 300 + 270 - 200 + 10, top: interpolate(baja, [0, 1], [-420, 230]), scale: "0.75", rotate: "-8deg", opacity: ip(frame, [cor - 10, cor], [0, 1]), filter: `drop-shadow(0 0 ${10 + 20 * rayos}px rgba(243,223,162,0.6))` }}>
        <Corona p={ip(frame, [cor - 10, cor + 20], [0, 1])} />
      </div>
      <Halo x={575} y={420} r={420} fuerza={rayos} />
      <Destellos puntos={[[480, 360], [570, 330], [660, 350], [520, 420], [630, 410]]} desde={cor + 20} semilla="cr" cada={14} tam={36} />
      <LluviaDorada desde={glo - 30} n={50} semilla="cg" />
      <Publico sube={ip(frame, [cap - 10, cap + 30], [0, 1], salida)} aplaude={ip(frame, [cor + 10, cor + 30], [0, 1])} />
      <Etiqueta texto="ROMA · 1341" en={cap - 20} hasta={d + 10} />
      <Vineta f={0.7} />
      {fps ? null : null}
    </AbsoluteFill>
  );
};

const SONETO = ["A Dafne ya los brazos le crecían", "y en luengos ramos vueltos se mostraban;", "en verdes hojas vi que se tornaban", "los cabellos qu'el oro escurecían…"];
const EGarcilaso: React.FC = () => {
  const frame = useCurrentFrame();
  const esp = ev("espana", "garcilaso");
  const gar = ev("garcilaso", "garcilaso");
  const verso = ev("verso", "garcilaso");
  const llorar = ev("llorar", "garcilaso");
  const d = durL("garcilaso");
  const libro = ip(frame, [gar - 4, gar + 26], [0, 1]);
  const crece = ip(frame, [llorar - 30, d - 10], [0, 1], (t) => t);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 40% 45%, #3A0D12, #120305 75%)" }} />
      {/* el laurel viaja: una rama dorada cruza la pantalla de Italia a España */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: ip(frame, [gar, gar + 30], [1, 0.25]) }}>
        <Rama x={1820} y={240} ang={176} largo={1500} p={ip(frame, [0, esp + 10], [0, 1], (t) => t)} semilla="viaje" curva={0.12} escala={0.9} color={ORO} />
      </svg>
      <Ruta p={ip(frame, [0, esp + 15], [0, 1], (t) => t)} opacidad={ip(frame, [gar - 24, gar - 4], [1, 0])} />
      <Bokeh n={14} color="255,170,120" fuerza={0.7} semilla="gbk" />
      <div style={{ position: "absolute", left: 0, right: 0, top: 760, textAlign: "center", fontFamily: CINZEL, fontWeight: 700, fontSize: 150, letterSpacing: 30, color: ORO_CLARO, opacity: ip(frame, [esp - 10, esp + 15], [0, 1]) * ip(frame, [gar - 24, gar - 6], [1, 0]), textShadow: "0 0 40px rgba(217,180,90,0.4)" }}>ESPAÑA</div>
      {/* página impresa del soneto XIII */}
      <div style={{ position: "absolute", left: 220, top: 110, width: 820, height: 860, opacity: libro, translate: `0 ${(1 - libro) * 50}px`, rotate: "-1.5deg", background: "linear-gradient(#F4E8CC, #E2CDA0)", boxShadow: "0 40px 80px rgba(0,0,0,0.6)", padding: "80px 80px" }}>
        <div style={{ position: "absolute", inset: 24, border: "2px solid rgba(60,30,20,0.4)" }} />
        <div style={{ textAlign: "center", fontFamily: CINZEL, fontWeight: 700, fontSize: 40, letterSpacing: 8, color: "#7A1E1E" }}>SONETO XIII</div>
        <div style={{ textAlign: "center", fontFamily: CINZEL, fontSize: 24, letterSpacing: 5, color: "#4A3215", marginTop: 8 }}>GARCILASO DE LA VEGA · SIGLO XVI</div>
        <div style={{ width: 160, height: 2, background: "#7A1E1E", margin: "40px auto 60px" }} />
        <div style={{ fontFamily: CORM, fontWeight: 500, fontSize: 47, lineHeight: 1.7, color: "#2E1D0E", whiteSpace: "nowrap" }}>
          {SONETO.map((v, i) => (
            <div key={i} style={{ opacity: ip(frame, [verso - 6 + i * 14, verso + 14 + i * 14], [0, 1]), translate: `${ip(frame, [verso - 6 + i * 14, verso + 24 + i * 14], [-20, 0], salida)}px 0` }}>
              {i === 0 ? <span style={{ fontFamily: CINZEL, fontWeight: 700, fontSize: 84, color: "#7A1E1E", marginRight: 4 }}>A</span> : null}
              {i === 0 ? v.slice(1) : v}
            </div>
          ))}
        </div>
      </div>
      {/* Apolo llora y riega el laurel */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <ellipse cx={1450} cy={930} rx={220} ry={26} fill="rgba(60,30,15,0.8)" opacity={ip(frame, [llorar - 40, llorar - 10], [0, 1])} />
        <Rama x={1450} y={925} ang={-90} largo={560} p={crece} semilla="g1" curva={0.12} escala={1.1} />
        <Rama x={1450} y={780} ang={-135} largo={240} p={ip(crece, [0.3, 1], [0, 1])} semilla="g2" curva={0.2} />
        <Rama x={1450} y={700} ang={-45} largo={240} p={ip(crece, [0.4, 1], [0, 1])} semilla="g3" curva={-0.2} />
      </svg>
      {frame > llorar - 40
        ? Array.from({ length: 12 }).map((_, i) => {
            const f = (((frame - llorar + 40 + i * 11) % 60) + 60) % 60;
            const vuelta = frame - llorar + 40 + i * 11 >= 60;
            return vuelta ? <Ondas key={`o${i}`} x={1380 + random(`lg${i}`) * 140} y={928} t={f} /> : null;
          })
        : null}
      {frame > llorar - 40
        ? Array.from({ length: 12 }).map((_, i) => {
            const t = ((frame - llorar + 40 + i * 11) % 60) / 60;
            return <div key={i} style={{ position: "absolute", left: 1380 + random(`lg${i}`) * 140, top: 90 + t * 780, width: 10, height: 18, borderRadius: "50% 50% 50% 50% / 65% 65% 35% 35%", background: "linear-gradient(#E6F2FF, #8FB6D9)", opacity: 0.75 * (1 - t * 0.5) * ip(frame, [llorar - 40, llorar - 20], [0, 1]) }} />;
          })
        : null}
      <LuzDeVela x={1450} y={300} fuerza={0.35} />
      <Vineta f={0.75} />
    </AbsoluteFill>
  );
};

const ECierre: React.FC = () => {
  const frame = useCurrentFrame();
  const sim = ev("simbolo", "cierre");
  const eterno = ev("eterno", "cierre");
  const d = durL("cierre");
  const aleja = interpolate(frame, [0, d], [1.18, 0.98], { ...clamp, easing: Easing.out(Easing.quad) });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sala />
      <div style={{ position: "absolute", inset: 0, scale: String(aleja * 1.02), transformOrigin: "50% 40%", opacity: ip(frame, [d - 40, d - 10], [1, 0]) }}>
        <Galeria dx={-frame * 0.2} />
      </div>
      <Rayos fuerza={ip(frame, [d - 40, d - 10], [1, 0.3])} />
      <div style={{ position: "absolute", inset: 0, scale: String(aleja), transformOrigin: "50% 40%", opacity: ip(frame, [d - 40, d - 10], [1, 0]) }}>
        <Pedestal left={700} />
        <div style={{ position: "absolute", left: 702, top: 80, width: 516, height: 860 }}>
          <DafneFigura id="c" ramas={1} corteza={ip(frame, [0, sim], [0.55, 0.7])} brillo={1 + 0.15 * ip(frame, [sim, sim + 30], [0, 1])} />
        </div>
      </div>
      {/* hojas que caen */}
      {Array.from({ length: 14 }).map((_, i) => {
        const t = ((frame + i * 23) % 240) / 240;
        const x = 520 + random(`hx${i}`) * 880 + Math.sin(t * 8 + i) * 40;
        return (
          <svg key={i} width={70} height={30} style={{ position: "absolute", left: x, top: -40 + t * 1160, rotate: `${t * 400 + i * 30}deg`, opacity: 0.7 * ip(frame, [0, 30], [0, 1]) * ip(frame, [d - 40, d - 10], [1, 0]) }} viewBox="0 -15 70 30">
            <path d={HOJA} fill="#6C9448" />
          </svg>
        );
      })}
      <div style={{ position: "absolute", left: 120, width: 520, top: 430, textAlign: "left", lineHeight: 1.25, fontFamily: CORM, fontStyle: "italic", fontSize: 58, color: ORO_CLARO, opacity: ip(frame, [eterno - 40, eterno], [0, 1]) * ip(frame, [d - 52, d - 34], [1, 0]), letterSpacing: 1 }}>
        Lo que no se puede alcanzar… se vuelve eterno.
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: ip(frame, [d - 40, d - 10], [1, 0]) }}>
        <Destellos puntos={BRILLOS_DAFNE} desde={0} semilla="ci" />
      </div>
      <Bokeh n={16} fuerza={0.8} semilla="cibk" />
      {/* cartela final */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 500, textAlign: "center", opacity: ip(frame, [d - 30, d - 16], [0, 1]) }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
          <Ornamento p={ip(frame, [d - 30, d - 8], [0, 1])} />
        </div>
        <div style={{ fontFamily: CINZEL, fontSize: 30, letterSpacing: 8, color: ORO }}>APOLO Y DAFNE · G. L. BERNINI · 1622–1625</div>
        <div style={{ fontFamily: CORM, fontStyle: "italic", fontSize: 32, color: "rgba(243,223,162,0.75)", marginTop: 14 }}>Francesco Petrarca, Cancionero · Garcilaso de la Vega, Soneto XIII</div>
      </div>
      <Vineta f={0.85} />
    </AbsoluteFill>
  );
};

const ESCENAS: Record<string, React.FC> = { roma: ERoma, taller: ETaller, apolo: EApolo, avinon: EAvinon, clave: EClave, metamorfosis: EMetamorfosis, corona: ECorona, garcilaso: EGarcilaso, cierre: ECierre };

/** Fundido encadenado: cada escena entra y sale en 2·CRUCE fotogramas solapados. */
const Fundido: React.FC<{ dur: number; primera: boolean; ultima: boolean; children: React.ReactNode }> = ({ dur, primera, ultima, children }) => {
  const frame = useCurrentFrame();
  const entra = primera ? 1 : ip(frame, [0, 2 * CRUCE], [0, 1], (t) => t);
  const sale = ultima ? 1 : ip(frame, [dur, dur + 2 * CRUCE], [1, 0], (t) => t);
  return <AbsoluteFill style={{ opacity: Math.min(entra, sale) }}>{children}</AbsoluteFill>;
};

const Camara: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const x = Math.sin(frame / 47) * 5 + Math.sin(frame / 23) * 2;
  const y = Math.cos(frame / 53) * 4 + Math.sin(frame / 31) * 2;
  return <AbsoluteFill style={{ translate: `${x}px ${y}px`, scale: "1.012", rotate: `${Math.sin(frame / 90) * 0.15}deg` }}>{children}</AbsoluteFill>;
};

const Postpro: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {T.escenas.slice(1).map((e, i) => (
        <FugaDeLuz key={e.id} t={frame - e.from} tono={i % 2 ? "255,170,120" : "255,206,130"} />
      ))}
      <Grano />
      <Proyector />
      {/* fundido de entrada desde negro con destello */}
      <AbsoluteFill style={{ background: "#000", opacity: ip(frame, [0, 24], [1, 0]), pointerEvents: "none" }} />
    </>
  );
};

export const Dafne: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Camara>
    {T.escenas.map((e, i) => {
      const Esc = ESCENAS[e.id];
      const primera = i === 0;
      const ultima = i === T.escenas.length - 1;
      const from = primera ? 0 : e.from - CRUCE;
      const dur = e.dur + (primera ? 0 : CRUCE) + (ultima ? 0 : CRUCE);
      return (
        <Sequence key={e.id} from={from} durationInFrames={dur} name={e.id}>
          <Fundido dur={dur - (ultima ? 0 : 2 * CRUCE)} primera={primera} ultima={ultima}>
            <Esc />
          </Fundido>
        </Sequence>
      );
    })}
    </Camara>
    <Postpro />
    <Audio src={staticFile("mezcla_dafne.wav")} />
  </AbsoluteFill>
);
