import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming, springTiming } from "@remotion/transitions";
import { clockWipe } from "@remotion/transitions/clock-wipe";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import timings from "../timings_quiz.json";
import { TITULAR } from "../mapa/comun";
import { DISPLAY, EMOJI, TEXTO } from "../pasos/comun";

/**
 * «¿VERDADERO O FALSO?» — formato concurso de TV.
 * Skills: countdown-video (cuenta atrás calculada desde el fotograma, dígitos que ruedan tipo cuentakilómetros),
 * lower-thirds (rótulos con escalonado barra → título → subtítulo, entrada rápida y salida más rápida),
 * remotion transitions (clockWipe entre preguntas: el propio reloj hace de transición).
 */

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const salida = Easing.bezier(0.22, 1, 0.36, 1);
const ip = (f: number, a: number[], b: number[], e: (t: number) => number = salida) => interpolate(f, a, b, { ...clamp, easing: e });
const esc = (id: string) => timings.escenas.find((e) => e.id === id)!;
const ev = (tipo: string, escena: string) => timings.eventos.filter((e) => e.tipo === tipo && e.escena === escena);
const evf = (tipo: string, escena: string) => ev(tipo, escena).map((e) => e.f - esc(escena).from);
const lin = (id: string, escena: string) => timings.lineas.find((l) => l.id === id)!;
const muelle = (frame: number, inicio: number, fps: number, damping = 12, stiffness = 200) => {
  const t = (frame - inicio) / fps;
  if (t <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};

const C = { fondo: "#120B2E", violeta: "#3B1C8C", magenta: "#FF3EA5", cian: "#2EE6FF", verde: "#2BD67B", rojo: "#FF4757", oro: "#FFD23F", blanco: "#FFFFFF", tinta: "#120B2E" };

// ------------------------------------------------------------------ plató
const Plato: React.FC<{ tono?: number }> = ({ tono = 0 }) => {
  const frame = useCurrentFrame();
  const focos = [
    { x: 15, c: "rgba(255,62,165,0.35)", v: 0.9 },
    { x: 85, c: "rgba(46,230,255,0.32)", v: 1.1 },
    { x: 50, c: "rgba(255,210,63,0.22)", v: 0.7 },
  ];
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 35%, #2A1468, ${C.fondo} 70%)`, filter: `hue-rotate(${tono}deg)`, overflow: "hidden" }}>
      {focos.map((f, i) => (
        <div key={i} style={{ position: "absolute", left: `${f.x}%`, top: -200, width: 0, height: 0 }}>
          <div style={{ position: "absolute", left: -260, top: 0, width: 520, height: 2300, background: `linear-gradient(${f.c}, transparent 80%)`, clipPath: "polygon(45% 0, 55% 0, 100% 100%, 0 100%)", rotate: `${Math.sin(frame / (40 * f.v) + i * 2) * 22}deg`, transformOrigin: "50% 0%", filter: "blur(8px)" }} />
        </div>
      ))}
      {/* suelo de escenario con luces LED */}
      <div style={{ position: "absolute", left: -200, right: -200, top: 1500, bottom: -300, background: "linear-gradient(#26125E, #0B0620)", transform: "perspective(800px) rotateX(55deg)", transformOrigin: "50% 0%", backgroundImage: "repeating-linear-gradient(90deg, rgba(46,230,255,0.25) 0 3px, transparent 3px 120px), repeating-linear-gradient(rgba(255,62,165,0.2) 0 3px, transparent 3px 120px)" }} />
      {/* bombillas del marco */}
      {Array.from({ length: 18 }).map((_, i) => {
        const lado = i < 9 ? 40 : 1040;
        const y = 260 + (i % 9) * 140;
        const on = Math.floor(frame / 8 + i) % 3 === 0;
        return <div key={i} style={{ position: "absolute", left: lado - 10, top: y, width: 20, height: 20, borderRadius: 10, background: on ? C.oro : "#5B4A1E", boxShadow: on ? `0 0 20px 6px ${C.oro}` : "none" }} />;
      })}
    </AbsoluteFill>
  );
};

