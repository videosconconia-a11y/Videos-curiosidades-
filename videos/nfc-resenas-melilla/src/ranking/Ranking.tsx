import { Audio } from "@remotion/media";
import React, { useMemo } from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import timings from "../timings_ranking.json";
import { DISPLAY, EMOJI, TEXTO } from "../pasos/comun";
import { Movil, PantallaValorar } from "../pasos/Movil";

// ------------------------------------------------------------------ utilidades
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ip = (f: number, a: number[], b: number[], e: (t: number) => number = Easing.bezier(0.16, 1, 0.3, 1)) => interpolate(f, a, b, { ...clamp, easing: e });
const muelle = (frame: number, inicio: number, fps: number, damping = 11, stiffness = 220) => {
  const t = (frame - inicio) / fps;
  if (t <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  const wd = w * Math.sqrt(Math.max(1e-6, 1 - z * z));
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};
const esc = (id: string) => timings.escenas.find((e) => e.id === id)!;
/** fotogramas de eventos, relativos al inicio de la escena */
const ev = (tipo: string, escena: string) => timings.eventos.filter((e) => e.tipo === tipo && e.escena === escena).map((e) => e.f - esc(escena).from);
const linea = (id: string) => timings.lineas.find((l) => l.id === id)!;
const rel = (f: number, escena: string) => f - esc(escena).from;

const COL = { amarillo: "#FFD23F", rojo: "#FF4D3D", violeta: "#7B4DFF", azul: "#1E4FD0", noche: "#0B1A55", negro: "#111111", blanco: "#FFFFFF", oro: "#FFC531", acento: "#FFE45E" };
const TELEFONO_GRUPOS = ["603", "11", "45", "26"];

// ------------------------------------------------------------------ fondo dinámico: franjas diagonales en movimiento
const Fondo: React.FC<{ color: string; franja: string }> = ({ color, franja }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: color, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: -400,
          backgroundImage: `repeating-linear-gradient(-35deg, ${franja} 0 60px, transparent 60px 160px)`,
          translate: `${(frame * 3) % 186}px 0`,
          opacity: 0.5,
        }}
      />
    </AbsoluteFill>
  );
};

/** Sacudida tras un golpe. */
const sacudida = (frame: number, golpes: number[], fps: number, amp = 26) => {
  let x = 0;
  let y = 0;
  for (const g of golpes) {
    const d = frame - g;
    if (d >= 0 && d < 0.3 * fps) {
      const k = 1 - d / (0.3 * fps);
      x += Math.sin(d * 2.9) * amp * k;
      y += Math.cos(d * 3.7) * amp * 0.6 * k;
    }
  }
  return { x, y };
};

/** Número de ranking que entra de golpe y se va a la esquina. */
const Rango: React.FC<{ n: number; titulo: string; color: string; corona?: boolean }> = ({ n, titulo, color, corona }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = muelle(frame, 0, fps, 10, 260);
  const esquina = ip(frame, [0.75 * fps, 1.05 * fps], [0, 1], Easing.inOut(Easing.cubic));
  const s = interpolate(entra, [0, 1], [3.2, 1]) * interpolate(esquina, [0, 1], [1, 0.32]);
  const x = interpolate(esquina, [0, 1], [540, 150]);
  const y = interpolate(esquina, [0, 1], [760, 300]);
  const tit = muelle(frame, 0.85 * fps, fps, 12, 240);
  return (
    <>
      {corona ? (
        <div style={{ position: "absolute", left: x - 400, top: y - 400, width: 800, height: 800, opacity: (1 - esquina) * 0.9, rotate: `${frame * 0.8}deg`, background: `repeating-conic-gradient(${COL.oro}55 0deg 12deg, transparent 12deg 30deg)`, borderRadius: "50%", scale: String(entra) }} />
      ) : null}
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          translate: "-50% -50%",
          scale: String(s),
          rotate: `${(1 - entra) * -25 + esquina * -6}deg`,
          fontFamily: DISPLAY,
          fontWeight: 900,
          fontSize: 620,
          lineHeight: 1,
          color: COL.blanco,
          WebkitTextStroke: `16px ${COL.negro}`,
          paintOrder: "stroke fill",
          textShadow: `18px 18px 0 ${COL.negro}`,
          whiteSpace: "nowrap",
        }}
      >
        {corona ? <span style={{ fontFamily: EMOJI, fontSize: 260, position: "absolute", left: 120, top: -200, rotate: "-12deg", WebkitTextStroke: "0" }}>👑</span> : null}#{n}
      </div>
      <div style={{ position: "absolute", left: 330, right: 40, top: 240, opacity: Math.min(1, tit * 3), translate: `${(1 - tit) * 300}px 0` }}>
        <div style={{ display: "inline-block", background: COL.blanco, color: COL.negro, fontFamily: DISPLAY, fontWeight: 900, fontSize: 64, lineHeight: 1.05, padding: "14px 26px 18px", borderRadius: 18, rotate: "-2deg", boxShadow: `10px 10px 0 ${COL.negro}`, border: `5px solid ${COL.negro}` }}>{titulo}</div>
        <div style={{ height: 10, width: 140, background: color }} />
      </div>
    </>
  );
};

