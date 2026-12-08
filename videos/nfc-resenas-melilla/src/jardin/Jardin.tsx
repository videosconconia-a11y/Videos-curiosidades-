import { Audio } from "@remotion/media";
import React, { useMemo } from "react";
import { AbsoluteFill, Easing, Img, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import timings from "../timings_jardin.json";

/*
 * «EL JARDÍN DE LAS RESEÑAS» · filosofía generativa: «Crecimiento recursivo».
 * Cada reseña es una planta que nace de una semilla y se ramifica de forma recursiva (tallo → rama → flor)
 * con azar sembrado: el mismo número de semilla da siempre la misma planta, así que cada fotograma es
 * reproducible. Cada flor tiene cinco pétalos; cuando se vuelven dorados, son las cinco estrellas.
 * Las semillas flotan en un campo de ruido suave (viento) y el jardín entero es un sistema que se llena solo.
 */

// ------------------------------------------------------------------ fuentes y paleta
const SERIF = "Fraunces NFC";
if (typeof document !== "undefined") {
  const h = delayRender("fuentes Fraunces");
  Promise.all(
    [
      new FontFace(SERIF, `url(${staticFile("fuentes/fraunces-600.ttf")})`, { weight: "600" }),
      new FontFace(SERIF, `url(${staticFile("fuentes/fraunces-800.ttf")})`, { weight: "800" }),
    ].map((c) => c.load().then((f) => document.fonts.add(f))),
  )
    .then(() => continueRender(h))
    .catch(() => continueRender(h));
}
const K = {
  tierra: "#3B2A22",
  tierraClara: "#5A4033",
  tallo: "#4E7A4F",
  hoja: "#6FA36B",
  hojaOscura: "#3F6B45",
  petalo: "#FFF6E6",
  oro: "#F5B92E",
  centro: "#C9822B",
  tinta: "#2B2420",
  azul: "#1E4FD0",
};
const TELEFONO = "+34 603 11 45 26";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const suave = Easing.inOut(Easing.sin);
const ip = (f: number, a: number[], b: number[], e: (t: number) => number = suave) => interpolate(f, a, b, { ...clamp, easing: e });
const esc = (id: string) => timings.escenas.find((e) => e.id === id)!;
const ev = (tipo: string) => timings.eventos.filter((e) => e.tipo === tipo).map((e) => e.f);
const muelle = (frame: number, inicio: number, fps: number, damping = 12, stiffness = 120) => {
  const t = (frame - inicio) / fps;
  if (t <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  const wd = w * Math.sqrt(Math.max(1e-6, 1 - z * z));
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};

// ------------------------------------------------------------------ azar sembrado y ruido
const rnd = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const ruido = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(i) * (1 - u) + hash(i + 1) * u;
};

// ------------------------------------------------------------------ planta recursiva
type Rama = { d: string; largo: number; t0: number; t1: number; grosor: number; hojas: { x: number; y: number; ang: number; t: number; s: number }[]; flor?: { x: number; y: number; r: number; t: number } };

const generarPlanta = (seed: number, altura: number): Rama[] => {
  const r = rnd(seed);
  const ramas: Rama[] = [];
  const crecer = (x: number, y: number, ang: number, largo: number, prof: number, t0: number, t1: number, grosor: number) => {
    const curva = (r() - 0.5) * 0.9;
    const pasos = 10;
    const pts: [number, number][] = [];
    let a = ang;
    let px = x;
    let py = y;
    for (let i = 0; i <= pasos; i++) {
      pts.push([px, py]);
      a += (curva / pasos) * (1 + (r() - 0.5) * 0.4);
      px += Math.cos(a) * (largo / pasos);
      py += Math.sin(a) * (largo / pasos);
    }
    const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
    const hojas: Rama["hojas"] = [];
    const nh = prof === 0 ? 4 : 2;
    for (let k = 0; k < nh; k++) {
      const u = 0.25 + (k / nh) * 0.6;
      const p = pts[Math.round(u * pasos)];
      hojas.push({ x: p[0], y: p[1], ang: (k % 2 ? 1 : -1) * (40 + r() * 25), t: t0 + (t1 - t0) * u, s: (prof === 0 ? 1 : 0.7) * (0.8 + r() * 0.4) });
    }
    const fin = pts[pasos];
    const rama: Rama = { d, largo, t0, t1, grosor, hojas, flor: { x: fin[0], y: fin[1], r: prof === 0 ? 46 : 30, t: t1 } };
    ramas.push(rama);
    if (prof < 1) {
      const n = r() < 0.5 ? 1 : 2;
      for (let k = 0; k < n; k++) {
        const u = 0.45 + r() * 0.25;
        const p = pts[Math.round(u * pasos)];
        const lado = k === 0 ? (r() < 0.5 ? -1 : 1) : -1;
        crecer(p[0], p[1], ang + lado * (0.5 + r() * 0.35), largo * (0.42 + r() * 0.15), prof + 1, t0 + (t1 - t0) * u, t1 * 0.95 + 0.05, grosor * 0.65);
      }
    }
  };
  crecer(0, 0, -Math.PI / 2 + (r() - 0.5) * 0.25, altura, 0, 0, 0.8, 9);
  return ramas;
};

/** Flor de cinco pétalos: cada pétalo dorado es una estrella. */
const Flor: React.FC<{ x: number; y: number; r: number; abre: number; dorados: number; giro: number }> = ({ x, y, r, abre, dorados, giro }) => {
  if (abre <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${abre})`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const oro = Math.max(0, Math.min(1, dorados - i));
        const col = oro > 0 ? K.oro : K.petalo;
        return <ellipse key={i} cx={0} cy={-r * 0.62} rx={r * 0.42} ry={r * 0.66} fill={col} opacity={0.96} transform={`rotate(${i * 72}) scale(${1 + 0.15 * Math.sin(oro * Math.PI)})`} />;
      })}
      <circle r={r * 0.3} fill={K.centro} />
    </g>
  );
};

const Planta: React.FC<{ seed: number; x: number; base: number; altura: number; g: number; dorados?: number; escala?: number }> = ({ seed, x, base, altura, g, dorados = 0, escala = 1 }) => {
  const ramas = useMemo(() => generarPlanta(seed, altura), [seed, altura]);
  const frame = useCurrentFrame();
  if (g <= 0) return null;
  return (
    <g transform={`translate(${x} ${base}) scale(${escala}) rotate(${(ruido(frame / 90 + seed) - 0.5) * 4})`}>
      {ramas.map((rm, i) => {
        const p = Math.max(0, Math.min(1, (g - rm.t0) / (rm.t1 - rm.t0)));
        if (p <= 0) return null;
        return (
          <g key={i}>
            <path d={rm.d} stroke={K.tallo} strokeWidth={rm.grosor} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 1`} />
            {rm.hojas.map((h, k) => {
              const hp = Math.max(0, Math.min(1, (g - h.t) / 0.12));
              if (hp <= 0) return null;
              return (
                <g key={k} transform={`translate(${h.x} ${h.y}) rotate(${h.ang - 90}) scale(${h.s * hp})`}>
                  <path d="M0 0 C 14 -10, 34 -10, 52 0 C 34 10, 14 10, 0 0 Z" fill={k % 2 ? K.hoja : K.hojaOscura} />
                </g>
              );
            })}
            {rm.flor ? <Flor x={rm.flor.x} y={rm.flor.y} r={rm.flor.r} abre={Math.max(0, Math.min(1, (g - rm.flor.t) / 0.2))} dorados={dorados} giro={seed * 37} /> : null}
          </g>
        );
      })}
    </g>
  );
};