/** Marcador de preguntas arriba. */
const Progreso: React.FC<{ actual: number; resueltas: number }> = ({ actual, resueltas }) => (
  <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 18 }}>
    {[1, 2, 3].map((n) => {
      const hecha = n <= resueltas;
      const activa = n === actual;
      return (
        <div key={n} style={{ width: activa ? 170 : 70, height: 70, borderRadius: 35, background: hecha ? C.verde : activa ? C.blanco : "rgba(255,255,255,0.15)", border: "3px solid rgba(255,255,255,0.6)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: TITULAR, fontWeight: 800, fontSize: 32, color: activa && !hecha ? C.tinta : C.blanco }}>
          {hecha ? "✓" : activa ? `${n} de 3` : n}
        </div>
      );
    })}
  </div>
);

// ------------------------------------------------------------------ cuenta atrás (skill countdown-video: número derivado del fotograma, rueda de dígitos)
const ALTO = 220;
const Rueda: React.FC<{ valor: number }> = ({ valor }) => (
  <div style={{ height: ALTO, width: 160, overflow: "hidden", position: "relative" }}>
    <div style={{ translate: `0 ${-valor * ALTO}px` }}>
      {[0, 1, 2, 3].map((n) => (
        <div key={n} style={{ height: ALTO, lineHeight: `${ALTO}px`, textAlign: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 190, color: C.blanco, fontVariantNumeric: "tabular-nums" }}>
          {n}
        </div>
      ))}
    </div>
  </div>
);

const Cuenta: React.FC<{ desde: number; hasta: number }> = ({ desde, hasta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = hasta - desde;
  const p = interpolate(frame, [desde, hasta], [0, 1], clamp);
  const restante = 3 * (1 - p); // 3 → 0
  const entero = Math.ceil(restante - 1e-6);
  // rueda: entre segundos, gira suave en el último 30 % del segundo
  const frac = restante - Math.floor(restante);
  const giro = interpolate(1 - frac, [0.85, 1], [0, 1], { ...clamp, easing: salida });
  const mostrado = Math.max(0, entero - (frac === 0 ? 0 : giro));
  const aparece = muelle(frame, desde - 6, fps, 11, 240);
  const latido = 1 + 0.06 * Math.max(0, Math.cos(((frame - desde) / (total / 3)) * Math.PI * 2));
  if (frame < desde - 6 || frame > hasta + 2) return null;
  const R = 190;
  const L = 2 * Math.PI * R;
  const color = restante > 2 ? C.cian : restante > 1 ? C.oro : C.rojo;
  return (
    <div style={{ position: "absolute", left: 540 - 230, top: 980, width: 460, height: 460, scale: String(aparece * latido) }}>
      <svg width={460} height={460} style={{ position: "absolute", inset: 0 }}>
        <circle cx={230} cy={230} r={R} fill="rgba(18,11,46,0.85)" stroke="rgba(255,255,255,0.15)" strokeWidth={26} />
        <circle cx={230} cy={230} r={R} fill="none" stroke={color} strokeWidth={26} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * p} transform="rotate(-90 230 230)" style={{ filter: `drop-shadow(0 0 14px ${color})` }} />
      </svg>
      <div style={{ position: "absolute", left: 150, top: 120 }}>
        <Rueda valor={mostrado} />
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ botones de respuesta
const Boton: React.FC<{ texto: string; color: string; estado: "neutro" | "bien" | "apagado"; p: number; x: number }> = ({ texto, color, estado, p, x }) => {
  const frame = useCurrentFrame();
  const s = estado === "bien" ? 1 + 0.12 * p : estado === "apagado" ? 1 - 0.08 * p : 1;
  return (
    <div style={{ position: "absolute", left: x, top: 1500, width: 440, height: 150, scale: String(s), opacity: estado === "apagado" ? 1 - 0.6 * p : 1 }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 40, background: color, boxShadow: `0 14px 0 rgba(0,0,0,0.35), 0 0 ${estado === "bien" ? 60 * p : 0}px ${color}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 18, fontFamily: TITULAR, fontWeight: 800, fontSize: 64, color: C.blanco, letterSpacing: -1 }}>
        {estado === "bien" ? <span style={{ fontFamily: EMOJI, fontSize: 56, scale: String(p) }}>✅</span> : null}
        {texto}
      </div>
      {estado === "bien" && p > 0 ? <div style={{ position: "absolute", inset: -14, borderRadius: 52, border: `6px solid ${C.oro}`, opacity: 0.5 + 0.5 * Math.sin(frame / 4) }} /> : null}
    </div>
  );
};

/** Rótulo inferior (skill lower-thirds): barra → título → subtítulo, escalonados. */
const Rotulo: React.FC<{ en: number; titulo: string; sub: string; color: string; hasta?: number }> = ({ en, titulo, sub, color, hasta = 1e9 }) => {
  const frame = useCurrentFrame();
  if (frame < en) return null;
  const barra = ip(frame, [en, en + 14], [0, 1]);
  const t = ip(frame, [en + 4, en + 18], [0, 1]);
  const s = ip(frame, [en + 9, en + 23], [0, 1]);
  const fuera = ip(frame, [hasta, hasta + 10], [0, 1], Easing.in(Easing.cubic));
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 1120, opacity: 1 - fuera, translate: `${-fuera * 60}px 0` }}>
      <div style={{ position: "relative", background: "rgba(255,255,255,0.96)", borderRadius: 30, padding: "26px 34px 30px 50px", clipPath: `inset(0 ${(1 - barra) * 100}% 0 0 round 30px)`, boxShadow: "0 20px 50px rgba(0,0,0,0.35)" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 18, background: color, borderRadius: "30px 0 0 30px" }} />
        <div style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 52, color: C.tinta, letterSpacing: -1, opacity: t, translate: `${(1 - t) * 30}px 0` }}>{titulo}</div>
        <div style={{ fontFamily: TEXTO, fontWeight: 500, fontSize: 34, color: "#4A4466", marginTop: 6, opacity: s, translate: `${(1 - s) * 30}px 0`, lineHeight: 1.25 }}>{sub}</div>
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ escenas
const EIntro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [aciertas] = evf("aciertas", "intro");
  const v = muelle(frame, 0, fps, 10, 220);
  const f = muelle(frame, 8, fps, 10, 220);
  const sub = muelle(frame, lin("intro", "intro").from + 70, fps, 13, 200);
  const pa = muelle(frame, aciertas - 4, fps, 10, 240);
  return (
    <AbsoluteFill>
      <Plato />
      <div style={{ position: "absolute", left: 0, right: 0, top: 360, display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
        <div style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 96, color: C.blanco, letterSpacing: -2 }}>¿</div>
        <div style={{ scale: String(0.4 + 0.6 * Math.max(0.01, v)), rotate: `${(1 - v) * -12 - 3}deg`, background: C.verde, borderRadius: 40, padding: "18px 50px 26px", fontFamily: TITULAR, fontWeight: 800, fontSize: 130, color: C.blanco, letterSpacing: -4, boxShadow: `0 16px 0 #168A4C, 0 0 80px ${C.verde}` }}>VERDADERO</div>
        <div style={{ fontFamily: TITULAR, fontWeight: 600, fontSize: 70, color: C.blanco }}>o</div>
        <div style={{ scale: String(0.4 + 0.6 * Math.max(0.01, f)), rotate: `${(1 - f) * 12 + 3}deg`, background: C.rojo, borderRadius: 40, padding: "18px 80px 26px", fontFamily: TITULAR, fontWeight: 800, fontSize: 130, color: C.blanco, letterSpacing: -4, boxShadow: `0 16px 0 #A3222E, 0 0 80px ${C.rojo}` }}>FALSO?</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1150, textAlign: "center", opacity: Math.min(1, sub * 2), translate: `0 ${(1 - sub) * 30}px` }}>
        <span style={{ fontFamily: TITULAR, fontWeight: 700, fontSize: 52, color: C.cian }}>3 preguntas sobre tarjetas NFC</span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1260, display: "flex", justifyContent: "center", scale: String(pa), opacity: Math.min(1, pa * 3) }}>
        <div style={{ background: C.oro, color: C.tinta, borderRadius: 999, padding: "16px 40px 20px", fontFamily: TITULAR, fontWeight: 800, fontSize: 56, rotate: "-3deg" }}>
          ¿Cuántas aciertas? <span style={{ fontFamily: EMOJI }}>🤔</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

type Datos = { n: number; escena: string; pregunta: string; correcta: "verdadero" | "falso"; titulo: string; sub: string; icono: "pilas" | "moviles" | "respuesta" };
const PREGUNTAS: Datos[] = [
  { n: 1, escena: "q1", pregunta: "La tarjeta NFC lleva pilas", correcta: "falso", titulo: "No lleva pilas 🔋❌", sub: "Se alimenta con la energía del móvil al acercarlo.", icono: "pilas" },
  { n: 2, escena: "q2", pregunta: "Tu cliente tiene que descargarse una app", correcta: "falso", titulo: "No hace falta app 📲", sub: "iPhone de 2018 en adelante y la mayoría de Android con NFC activado.", icono: "moviles" },
  { n: 3, escena: "q3", pregunta: "Puedes contestar las reseñas de Google", correcta: "verdadero", titulo: "¡Claro que sí! 💬", sub: "Desde tu Perfil de Empresa, y tus clientes ven la respuesta.", icono: "respuesta" },
];

const Ilustracion: React.FC<{ tipo: Datos["icono"]; en: number }> = ({ tipo, en }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = muelle(frame, en, fps, 12, 200);
  if (frame < en) return null;
  const base: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: 610, height: 480, display: "flex", alignItems: "center", justifyContent: "center", scale: String(p), opacity: Math.min(1, p * 2) };
  if (tipo === "pilas") {
    const ondas = ((frame - en) % 40) / 40;
    return (
      <div style={base}>
        <div style={{ position: "relative", width: 360, height: 360, borderRadius: 36, overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,0.4)", rotate: "-4deg" }}>
          <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
        {[0, 0.5].map((d) => {
          const q = (ondas + d) % 1;
          return <div key={d} style={{ position: "absolute", width: 420, height: 420, borderRadius: 210, border: `8px solid ${C.cian}`, scale: String(0.8 + q * 0.7), opacity: 1 - q }} />;
        })}
        <div style={{ position: "absolute", right: 150, top: 10, fontFamily: EMOJI, fontSize: 120, rotate: "12deg" }}>⚡</div>
      </div>
    );
  }
  if (tipo === "moviles")
    return (
      <div style={{ ...base, gap: 40 }}>
        {["🍏", "🤖"].map((e, i) => (
          <div key={e} style={{ width: 230, height: 420, borderRadius: 44, background: "#1B1440", border: "8px solid #E9E6F5", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, rotate: `${i ? 6 : -6}deg`, translate: `0 ${Math.sin(frame / 12 + i) * 10}px` }}>
            <div style={{ fontFamily: EMOJI, fontSize: 90 }}>{e}</div>
            <div style={{ background: C.verde, borderRadius: 999, padding: "8px 20px 10px", fontFamily: TITULAR, fontWeight: 800, fontSize: 30, color: C.blanco }}>sin app</div>
          </div>
        ))}
      </div>
    );
  return (
    <div style={base}>
      <div style={{ width: 760, background: C.blanco, borderRadius: 36, padding: "30px 34px", boxShadow: "0 20px 50px rgba(0,0,0,0.4)", fontFamily: TEXTO }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 64, height: 64, borderRadius: 32, background: "#FFB38A", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: TITULAR, fontWeight: 800, fontSize: 32, color: C.blanco }}>M</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 30, color: C.tinta }}>Una clienta</div>
            <div style={{ fontFamily: "DejaVu Sans", fontSize: 28, color: "#F5B400", letterSpacing: 3 }}>★★★★★</div>
          </div>
        </div>
        <div style={{ fontSize: 30, color: "#3B3656", marginTop: 12 }}>¡Atención de diez y muy buen ambiente!</div>
        <div style={{ marginTop: 18, marginLeft: 40, background: "#EEF2FF", borderRadius: 24, padding: "16px 22px", opacity: ip(frame, [en + 20, en + 34], [0, 1]), translate: `0 ${(1 - ip(frame, [en + 20, en + 34], [0, 1])) * 20}px` }}>
          <div style={{ fontWeight: 700, fontSize: 24, color: "#3D5AFE" }}>Respuesta del propietario</div>
          <div style={{ fontSize: 28, color: "#3B3656" }}>¡Mil gracias! Te esperamos pronto 😊</div>
        </div>
      </div>
    </div>
  );
};