/** Barrido de entrada a cada escena. */
const Entrada: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const p = ip(frame, [0, 9], [1, 0], Easing.out(Easing.cubic));
  return <AbsoluteFill style={{ translate: `${p * 380}px 0`, filter: p > 0.02 ? `blur(${p * 14}px)` : undefined }}>{children}</AbsoluteFill>;
};

const Pegatina: React.FC<{ children: React.ReactNode; color?: string; fondo?: string; rot?: number; s?: number; style?: React.CSSProperties }> = ({ children, color = COL.negro, fondo = COL.blanco, rot = -3, s = 1, style }) => (
  <div style={{ display: "inline-block", background: fondo, color, fontFamily: DISPLAY, fontWeight: 900, padding: "16px 30px 22px", borderRadius: 22, border: `6px solid ${COL.negro}`, boxShadow: `12px 12px 0 ${COL.negro}`, rotate: `${rot}deg`, scale: String(s), ...style }}>{children}</div>
);

// ================================================================ escenas
const EGancho: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [punch] = ev("punch", "gancho");
  const z = 1 + 0.08 * muelle(frame, punch, fps, 10, 260);
  const tarjetas = ["#3", "#2", "#1"];
  return (
    <AbsoluteFill style={{ scale: String(z) }}>
      <Fondo color={COL.amarillo} franja="#FFE27A" />
      <div style={{ position: "absolute", left: 70, top: 230, right: 70 }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 150, lineHeight: 0.92, color: COL.negro, letterSpacing: -4 }}>
          <span style={{ fontSize: 300, display: "inline-block", rotate: `${Math.sin(frame / 8) * 4}deg`, color: COL.rojo, WebkitTextStroke: `10px ${COL.negro}`, paintOrder: "stroke fill" }}>3</span> formas
          <br />
          de pedir
          <br />
          reseñas
        </div>
      </div>
      <div style={{ position: "absolute", left: 70, top: 960, display: "flex", gap: 26 }}>
        {tarjetas.map((t, i) => {
          const p = muelle(frame, 6 + i * 7, fps, 11, 240);
          return (
            <div key={t} style={{ width: 290, height: 210, borderRadius: 30, background: [COL.rojo, COL.violeta, COL.azul][i], border: `6px solid ${COL.negro}`, boxShadow: `10px 10px 0 ${COL.negro}`, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", scale: String(p), rotate: `${(i - 1) * 4}deg` }}>
              <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 92, color: COL.blanco, lineHeight: 1 }}>{t}</div>
              <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 60, color: COL.blanco, opacity: 0.85 }}>?</div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 70, top: 1220 }}>
        <Pegatina fondo={COL.negro} color={COL.amarillo} s={muelle(frame, rel(timings.palabras.find((p) => p.w === "peor")!.from, "gancho") - 4, fps, 10, 260)} rot={-4}>
          <span style={{ fontSize: 76 }}>de peor a mejor </span>
          <span style={{ fontFamily: EMOJI, fontSize: 66 }}>👇</span>
        </Pegatina>
      </div>
    </AbsoluteFill>
  );
};