/** Semilla de diente de león. */
const Semilla: React.FC<{ x: number; y: number; s?: number; o?: number; brillo?: number }> = ({ x, y, s = 1, o = 1, brillo = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    {brillo > 0 ? <circle r={34} fill={K.oro} opacity={0.25 * brillo} /> : null}
    {Array.from({ length: 9 }).map((_, i) => {
      const a = -Math.PI / 2 + ((i - 4) / 4) * 1.1;
      return <line key={i} x1={0} y1={0} x2={Math.cos(a) * 26} y2={Math.sin(a) * 26} stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />;
    })}
    <line x1={0} y1={0} x2={0} y2={16} stroke="#E9DCC6" strokeWidth={2.5} />
    <ellipse cx={0} cy={20} rx={3.5} ry={6} fill={K.tierraClara} />
  </g>
);

// ------------------------------------------------------------------ escena
const SUELO = 1390;
const CABEZA = (() => {
  const f = generarPlanta(7, 430)[0].flor!;
  return { x: f.x, y: f.y };
})();
const FLOR_HEROE = { x: 470 - CABEZA.x, seed: 7, altura: 430 };
const HEROE_Y = 1390 + 20 + CABEZA.y;
const CARTEL = { x: 690, alto: 250, lado: 330 };

export const Jardin: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sem = esc("semillas");
  const vie = esc("viento");
  const tar = esc("tarjeta");
  const toq = esc("toque");
  const flo = esc("florece");
  const cta = esc("cta");
  const semillas = ev("semilla");
  const [clava] = ev("clava");
  const [nfc] = ev("nfc");
  const [brote] = ev("brote");
  const petalos = ev("petalo");
  const [crece] = ev("crece");

  // cámara suave (foco x, y, zoom)
  const KF: [number, number, number, number][] = [
    [0, 470, HEROE_Y + 60, 2.0],
    [sem.from - 20, 470, HEROE_Y + 80, 1.85],
    [sem.from + 50, 540, 960, 1.0],
    [vie.from + 10, 540, 960, 1.0],
    [vie.from + 120, 470, 960, 1.04],
    [tar.from + 10, 520, 980, 1.0],
    [clava + 20, 620, 1080, 1.3],
    [toq.from + 30, 600, 1060, 1.4],
    [brote - 10, 560, 1100, 1.4],
    [flo.from - 5, 520, HEROE_Y + 120, 1.45],
    [flo.from + 70, 540, 980, 1.0],
    [cta.from + 40, 540, 960, 0.98],
    [timings.total, 540, 960, 0.96],
  ];
  const fs = KF.map((k) => k[0]);
  const o = { ...clamp, easing: suave };
  const cx = interpolate(frame, fs, KF.map((k) => k[1]), o);
  const cy = interpolate(frame, fs, KF.map((k) => k[2]), o);
  const cz = Math.exp(interpolate(frame, fs, KF.map((k) => Math.log(k[3])), o));

  // cielo: de mañana a hora dorada
  const dorada = ip(frame, [flo.from, cta.from + 60], [0, 1]);
  const mezcla = (a: string, b: string, t: number) => {
    const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
    return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
  };
  const cieloA = mezcla("#BFE0E6", "#F3B98A", dorada);
  const cieloB = mezcla("#F7EEDC", "#FBE3B5", dorada);

  // flor héroe: abierta en el gancho, se rebobina, y renace con el toque
  const rebobina = ip(frame, [sem.from - 30, sem.from + 25], [1, 0]);
  const renace = ip(frame, [brote, brote + 1.3 * fps], [0, 1], Easing.out(Easing.cubic));
  const gHeroe = frame < brote ? rebobina * ip(frame, [0, 26], [0.86, 1]) : renace;
  const doradosHeroe = frame < sem.from ? 5 * ip(frame, [6, 70], [0, 1], Easing.linear) : petalos.filter((p) => frame >= p).length + (frame >= petalos[0] ? 0 : 0);

  // semillas que llegan y se las lleva el viento
  const semPos = semillas.map((f0, i) => {
    const r = rnd(100 + i);
    const x0 = 1150 + r() * 80;
    const y0 = 300 + r() * 300;
    const xd = 180 + i * 150 + (r() - 0.5) * 40;
    const yd = 1010 + r() * 160;
    const t = ip(frame, [f0 - 40, f0 + 50], [0, 1]);
    let x = x0 + (xd - x0) * t + Math.sin(frame / 25 + i) * 10;
    let y = y0 + (yd - y0) * t + Math.sin(frame / 18 + i * 2) * 8;
    const vt = ip(frame, [vie.from + 20 + i * 6, vie.from + 140 + i * 6], [0, 1], Easing.in(Easing.quad));
    x -= vt * (1500 + i * 80);
    y += vt * (-380 + ruido(i * 3.3) * 300) + Math.sin(vt * 9 + i) * 60 * vt;
    return { x, y, o: (frame >= f0 - 40 ? 1 : 0) * (1 - ip(frame, [vie.from + 120 + i * 6, vie.from + 160 + i * 6], [0, 1])), rot: vt * 300 };
  });

  // cartel con la tarjeta
  const cae = frame < clava ? ip(frame, [clava - 22, clava], [0, 1], Easing.in(Easing.quad)) : 1;
  const rebote = frame >= clava ? Math.exp(-(frame - clava) / 9) * Math.sin((frame - clava) / 2.2) * 10 : 0;
  const cartelY = SUELO - CARTEL.alto - (1 - cae) * 1400 + rebote;
  const visCartel = frame >= clava - 22;

  // móvil que toca la tarjeta
  const mov = ip(frame, [toq.from - 5, nfc], [0, 1], Easing.out(Easing.cubic));
  const vuelve = ip(frame, [nfc + 30, nfc + 70], [0, 1]);
  const movX = CARTEL.x + 120 + (1 - mov) * 420 + vuelve * 500;
  const movY = cartelY - 60 - (1 - mov) * 500 - vuelve * 300;
  const ondas = interpolate(frame, [nfc, nfc + 1.4 * fps], [0, 1], clamp);
  // semilla dorada que cae desde el móvil al suelo
  const caeSem = ip(frame, [nfc + 10, brote], [0, 1], Easing.inOut(Easing.quad));

  // jardín que florece
  const jardin = useMemo(() => {
    const r = rnd(2024);
    return Array.from({ length: 26 }).map((_, i) => ({
      seed: 300 + i,
      x: 40 + ((i * 397) % 1000) + (r() - 0.5) * 40,
      base: SUELO + 10 + r() * 140,
      altura: 230 + r() * 280,
      d: r() * 2.4,
      dor: r() < 0.85 ? 5 : 4,
    }));
  }, []);

  // polen / luciérnagas
  const polen = useMemo(() => {
    const r = rnd(5);
    return Array.from({ length: 40 }).map(() => ({ x: r() * 1300 - 100, y: 300 + r() * 1100, s: 3 + r() * 5, v: 0.3 + r() * 0.7, f: r() * 10 }));
  }, []);
  const polenO = ip(frame, [crece - 20, crece + 60], [0.15, 0.9]);

  // CTA
  const ctaIn = (d: number) => muelle(frame, cta.from + d * fps, fps, 14, 140);

  const sub = timings.subs.find((s) => frame >= s.from && frame < s.from + s.dur && s.id !== "cta");

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${cieloA} 0%, ${cieloB} 62%)`, overflow: "hidden" }}>
      {/* sol */}
      <div style={{ position: "absolute", left: 640 - 140, top: 380 + dorada * 260, width: 280, height: 280, borderRadius: 140, background: mezcla("#FFF4D6", "#FFD08A", dorada), opacity: 0.85 }} />
      <div style={{ position: "absolute", inset: 0, transformOrigin: "0 0", transform: `translate(${width / 2 - cx * cz}px, ${height / 2 - cy * cz}px) scale(${cz})` }}>
        <svg width={1400} height={2400} viewBox="-160 -200 1400 2400" style={{ position: "absolute", left: -160, top: -200, overflow: "visible" }}>
          {/* silueta lejana de Melilla la Vieja (murallas y faro, formas planas) */}
          <path
            d={`M-200 ${SUELO - 60} L-200 ${SUELO - 150} L60 ${SUELO - 150} L60 ${SUELO - 190} L120 ${SUELO - 190} L120 ${SUELO - 150} L330 ${SUELO - 160} L330 ${SUELO - 215} L380 ${SUELO - 215} L380 ${SUELO - 165} L560 ${SUELO - 170} L560 ${SUELO - 300} L585 ${SUELO - 330} L610 ${SUELO - 300} L610 ${SUELO - 172} L820 ${SUELO - 175} L820 ${SUELO - 225} L880 ${SUELO - 225} L880 ${SUELO - 175} L1300 ${SUELO - 160} L1300 ${SUELO - 60} Z`}
            fill={mezcla("#A9C6C7", "#D99B76", dorada)}
            opacity={0.55}
          />
          {/* suelo */}
          <path d={`M-200 ${SUELO} C 200 ${SUELO - 30}, 700 ${SUELO + 30}, 1300 ${SUELO - 10} L1300 2300 L-200 2300 Z`} fill={K.tierra} />
          <path d={`M-200 ${SUELO} C 200 ${SUELO - 30}, 700 ${SUELO + 30}, 1300 ${SUELO - 10}`} stroke={K.tierraClara} strokeWidth={14} fill="none" />
          {Array.from({ length: 60 }).map((_, i) => {
            const x = -150 + i * 24 + hash(i) * 12;
            const h = 18 + hash(i + 9) * 26;
            const y = SUELO + 4 - 18 * Math.sin((x + 200) / 500);
            return <path key={i} d={`M${x} ${y} q 4 ${-h * 0.6} ${(hash(i + 3) - 0.5) * 14} ${-h}`} stroke={K.hojaOscura} strokeWidth={4} fill="none" strokeLinecap="round" />;
          })}

          {/* jardín que crece toque a toque */}
          {jardin.map((p, i) => {
            const g = ip(frame, [crece + p.d * fps * 0.9, crece + p.d * fps * 0.9 + 1.6 * fps], [0, 1], Easing.out(Easing.cubic));
            const dor = Math.min(p.dor, 5 * ip(frame, [crece + p.d * fps * 0.9 + 1.2 * fps, crece + p.d * fps * 0.9 + 2.2 * fps], [0, 1], Easing.linear));
            return <Planta key={i} seed={p.seed} x={p.x} base={p.base} altura={p.altura} g={g} dorados={dor} escala={0.9} />;
          })}

          {/* flor protagonista */}
          <Planta seed={FLOR_HEROE.seed} x={FLOR_HEROE.x} base={SUELO + 20} altura={FLOR_HEROE.altura} g={gHeroe} dorados={doradosHeroe} />

          {/* semillas */}
          {semPos.map((s, i) => (s.o > 0 ? <Semilla key={i} x={s.x} y={s.y} o={s.o} s={2.1} /> : null))}
          {frame >= nfc + 10 && frame < brote + 6 ? <Semilla x={interpolate(caeSem, [0, 1], [movX - 40, FLOR_HEROE.x])} y={interpolate(caeSem, [0, 1], [movY + 120, SUELO + 10])} s={2} brillo={1} /> : null}

          {/* viento */}
          {frame > vie.from && frame < vie.from + 200
            ? Array.from({ length: 7 }).map((_, i) => {
                const t = (frame - vie.from - i * 12) / 70;
                if (t < 0 || t > 1) return null;
                const y = 520 + i * 110 + hash(i) * 60;
                const x = 1200 - t * 1500;
                return <path key={i} d={`M${x} ${y} q 120 -30 240 0 t 240 0`} stroke="white" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.6 * Math.sin(t * Math.PI)} />;
              })
            : null}

          {/* polen */}
          {polen.map((p, i) => (
            <circle key={i} cx={p.x + Math.sin(frame / 60 + p.f) * 30} cy={p.y - ((frame * p.v) % 600) + Math.cos(frame / 50 + p.f) * 10} r={p.s} fill="#FFF3C4" opacity={polenO * (0.4 + 0.6 * Math.abs(Math.sin(frame / 30 + p.f)))} />
          ))}
        </svg>

        {/* cartel con la tarjeta real */}
        {visCartel ? (
          <div style={{ position: "absolute", left: CARTEL.x - CARTEL.lado / 2, top: cartelY - CARTEL.lado, width: CARTEL.lado }}>
            <div style={{ width: CARTEL.lado, height: CARTEL.lado, borderRadius: 26, overflow: "hidden", border: "10px solid #EADBC6", boxShadow: "0 18px 30px rgba(43,36,32,0.3)", background: "white" }}>
              <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div style={{ width: 26, height: CARTEL.alto + 40, background: "#9C7350", margin: "0 auto", borderRadius: "0 0 8px 8px" }} />
          </div>
        ) : null}
        {ondas > 0 && ondas < 1
          ? [0, 0.25, 0.5].map((d) => (
              <div
                key={d}
                style={{
                  position: "absolute",
                  left: CARTEL.x - 260,
                  top: cartelY - CARTEL.lado / 2 - 260,
                  width: 520,
                  height: 520,
                  borderRadius: 260,
                  border: `6px solid ${K.oro}`,
                  scale: String(interpolate(ondas, [d, 1], [0.4, 1.4], clamp)),
                  opacity: interpolate(ondas, [d, d + 0.1, 1], [0, 0.8, 0], clamp),
                }}
              />
            ))
          : null}
        {/* móvil genérico */}
        {frame >= toq.from - 5 && vuelve < 1 ? (
          <div style={{ position: "absolute", left: movX - 90, top: movY - 170, width: 180, height: 340, borderRadius: 34, background: K.tinta, padding: 8, rotate: `${-18 + 14 * mov}deg`, opacity: 1 - vuelve, boxShadow: "0 20px 40px rgba(43,36,32,0.35)" }}>
            <div style={{ width: "100%", height: "100%", borderRadius: 26, background: frame >= nfc ? "#FFF6E6" : "#30405F", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "DejaVu Sans", fontSize: 30, color: K.oro, letterSpacing: 2 }}>
              {frame >= nfc ? "★★★★★" : ""}
            </div>
          </div>
        ) : null}
      </div>

      {/* llamada a la acción en el cielo */}
      <div style={{ position: "absolute", top: 230, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 26, fontFamily: SERIF }}>
        <div style={{ fontWeight: 800, fontSize: 108, color: K.tinta, letterSpacing: -2, opacity: Math.min(1, ctaIn(0.3) * 2), translate: `0 ${(1 - ctaIn(0.3)) * 40}px` }}>NFC Melilla</div>
        <div style={{ fontWeight: 600, fontSize: 44, color: K.tinta, opacity: ctaIn(0.8) }}>Tarjetas NFC de reseñas para tu negocio</div>
        <div style={{ marginTop: 10, background: K.tinta, color: "#FFF6E6", fontWeight: 800, fontSize: 76, padding: "16px 46px 22px", borderRadius: 999, scale: String(ctaIn(1.4)), whiteSpace: "nowrap" }}>{TELEFONO}</div>
      </div>

      {/* subtítulos sobre la tierra */}
      {sub ? (
        (() => {
          const local = frame - sub.from;
          const palabras = sub.texto.split(" ");
          const grupos: string[][] = [];
          for (let i = 0; i < palabras.length; ) {
            grupos.push(palabras.slice(i, i + 4));
            i += 4;
          }
          let acc = 0;
          const tramos = grupos.map((g) => {
            const ini = (acc / sub.texto.length) * (sub.dur - 0.2 * fps);
            acc += g.join(" ").length + 1;
            return { g, ini };
          });
          const actual = [...tramos].reverse().find((t) => local >= t.ini) ?? tramos[0];
          const p = ip(local - actual.ini, [0, 0.25 * fps], [0, 1]);
          return (
            <div style={{ position: "absolute", top: 1600, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: p, translate: `0 ${(1 - p) * 14}px` }}>
              <div style={{ maxWidth: 900, textAlign: "center", fontFamily: SERIF, fontWeight: 600, fontSize: 60, lineHeight: 1.15, color: "#FFF6E6", background: "rgba(43,36,32,0.62)", padding: "14px 34px 20px", borderRadius: 34 }}>{actual.g.join(" ")}</div>
            </div>
          );
        })()
      ) : null}
      <Audio src={staticFile("mezcla_jardin.wav")} />
    </AbsoluteFill>
  );
};