const Confeti: React.FC<{ en: number }> = ({ en }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = (frame - en) / fps;
  if (t < 0 || t > 2) return null;
  return (
    <>
      {Array.from({ length: 40 }).map((_, i) => {
        const a = (i / 40) * Math.PI * 2 + (i % 3) * 0.3;
        const v = 700 + (i % 5) * 160;
        const x = 540 + Math.cos(a) * v * t;
        const y = 1560 + Math.sin(a) * v * t * 0.8 + 900 * t * t;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: 18, height: 30, borderRadius: 4, background: [C.oro, C.magenta, C.cian, C.verde][i % 4], rotate: `${t * 600 + i * 40}deg`, opacity: 1 - t / 2 }} />;
      })}
    </>
  );
};

const EPregunta: React.FC<{ d: Datos }> = ({ d }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [cuenta] = evf("cuenta", d.escena);
  const [revela] = evf("revela", d.escena);
  const r = lin(`r${d.n}`, d.escena);
  const fin = r.to - esc(d.escena).from;
  const pc = muelle(frame, 2, fps, 12, 180);
  const pr = ip(frame, [revela, revela + 14], [0, 1]);
  const destello = interpolate(frame, [revela, revela + 4, revela + 20], [0, 0.6, 0], clamp);
  const sh = frame >= revela && frame < revela + 15 ? Math.sin((frame - revela) * 2.5) * (15 - (frame - revela)) * 1.4 : 0;
  const detalle = (["energia", "moviles", "respuesta"].map((t) => evf(t, d.escena)[0]).find((x) => x !== undefined) ?? revela + 30) - 10;
  return (
    <AbsoluteFill style={{ translate: `${sh}px 0` }}>
      <Plato tono={d.n * 25} />
      <Progreso actual={d.n} resueltas={frame >= revela ? d.n : d.n - 1} />
      {/* tarjeta de la pregunta */}
      <div style={{ position: "absolute", left: 70, right: 70, top: 270, scale: String(0.6 + 0.4 * pc), opacity: Math.min(1, pc * 2), rotate: `${(1 - pc) * -6}deg` }}>
        <div style={{ background: "linear-gradient(135deg, #FFFFFF, #E9E4FF)", borderRadius: 44, padding: "36px 44px 42px", boxShadow: `0 18px 0 ${C.violeta}, 0 30px 80px rgba(0,0,0,0.45)`, border: `6px solid ${C.magenta}` }}>
          <div style={{ fontFamily: TITULAR, fontWeight: 700, fontSize: 34, color: C.magenta, letterSpacing: 2 }}>PREGUNTA {d.n}</div>
          <div style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 66, color: C.tinta, letterSpacing: -2, lineHeight: 1.05, marginTop: 8 }}>{d.pregunta}</div>
        </div>
      </div>
      <Cuenta desde={cuenta} hasta={revela} />
      {frame < cuenta - 6 && frame < revela ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1130, textAlign: "center", fontFamily: TITULAR, fontWeight: 700, fontSize: 46, color: "rgba(255,255,255,0.8)", opacity: ip(frame, [20, 40], [0, 1]) }}>
          piénsalo… <span style={{ fontFamily: EMOJI }}>🤔</span>
        </div>
      ) : null}
      {frame >= revela ? <Ilustracion tipo={d.icono} en={detalle} /> : null}
      <Rotulo en={detalle + 12} titulo={d.titulo} sub={d.sub} color={d.correcta === "verdadero" ? C.verde : C.rojo} hasta={fin + 10} />
      <Boton texto="VERDADERO" color={C.verde} x={70} estado={frame < revela ? "neutro" : d.correcta === "verdadero" ? "bien" : "apagado"} p={pr} />
      <Boton texto="FALSO" color={C.rojo} x={570} estado={frame < revela ? "neutro" : d.correcta === "falso" ? "bien" : "apagado"} p={pr} />
      <Confeti en={revela} />
      <AbsoluteFill style={{ background: C.blanco, opacity: destello, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

const ECierre: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [marcador] = evf("marcador", "cierre");
  const [marca] = evf("marca", "cierre");
  const [telefono] = evf("telefono", "cierre");
  const pm = muelle(frame, marca - 6, fps, 12, 180);
  const pt = muelle(frame, telefono - 4, fps, 11, 220);
  return (
    <AbsoluteFill>
      <Plato tono={-30} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 230, textAlign: "center", fontFamily: TITULAR, fontWeight: 800, fontSize: 74, color: C.blanco, letterSpacing: -2, ...{ opacity: ip(frame, [0, 12], [0, 1]) } }}>
        ¿Cuántas has acertado?
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 350, display: "flex", justifyContent: "center", gap: 22 }}>
        {["0/3", "1/3", "2/3", "3/3"].map((t, i) => {
          const p = muelle(frame, marcador + 12 + i * 11, fps, 10, 260);
          return (
            <div key={t} style={{ scale: String(p), background: i === 3 ? C.oro : "rgba(255,255,255,0.14)", border: "3px solid rgba(255,255,255,0.5)", borderRadius: 26, padding: "14px 26px 18px", fontFamily: TITULAR, fontWeight: 800, fontSize: 50, color: i === 3 ? C.tinta : C.blanco }}>
              {t}
              {i === 3 ? <span style={{ fontFamily: EMOJI }}> 🏆</span> : null}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 500, textAlign: "center", fontFamily: TITULAR, fontWeight: 600, fontSize: 40, color: C.cian, opacity: ip(frame, [marcador + 60, marcador + 75], [0, 1]) }}>
        Cuéntamelo en comentarios <span style={{ fontFamily: EMOJI }}>👇</span>
      </div>
      {frame >= marca - 6 ? (
        <div style={{ position: "absolute", left: 90, right: 90, top: 640, scale: String(0.7 + 0.3 * pm), opacity: Math.min(1, pm * 2) }}>
          <div style={{ background: C.blanco, borderRadius: 44, padding: "34px 40px 40px", display: "flex", gap: 30, alignItems: "center", boxShadow: `0 18px 0 ${C.violeta}` }}>
            <div style={{ width: 260, height: 260, borderRadius: 30, overflow: "hidden", flexShrink: 0, rotate: "-4deg" }}>
              <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div>
              <div style={{ fontFamily: TEXTO, fontWeight: 500, fontSize: 30, color: "#4A4466" }}>Pide tu tarjeta en</div>
              <div style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 84, color: C.tinta, letterSpacing: -3, lineHeight: 0.95 }}>NFC</div>
              <div style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 84, color: C.magenta, letterSpacing: -3, lineHeight: 0.95 }}>Melilla</div>
            </div>
          </div>
        </div>
      ) : null}
      {frame >= telefono - 4 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1060, display: "flex", justifyContent: "center", scale: String(pt), opacity: Math.min(1, pt * 3) }}>
          <div style={{ background: C.oro, borderRadius: 999, padding: "18px 46px 24px", fontFamily: TITULAR, fontWeight: 800, fontSize: 76, color: C.tinta, letterSpacing: -1, boxShadow: "0 14px 0 #B8920F", whiteSpace: "nowrap" }}>
            <span style={{ fontFamily: EMOJI, fontSize: 60 }}>📞 </span>+34 603 11 45 26
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** Escena final: like y seguir. */
const ELike: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [like] = evf("like", "like");
  const [sigue] = evf("sigue", "like");
  const pl = muelle(frame, like, fps, 8, 300);
  const ps = muelle(frame, sigue, fps, 10, 260);
  const entra = muelle(frame, 0, fps, 12, 180);
  const corazones = frame >= like;
  return (
    <AbsoluteFill>
      <Plato tono={60} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", fontFamily: TITULAR, fontWeight: 800, fontSize: 80, color: C.blanco, letterSpacing: -2, lineHeight: 1.05, opacity: Math.min(1, entra * 2), translate: `0 ${(1 - entra) * 40}px` }}>
        ¿Te gustan
        <br />
        nuestros vídeos?
      </div>
      {/* perfil */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, scale: String(entra) }}>
        <div style={{ width: 230, height: 230, borderRadius: 115, overflow: "hidden", border: `8px solid ${C.blanco}`, boxShadow: `0 0 60px ${C.magenta}` }}>
          <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
        <div style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 56, color: C.blanco }}>nfc Melilla</div>
      </div>
      {/* botones like y seguir */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 960, display: "flex", justifyContent: "center", gap: 40 }}>
        <div style={{ width: 300, height: 140, borderRadius: 70, background: frame >= like ? C.magenta : "rgba(255,255,255,0.15)", border: `4px solid ${C.blanco}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, scale: String(1 + 0.25 * Math.sin(Math.min(1, pl) * Math.PI)), fontFamily: TITULAR, fontWeight: 800, fontSize: 52, color: C.blanco }}>
          <span style={{ fontFamily: EMOJI, fontSize: 60 }}>{frame >= like ? "❤️" : "🤍"}</span> Like
        </div>
        <div style={{ width: 360, height: 140, borderRadius: 70, background: frame >= sigue ? C.blanco : C.cian, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, scale: String(1 + 0.25 * Math.sin(Math.min(1, ps) * Math.PI)), fontFamily: TITULAR, fontWeight: 800, fontSize: 52, color: C.tinta }}>
          {frame >= sigue ? "Siguiendo ✓" : "+ Seguir"}
        </div>
      </div>
      {corazones
        ? Array.from({ length: 12 }).map((_, i) => {
            const t = (frame - like - i * 4) / (1.4 * fps);
            if (t < 0 || t > 1) return null;
            return (
              <div key={i} style={{ position: "absolute", left: 330 + Math.sin(i * 1.7) * 140 + Math.sin(t * 8 + i) * 30, top: 960 - t * 600, fontFamily: EMOJI, fontSize: 60 + (i % 3) * 16, opacity: 1 - t, scale: String(0.5 + t) }}>
                {["❤️", "💖", "💜"][i % 3]}
              </div>
            );
          })
        : null}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1190, textAlign: "center", fontFamily: TITULAR, fontWeight: 700, fontSize: 46, color: C.cian, opacity: ip(frame, [sigue + 10, sigue + 25], [0, 1]) }}>
        ¡Nos vemos en el próximo! <span style={{ fontFamily: EMOJI }}>👋</span>
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ subtítulos (respuestas y cierre; la pregunta ya está en pantalla)
type Pal = { w: string; from: number; to: number; linea: string };
const CON_SUBS = new Set(["intro", "r1", "r2", "r3", "c1", "c2", "l1"]);
const NUMEROS: Record<string, string> = { "dos mil dieciocho": "2018" };
const paginas = (() => {
  const lista: Pal[] = [];
  const todas = timings.palabras as Pal[];
  for (let i = 0; i < todas.length; i++) {
    const p = todas[i];
    if (!CON_SUBS.has(p.linea)) continue;
    const tres = todas.slice(i, i + 3).map((x) => x.w.toLowerCase()).join(" ");
    if (NUMEROS[tres]) {
      lista.push({ w: NUMEROS[tres], from: p.from, to: todas[i + 2].to, linea: p.linea });
      i += 2;
      continue;
    }
    lista.push(p);
  }
  const out: Pal[][] = [];
  let actual: Pal[] = [];
  for (const p of lista) {
    if (actual.length >= 3 || (actual.length && actual[0].linea !== p.linea)) {
      out.push(actual);
      actual = [];
    }
    actual.push(p);
    if (/[.,:!?]$/.test(p.w)) {
      out.push(actual);
      actual = [];
    }
  }
  if (actual.length) out.push(actual);
  return out;
})();

const Subtitulos: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const idx = paginas.findIndex((pg, i) => frame >= pg[0].from - 2 && frame < (paginas[i + 1]?.[0].from ?? pg[pg.length - 1].to + 20) - 2);
  if (idx < 0) return null;
  const pg = paginas[idx];
  if (frame > pg[pg.length - 1].to + 20) return null;
  const escena = timings.escenas.find((e) => frame >= e.from && frame < e.from + e.dur)?.id ?? "";
  const top = escena.startsWith("q") ? 1700 : escena === "like" ? 1400 : escena === "intro" ? 1470 : 1330;
  return (
    <div style={{ position: "absolute", top, left: 60, right: 130, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0 18px" }}>
      {pg.map((p, i) => {
        const s = muelle(frame, p.from - 2, fps, 12, 320);
        const activa = frame >= p.from - 1 && frame < (pg[i + 1]?.from ?? p.to + 12);
        return (
          <span key={i} style={{ display: "inline-block", fontFamily: TITULAR, fontWeight: 800, fontSize: 64, lineHeight: 1.15, letterSpacing: -1, color: activa ? C.oro : C.blanco, WebkitTextStroke: "10px #120B2E", paintOrder: "stroke fill", scale: String(interpolate(s, [0, 1], [0.6, 1]) * (activa ? 1.08 : 1)), opacity: frame >= p.from - 2 ? 1 : 0 }}>
            {p.w.replace(/[.,:]$/, "")}
          </span>
        );
      })}
    </div>
  );
};

// ------------------------------------------------------------------ montaje con transiciones
const ESCENAS: Record<string, React.FC> = {
  intro: EIntro,
  q1: () => <EPregunta d={PREGUNTAS[0]} />,
  q2: () => <EPregunta d={PREGUNTAS[1]} />,
  q3: () => <EPregunta d={PREGUNTAS[2]} />,
  cierre: ECierre,
  like: ELike,
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const PASO: Record<string, { n: number; p: () => any; spring?: boolean }> = {
  intro: { n: 22, p: () => slide({ direction: "from-bottom" }), spring: true },
  q1: { n: 26, p: () => clockWipe({ width: 1080, height: 1920 }) },
  q2: { n: 26, p: () => clockWipe({ width: 1080, height: 1920 }) },
  q3: { n: 24, p: () => slide({ direction: "from-right" }), spring: true },
  cierre: { n: 24, p: () => wipe({ direction: "from-bottom-left" }) },
};

export const Quiz: React.FC = () => {
  const items: React.ReactNode[] = [];
  timings.escenas.forEach((e) => {
    const Esc = ESCENAS[e.id];
    const paso = PASO[e.id];
    items.push(
      <TransitionSeries.Sequence key={e.id} durationInFrames={e.dur + (paso ? paso.n : 0)} name={e.id}>
        <Esc />
      </TransitionSeries.Sequence>,
    );
    if (paso)
      items.push(
        <TransitionSeries.Transition key={`t-${e.id}`} presentation={paso.p()} timing={paso.spring ? springTiming({ config: { damping: 200 }, durationInFrames: paso.n }) : linearTiming({ durationInFrames: paso.n, easing: Easing.inOut(Easing.cubic) })} />,
      );
  });
  return (
    <AbsoluteFill style={{ background: C.fondo }}>
      <TransitionSeries>{items}</TransitionSeries>
      <Subtitulos />
      <Audio src={staticFile("mezcla_quiz.wav")} />
    </AbsoluteFill>
  );
};