const DIAS = ["Hoy", "Mañana", "Pasado", "El lunes", "Algún día…", "Nunca"];
const EN3: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [burbuja] = ev("burbuja", "n3");
  const [error] = ev("error", "n3");
  const [rango] = ev("rango", "n3");
  const sh = sacudida(frame, [rango, error], fps);
  const pb = muelle(frame, burbuja, fps, 11, 240);
  const flip = Math.max(0, Math.min(DIAS.length - 1, Math.floor(interpolate(frame, [burbuja + 0.9 * fps, error - 2], [0, DIAS.length - 1], clamp))));
  const pe = muelle(frame, error, fps, 9, 300);
  return (
    <AbsoluteFill style={{ translate: `${sh.x}px ${sh.y}px` }}>
      <Fondo color={COL.rojo} franja="#FF6B5E" />
      <Rango n={3} titulo="Pedirla de palabra" color={COL.rojo} />
      {frame >= burbuja ? (
        <>
          <div style={{ position: "absolute", left: 90, top: 560, fontFamily: EMOJI, fontSize: 210, rotate: `${Math.sin(frame / 5) * 6}deg` }}>{frame >= error ? "🙈" : "😁"}</div>
          <div style={{ position: "absolute", left: 340, top: 520, scale: String(pb), transformOrigin: "0% 100%" }}>
            <div style={{ background: COL.blanco, border: `6px solid ${COL.negro}`, borderRadius: "46px 46px 46px 8px", padding: "30px 38px", fontFamily: DISPLAY, fontWeight: 900, fontSize: 64, lineHeight: 1.05, color: COL.negro, boxShadow: `10px 10px 0 ${COL.negro}`, width: 600 }}>
              ¡Sí, sí! Luego te la pongo <span style={{ fontFamily: EMOJI }}>😅</span>
            </div>
          </div>
          <div style={{ position: "absolute", left: 340, top: 860, opacity: frame > burbuja + 0.9 * fps ? 1 : 0 }}>
            <Pegatina fondo={COL.negro} color={COL.blanco} rot={3}>
              <span style={{ fontFamily: EMOJI, fontSize: 56 }}>📅 </span>
              <span style={{ fontSize: 62 }}>{DIAS[flip]}</span>
            </Pegatina>
          </div>
        </>
      ) : null}
      {frame >= error ? (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingBottom: 300 }}>
          <div style={{ scale: String(interpolate(pe, [0, 1], [2.6, 1])), rotate: "-8deg", opacity: Math.min(1, pe * 3) }}>
            <Pegatina fondo={COL.negro} color={COL.blanco} rot={0} style={{ fontSize: 120, border: `8px solid ${COL.blanco}` }}>
              ✕ NO LA PONE
            </Pegatina>
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

const CHATS = [
  { n: "Familia 👨‍👩‍👧‍👦", m: "🎤 Audio · 2:47", c: "#FFB35C" },
  { n: "Mamá", m: "🎤 Audio · 1:12", c: "#7BC59A" },
  { n: "Primos 🎉", m: "🎤 Audio · 0:58", c: "#FF7AA8" },
  { n: "Fútbol jueves ⚽", m: "🎤 Audio · 3:05", c: "#7AB8FF" },
  { n: "Familia 👨‍👩‍👧‍👦", m: "🎤 Audio · 4:21", c: "#FFB35C" },
  { n: "Trabajo", m: "Mañana reunión a las 9", c: "#B39DDB" },
  { n: "Tía Mari", m: "🎤 Audio · 5:40", c: "#F48FB1" },
  { n: "Familia 👨‍👩‍👧‍👦", m: "🎤 Audio · 1:33", c: "#FFB35C" },
  { n: "Vecinos", m: "¿Alguien tiene una escalera?", c: "#80CBC4" },
];
const FILA = 132;
const EN2: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [rango] = ev("rango", "n2");
  const [enlace] = ev("enlace", "n2");
  const audios = ev("audio", "n2");
  const [hundido] = ev("hundido", "n2");
  const sh = sacudida(frame, [rango, hundido], fps, 20);
  const movil = muelle(frame, 0.9 * fps, fps, 14, 160);
  const llegados = audios.filter((a) => frame >= a).length;
  const desplaza = audios.reduce((acc, a) => acc + muelle(frame, a, fps, 15, 260), 0);
  const ph = muelle(frame, hundido, fps, 9, 300);
  return (
    <AbsoluteFill style={{ translate: `${sh.x}px ${sh.y}px` }}>
      <Fondo color={COL.violeta} franja="#9470FF" />
      <Rango n={2} titulo="Mandar el enlace" color={COL.violeta} />
      <div style={{ position: "absolute", left: 200, top: 440, width: 680, height: 760, borderRadius: 70, background: COL.negro, padding: 14, translate: `0 ${(1 - movil) * 1200}px`, boxShadow: "0 30px 60px rgba(0,0,0,0.35)" }}>
        <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 58, background: "#F3F4F7", overflow: "hidden", fontFamily: TEXTO }}>
          <div style={{ height: 110, background: "#1F2A44", color: COL.blanco, display: "flex", alignItems: "flex-end", padding: "0 34px 20px", fontSize: 38, fontWeight: 700 }}>Chats</div>
          <div style={{ position: "relative" }}>
            {/* chats nuevos que entran arriba */}
            {CHATS.slice(0, llegados).map((c, i) => {
              const orden = llegados - 1 - i;
              const p = muelle(frame, audios[i], fps, 15, 260);
              return (
                <div key={i} style={{ position: "absolute", left: 0, right: 0, top: (orden + (1 - p) * -1) * FILA, opacity: Math.min(1, p * 2) }}>
                  <FilaChat nombre={c.n} msg={c.m} color={c.c} nuevo={orden === 0} />
                </div>
              );
            })}
            {/* tu enlace, que se va hundiendo */}
            {frame >= enlace ? (
              <div style={{ position: "absolute", left: 0, right: 0, top: desplaza * FILA, scale: String(frame < enlace + 10 ? 0.9 + 0.1 * muelle(frame, enlace, fps) : 1) }}>
                <FilaChat nombre="Tu Restaurante" msg="⭐ Déjanos tu reseña: tu-enlace…" color={COL.azul} destacado />
              </div>
            ) : null}
          </div>
        </div>
      </div>
      {frame >= hundido ? (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingBottom: 260 }}>
          <div style={{ scale: String(interpolate(ph, [0, 1], [2.4, 1])), opacity: Math.min(1, ph * 3) }}>
            <Pegatina fondo={COL.amarillo} rot={5} style={{ fontSize: 84, whiteSpace: "nowrap" }}>
              ENTERRADO <span style={{ fontFamily: EMOJI }}>🪦</span>
            </Pegatina>
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
const FilaChat: React.FC<{ nombre: string; msg: string; color: string; nuevo?: boolean; destacado?: boolean }> = ({ nombre, msg, color, nuevo, destacado }) => (
  <div style={{ height: FILA, display: "flex", alignItems: "center", gap: 22, padding: "0 28px", background: destacado ? "#E3EBFF" : COL.blanco, borderBottom: "2px solid #E6E8EE" }}>
    <div style={{ width: 84, height: 84, borderRadius: 42, background: color, display: "flex", alignItems: "center", justifyContent: "center", color: COL.blanco, fontSize: 38, fontWeight: 700 }}>{nombre[0]}</div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 32, fontWeight: 700, color: COL.negro, whiteSpace: "nowrap", fontFamily: `${TEXTO}, ${EMOJI}` }}>{nombre}</div>
      <div style={{ fontSize: 27, color: destacado ? COL.azul : "#69708A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: `${TEXTO}, ${EMOJI}` }}>{msg}</div>
    </div>
    {nuevo ? <div style={{ width: 40, height: 40, borderRadius: 20, background: "#25C16F", color: COL.blanco, fontSize: 24, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>1</div> : null}
  </div>
);

const EN1: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [rango] = ev("rango", "n1");
  const [brillo] = ev("brillo", "n1");
  const [nfc] = ev("nfc", "n1");
  const estrellas = ev("estrella", "n1");
  const [check] = ev("check", "n1");
  const sh = sacudida(frame, [rango, nfc], fps, 22);
  const tarjeta = muelle(frame, 0.95 * fps, fps, 11, 200);
  const barrido = ip(frame, [brillo, brillo + 0.5 * fps], [-1, 1.4], Easing.inOut(Easing.quad));
  const inicioMovil = rel(linea("n1b").from, "n1") - 6;
  const movil = ip(frame, [inicioMovil, nfc], [0, 1], Easing.out(Easing.cubic));
  const zoom = ip(frame, [nfc + 6, nfc + 22], [0, 1], Easing.inOut(Easing.cubic));
  const llenas = estrellas.map((e) => muelle(frame, e, fps, 9, 260));
  const pulsar = interpolate(frame, [check - 10, check - 4, check + 4], [1, 0.92, 1], clamp);
  const hecho = frame >= check ? 1 : 0;
  const ondas = interpolate(frame, [nfc, nfc + 0.5 * fps], [0, 1], clamp);
  const chispas = useMemo(() => Array.from({ length: 16 }).map((_, i) => ({ a: (i / 16) * Math.PI * 2, r: 300 + (i % 3) * 70 })), []);
  return (
    <AbsoluteFill style={{ translate: `${sh.x}px ${sh.y}px` }}>
      <Fondo color={COL.azul} franja="#2E63F0" />
      <Rango n={1} titulo="La tarjeta NFC" color={COL.oro} corona />
      {/* tarjeta real */}
      <div style={{ position: "absolute", left: 540 - 300, top: 470, width: 600, height: 600, scale: String(tarjeta * (1 - 0.35 * zoom)), translate: `${zoom * -250}px ${zoom * -60}px`, rotate: `${(1 - tarjeta) * 20 - 4}deg`, borderRadius: 40, overflow: "hidden", border: `8px solid ${COL.negro}`, boxShadow: `16px 16px 0 ${COL.negro}` }}>
        <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.75) 50%, transparent 65%)", translate: `${barrido * 600}px 0` }} />
      </div>
      {frame >= brillo
        ? chispas.map((c, i) => {
            const p = ip(frame, [brillo, brillo + 0.6 * fps], [0, 1], Easing.out(Easing.quad));
            return (
              <div key={i} style={{ position: "absolute", left: 540 + Math.cos(c.a) * c.r * p - 20, top: 770 + Math.sin(c.a) * c.r * p - 20, fontFamily: "DejaVu Sans", fontSize: 44, color: COL.oro, opacity: 1 - p, rotate: `${p * 180}deg` }}>
                ★
              </div>
            );
          })
        : null}
      {ondas > 0 && ondas < 1
        ? [0, 0.3].map((d) => (
            <div key={d} style={{ position: "absolute", left: 290 - 300, top: 700 - 300, width: 600, height: 600, borderRadius: 300, border: `12px solid ${COL.oro}`, scale: String(interpolate(ondas, [d, 1], [0.3, 1.6], clamp)), opacity: interpolate(ondas, [d, d + 0.1, 1], [0, 1, 0], clamp) }} />
          ))
        : null}
      {/* móvil que toca y se abre la ficha */}
      {frame >= inicioMovil ? (
        <div style={{ position: "absolute", left: interpolate(movil, [0, 1], [1100, 420]) + zoom * 30, top: interpolate(movil, [0, 1], [1300, 300]), scale: String(0.84 + zoom * 0.04), rotate: `${(1 - movil) * 25}deg`, transformOrigin: "50% 50%" }}>
          <Movil style={{ position: "relative" }}>
            <PantallaValorar llenas={llenas} publicar={pulsar} hecho={hecho} />
          </Movil>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const ECta: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [golpe] = ev("golpe", "cta");
  const sh = sacudida(frame, [golpe], fps, 24);
  const palabras = timings.palabras.filter((p) => p.linea === "cta").map((p) => ({ ...p, f: rel(p.from, "cta") }));
  const cuando = (w: string) => palabras.find((p) => p.w.toLowerCase().startsWith(w))?.f ?? 0;
  const grupos = [cuando("seis"), cuando("once"), cuando("cuarenta"), cuando("veintis")];
  const marca = muelle(frame, golpe, fps, 10, 240);
  const tarjeta = muelle(frame, 6, fps, 12, 180);
  return (
    <AbsoluteFill style={{ translate: `${sh.x}px ${sh.y}px` }}>
      <Fondo color={COL.noche} franja="#13277A" />
      <div style={{ position: "absolute", top: 200, left: 0, right: 0, display: "flex", justifyContent: "center", scale: String(interpolate(marca, [0, 1], [2.2, 1])), opacity: Math.min(1, marca * 3) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 120, color: COL.negro, background: COL.amarillo, padding: "0 30px 10px", borderRadius: 26, border: `6px solid ${COL.negro}`, boxShadow: `10px 10px 0 ${COL.negro}` }}>NFC</span>
          <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 120, color: COL.blanco }}>Melilla</span>
        </div>
      </div>
      <div style={{ position: "absolute", left: 540 - 230, top: 420, width: 460, height: 460, borderRadius: 34, overflow: "hidden", border: `8px solid ${COL.negro}`, boxShadow: `14px 14px 0 ${COL.negro}`, scale: String(tarjeta), rotate: `${Math.sin(frame / 20) * 4}deg` }}>
        <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
      <div style={{ position: "absolute", top: 990, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ background: COL.amarillo, border: `7px solid ${COL.negro}`, boxShadow: `14px 14px 0 ${COL.negro}`, borderRadius: 999, padding: "20px 44px 28px", display: "flex", gap: 22, fontFamily: DISPLAY, fontWeight: 900, fontSize: 84, color: COL.negro, whiteSpace: "nowrap" }}>
          <span>+34</span>
          {TELEFONO_GRUPOS.map((g, i) => {
            const p = muelle(frame, grupos[i] - 3, fps, 10, 300);
            return (
              <span key={g} style={{ display: "inline-block", scale: String(p), opacity: Math.min(1, p * 3) }}>
                {g}
              </span>
            );
          })}
        </div>
      </div>
      <div style={{ position: "absolute", top: 1170, left: 0, right: 0, textAlign: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 50, color: COL.blanco, opacity: ip(frame, [grupos[3] + 10, grupos[3] + 25], [0, 1]) }}>
        Tarjetas NFC de reseñas
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ subtítulos karaoke palabra a palabra
type Pal = { w: string; from: number; to: number; linea: string };
const paginas = (() => {
  const out: Pal[][] = [];
  let actual: Pal[] = [];
  for (const p of timings.palabras as Pal[]) {
    if (p.linea === "cta" || p.linea === "gancho") continue;
    const corta = actual.length >= 3 || (actual.length && actual[0].linea !== p.linea);
    if (corta) {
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

const Karaoke: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const idx = paginas.findIndex((pg, i) => frame >= pg[0].from - 2 && frame < (paginas[i + 1]?.[0].from ?? pg[pg.length - 1].to + 20) - 2);
  if (idx < 0) return null;
  const pg = paginas[idx];
  if (frame > pg[pg.length - 1].to + 24) return null;
  const personaje = timings.lineas.find((l) => l.id === pg[0].linea)?.personaje;
  return (
    <div style={{ position: "absolute", top: 1235, left: 70, right: 130, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0 22px" }}>
      {pg.map((p, i) => {
        const s = muelle(frame, p.from - 2, fps, 12, 320);
        const activa = frame >= p.from - 1 && frame < (pg[i + 1]?.from ?? p.to + 12);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              fontFamily: DISPLAY,
              fontWeight: 900,
              fontSize: 82,
              lineHeight: 1.12,
              color: activa ? COL.negro : COL.blanco,
              background: activa ? (personaje ? COL.blanco : COL.acento) : "transparent",
              padding: "0 14px 6px",
              borderRadius: 16,
              WebkitTextStroke: activa ? "0" : `12px ${COL.negro}`,
              paintOrder: "stroke fill",
              scale: String(interpolate(s, [0, 1], [0.5, 1]) * (activa ? 1.06 : 1)),
              opacity: frame >= p.from - 2 ? 1 : 0,
              rotate: activa ? "-2deg" : "0deg",
              fontStyle: personaje ? "italic" : "normal",
            }}
          >
            {p.w.replace(/[.,:]$/, "")}
          </span>
        );
      })}
    </div>
  );
};

/** Indicador 3·2·1 arriba. */
const Marcador: React.FC = () => {
  const frame = useCurrentFrame();
  const orden = ["n3", "n2", "n1"];
  const actual = orden.findIndex((id) => frame >= esc(id).from && frame < esc(id).from + esc(id).dur);
  if (actual < 0) return null;
  return (
    <div style={{ position: "absolute", top: 140, right: 150, display: "flex", gap: 12 }}>
      {[3, 2, 1].map((n, i) => (
        <div key={n} style={{ width: 70, height: 70, borderRadius: 35, background: i === actual ? COL.blanco : i < actual ? "rgba(0,0,0,0.35)" : "rgba(255,255,255,0.25)", border: `4px solid ${COL.negro}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 34, color: i === actual ? COL.negro : COL.blanco }}>
          {i < actual ? "✕" : n}
        </div>
      ))}
    </div>
  );
};

const ESCENAS: Record<string, React.FC> = { gancho: EGancho, n3: EN3, n2: EN2, n1: EN1, cta: ECta };

export const Ranking: React.FC = () => (
  <AbsoluteFill style={{ background: COL.negro }}>
    {timings.escenas.map((e) => {
      const C = ESCENAS[e.id];
      return (
        <Sequence key={e.id} from={e.from} durationInFrames={e.dur} name={e.id}>
          {e.id === "gancho" ? <C /> : (
            <Entrada>
              <C />
            </Entrada>
          )}
        </Sequence>
      );
    })}
    <Marcador />
    <Karaoke />
    <Audio src={staticFile("mezcla_ranking.wav")} />
  </AbsoluteFill>
);
