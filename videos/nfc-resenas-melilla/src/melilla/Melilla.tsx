import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import timings from "../timings_melilla.json";
import { DISPLAY, EMOJI, TEXTO } from "../pasos/comun";
import { Movil, PantallaValorar } from "../pasos/Movil";
import { Mascota, muelle, poseEn } from "./Mascota";

// ------------------------------------------------------------------ utilidades
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ip = (f: number, a: number[], b: number[], e: (t: number) => number = Easing.bezier(0.16, 1, 0.3, 1)) => interpolate(f, a, b, { ...clamp, easing: e });
const esc = (id: string) => timings.escenas.find((e) => e.id === id)!;
const ev = (tipo: string, escena: string) => timings.eventos.filter((e) => e.tipo === tipo && e.escena === escena).map((e) => e.f - esc(escena).from);
const pal = (linea: string, i: number) => timings.palabras.filter((p) => p.linea === linea)[i];
const relP = (linea: string, i: number, escena: string) => pal(linea, i).from - esc(escena).from;
const lin = (id: string) => timings.lineas.find((l) => l.id === id)!;

const C = { tinta: "#14213D", mar: "#1D8FD1", marOsc: "#0E5E9C", arena: "#F2D7A7", piedra: "#C98F5A", cielo: "#7FD3F7", crema: "#FFF4DE", menta: "#1FB89A", azul: "#1E4FD0", noche: "#0B1A55", oro: "#FFC531", rojo: "#E5484D", blanco: "#FFFFFF", acento: "#FFE45E", cueva: "#3B2418" };
const borde = `7px solid ${C.tinta}`;
const sombra = `10px 10px 0 ${C.tinta}`;

const sacudida = (frame: number, golpes: number[], fps: number, amp = 22) => {
  let x = 0;
  let y = 0;
  for (const g of golpes) {
    const d = frame - g;
    if (d >= 0 && d < 0.35 * fps) {
      const k = 1 - d / (0.35 * fps);
      x += Math.sin(d * 2.9) * amp * k;
      y += Math.cos(d * 3.7) * amp * 0.6 * k;
    }
  }
  return { x, y };
};

const Pegatina: React.FC<{ children: React.ReactNode; color?: string; fondo?: string; rot?: number; s?: number; style?: React.CSSProperties }> = ({ children, color = C.tinta, fondo = C.blanco, rot = -3, s = 1, style }) => (
  <div style={{ display: "inline-block", background: fondo, color, fontFamily: DISPLAY, fontWeight: 900, padding: "14px 28px 20px", borderRadius: 22, border: borde, boxShadow: sombra, rotate: `${rot}deg`, scale: String(s), whiteSpace: "nowrap", ...style }}>{children}</div>
);

/** Insignia con el número del dato. */
const Numero: React.FC<{ n: number; en: number; color: string }> = ({ n, en, color }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = muelle(frame, en, fps, 9, 260);
  return (
    <div style={{ position: "absolute", left: 70, top: 150, display: "flex", alignItems: "center", gap: 20, scale: String(p), transformOrigin: "0% 50%" }}>
      <div style={{ width: 150, height: 150, borderRadius: 75, background: color, border: borde, boxShadow: sombra, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 96, color: C.blanco, WebkitTextStroke: `6px ${C.tinta}`, paintOrder: "stroke fill", rotate: `${(1 - p) * -90}deg` }}>{n}</div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 40, color: C.tinta, background: C.blanco, padding: "6px 16px 10px", borderRadius: 12, border: `5px solid ${C.tinta}` }}>de 3</div>
    </div>
  );
};

const Puntos: React.FC<{ color: string }> = ({ color }) => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ backgroundImage: `radial-gradient(${color} 7px, transparent 8px)`, backgroundSize: "70px 70px", backgroundPosition: `${frame * 0.8}px ${frame * 0.5}px`, opacity: 0.35 }} />;
};

// ------------------------------------------------------------------ escenarios SVG
/** Silueta de Melilla la Vieja: murallas sobre el peñón y el mar. */
const Fortaleza: React.FC<{ y: number; escala?: number }> = ({ y, escala = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <svg viewBox="0 0 1080 700" width={1080} height={700 * escala} style={{ position: "absolute", left: 0, top: y }}>
      <path d="M0 330 L120 300 L180 250 L320 230 L380 170 L700 160 L760 210 L900 220 L980 280 L1080 300 L1080 700 L0 700 Z" fill={C.piedra} stroke={C.tinta} strokeWidth={7} />
      {/* murallas almenadas */}
      <path d="M200 250 L200 150 L230 150 L230 130 L260 130 L260 150 L300 150 L300 130 L330 130 L330 150 L370 150 L370 90 L410 90 L410 70 L440 70 L440 90 L480 90 L480 70 L510 70 L510 90 L560 90 L560 110 L700 110 L700 90 L730 90 L730 70 L760 70 L760 90 L790 90 L790 70 L820 70 L820 90 L850 90 L850 200 L760 205 L700 160 L380 170 L320 230 Z" fill="#E9C48F" stroke={C.tinta} strokeWidth={7} strokeLinejoin="round" />
      {/* torre y faro */}
      <rect x={600} y={20} width={60} height={92} fill="#F6E1BC" stroke={C.tinta} strokeWidth={7} />
      <path d="M592 22 L630 -6 L668 22 Z" fill={C.rojo} stroke={C.tinta} strokeWidth={6} />
      {[260, 450, 760].map((x) => (
        <path key={x} d={`M${x} 190 Q${x + 14} 172 ${x + 28} 190 L${x + 28} 210 L${x} 210 Z`} fill={C.tinta} />
      ))}
      {/* mar */}
      <path d={`M0 ${420 + Math.sin(frame / 12) * 6} Q270 ${400 + Math.sin(frame / 10) * 8} 540 ${420} T1080 ${416 + Math.sin(frame / 11) * 6} L1080 700 L0 700 Z`} fill={C.mar} stroke={C.tinta} strokeWidth={7} />
      <path d={`M0 ${470 + Math.sin(frame / 9) * 5} Q270 ${450} 540 ${470 + Math.sin(frame / 8) * 6} T1080 470 L1080 700 L0 700 Z`} fill={C.marOsc} />
    </svg>
  );
};

/** Carabela genérica con velas que se hinchan. */
const Barco: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => {
  const frame = useCurrentFrame();
  const hinchado = 1 + Math.sin(frame / 7) * 0.05;
  return (
    <svg viewBox="0 0 360 320" width={360 * s} height={320 * s} style={{ position: "absolute", left: x, top: y, rotate: `${Math.sin(frame / 10) * 4}deg`, overflow: "visible" }}>
      <path d="M20 220 L340 220 L300 290 L60 290 Z" fill="#8A5530" stroke={C.tinta} strokeWidth={7} strokeLinejoin="round" />
      <path d="M300 220 L340 180 L350 220" fill="#8A5530" stroke={C.tinta} strokeWidth={6} />
      <line x1={180} y1={220} x2={180} y2={20} stroke={C.tinta} strokeWidth={8} />
      <line x1={90} y1={220} x2={90} y2={70} stroke={C.tinta} strokeWidth={7} />
      <g transform={`translate(180 40) scale(${hinchado} 1)`}>
        <path d="M-70 0 Q-80 70 -70 140 L70 140 Q80 70 70 0 Z" fill={C.crema} stroke={C.tinta} strokeWidth={6} />
        <path d="M0 30 L0 110 M-30 70 L30 70" stroke={C.rojo} strokeWidth={12} />
      </g>
      <g transform={`translate(90 90) scale(${hinchado} 1)`}>
        <path d="M-50 0 Q-58 50 -50 100 L50 100 Q58 50 50 0 Z" fill={C.crema} stroke={C.tinta} strokeWidth={6} />
      </g>
      <path d="M180 20 L230 30 L180 42" fill={C.rojo} stroke={C.tinta} strokeWidth={4} />
    </svg>
  );
};

/** Fachada modernista que se dibuja (trazo con pathLength). */
const Fachada: React.FC<{ x: number; y: number; w: number; p: number; color: string; variante: number }> = ({ x, y, w, p, color, variante }) => {
  const h = w * 1.55;
  const trazo = { pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - p, stroke: C.tinta, strokeWidth: 6, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const relleno = interpolate(p, [0.75, 1], [0, 1], clamp);
  const cornisa = variante === 0 ? `M0 60 Q${w * 0.25} 0 ${w * 0.5} 30 Q${w * 0.75} 0 ${w} 60` : variante === 1 ? `M0 50 Q${w * 0.5} -30 ${w} 50` : `M0 60 Q${w * 0.2} 20 ${w * 0.35} 40 Q${w * 0.5} -10 ${w * 0.65} 40 Q${w * 0.8} 20 ${w} 60`;
  const ventanas = [0, 1, 2].flatMap((fila) => [0, 1].map((col) => ({ cx: w * (0.3 + col * 0.4), cy: 150 + fila * (h - 220) / 3 })));
  return (
    <svg viewBox={`-10 -20 ${w + 20} ${h + 30}`} width={w + 20} height={h + 30} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
      <path d={`${cornisa} L${w} ${h} L0 ${h} Z`} fill={color} opacity={relleno} />
      <path d={`${cornisa} L${w} ${h} L0 ${h} Z`} {...trazo} />
      {ventanas.map((v, i) => (
        <g key={i}>
          <path d={`M${v.cx - 26} ${v.cy + 50} L${v.cx - 26} ${v.cy} Q${v.cx} ${v.cy - 36} ${v.cx + 26} ${v.cy} L${v.cx + 26} ${v.cy + 50} Z`} fill="#BFE6F5" opacity={relleno} />
          <path d={`M${v.cx - 26} ${v.cy + 50} L${v.cx - 26} ${v.cy} Q${v.cx} ${v.cy - 36} ${v.cx + 26} ${v.cy} L${v.cx + 26} ${v.cy + 50} Z`} {...trazo} />
          {/* balcón con volutas */}
          <path d={`M${v.cx - 40} ${v.cy + 58} L${v.cx + 40} ${v.cy + 58} M${v.cx - 40} ${v.cy + 58} q-10 14 4 20 M${v.cx + 40} ${v.cy + 58} q10 14 -4 20`} {...trazo} />
        </g>
      ))}
      <circle cx={w / 2} cy={60} r={18} fill={C.oro} opacity={relleno} />
      <path d={`M${w / 2 - 18} 60 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0`} {...trazo} />
      <path d={`M${w / 2 - 30} ${h} L${w / 2 - 30} ${h - 80} Q${w / 2} ${h - 120} ${w / 2 + 30} ${h - 80} L${w / 2 + 30} ${h}`} {...trazo} />
    </svg>
  );
};

/** Soldado antiguo durmiendo (rig sencillo: respiración + boca). */
const Soldado: React.FC<{ x: number; y: number; p: number }> = ({ x, y, p }) => {
  const frame = useCurrentFrame();
  const resp = 1 + Math.sin(frame / 14) * 0.04;
  return (
    <svg viewBox="0 0 300 140" width={300} height={140} style={{ position: "absolute", left: x, top: y, scale: String(p), overflow: "visible" }}>
      <g transform={`translate(150 90) scale(1 ${resp}) translate(-150 -90)`}>
        <rect x={60} y={60} width={190} height={60} rx={28} fill={C.rojo} stroke={C.tinta} strokeWidth={6} />
        <path d="M150 62 L150 118" stroke={C.oro} strokeWidth={8} />
      </g>
      <circle cx={52} cy={82} r={34} fill="#F3C9A0" stroke={C.tinta} strokeWidth={6} />
      {/* morrión */}
      <path d="M12 66 Q20 20 56 22 Q90 24 92 64 Z" fill="#B8C2CC" stroke={C.tinta} strokeWidth={6} transform="rotate(-25 52 50)" />
      <path d="M36 84 q8 6 16 0 M58 80 q8 6 16 0" stroke={C.tinta} strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M40 98 q12 8 24 0" stroke={C.tinta} strokeWidth={5} fill="none" />
    </svg>
  );
};

// ================================================================ escenas
const EGancho: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [tercera] = ev("tercera", "gancho");
  const cae = muelle(frame, 0, fps, 10, 170);
  const aterriza = frame > 10 && frame < 26 ? Math.sin(((frame - 10) / 16) * Math.PI) : 0;
  const pose = poseEn(frame, fps, [
    [0, "sorpresa"],
    [16, "saluda"],
    [tercera - 6, "piensa"],
  ]);
  const st = muelle(frame, tercera - 4, fps, 10, 260);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(${C.cielo}, #BDEBFF 60%)` }}>
      <Puntos color="#FFFFFF" />
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center", fontFamily: DISPLAY, fontWeight: 900, color: C.tinta, lineHeight: 0.95 }}>
        <div style={{ fontSize: 92 }}>
          <span style={{ fontSize: 210, color: C.oro, WebkitTextStroke: `9px ${C.tinta}`, paintOrder: "stroke fill", display: "inline-block", rotate: `${Math.sin(frame / 7) * 5}deg` }}>3</span> cosas
        </div>
        <div style={{ fontSize: 88 }}>que no sabías de</div>
        <div style={{ fontSize: 150, color: C.blanco, WebkitTextStroke: `10px ${C.tinta}`, paintOrder: "stroke fill", textShadow: `10px 10px 0 ${C.tinta}`, marginTop: 12, scale: String(1 + 0.04 * Math.sin(frame / 9)) }}>MELILLA</div>
      </div>
      <Fortaleza y={1060} />
      <Mascota x={540} y={interpolate(cae, [0, 1], [-200, 1330])} s={1.05} pose={pose} g={frame} f={frame} sombrero="explorador" aplasta={aterriza * 0.9} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 660, display: "flex", justifyContent: "center", opacity: Math.min(1, st * 3) }}>
        <Pegatina fondo={C.tinta} color={C.acento} s={st} rot={-4} style={{ fontSize: 46 }}>
          la 3ª casi nadie la conoce <span style={{ fontFamily: EMOJI }}>🤫</span>
        </Pegatina>
      </div>
    </AbsoluteFill>
  );
};

const ED1: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = frame + esc("d1").from;
  const [num] = ev("num", "d1");
  const [barco] = ev("barco", "d1");
  const [anio] = ev("anio", "d1");
  const [linea] = ev("linea", "d1");
  const [navarra] = ev("navarra", "d1");
  const pose = poseEn(frame, fps, [
    [0, "idle"],
    [num, "presume"],
    [barco + 10, "senalaArriba"],
    [linea, "senalaD"],
    [navarra, "sorpresa"],
  ]);
  const llegada = ip(frame, [barco - 10, anio + 20], [0, 1], Easing.out(Easing.cubic));
  const cuenta = Math.round(interpolate(frame, [anio, anio + 0.9 * fps], [1400, 1497], { ...clamp, easing: Easing.out(Easing.cubic) }));
  const pa = muelle(frame, anio, fps, 10, 260);
  const barra = ip(frame, [linea, linea + 0.6 * fps], [0, 1], Easing.inOut(Easing.cubic));
  const pn = muelle(frame, navarra, fps, 9, 300);
  const sale = ip(frame, [linea - 6, linea + 10], [0, 1]);
  const sh = sacudida(frame, [navarra], fps, 14);
  return (
    <AbsoluteFill style={{ background: C.crema, translate: `${sh.x}px ${sh.y}px` }}>
      <Puntos color="#F2D7A7" />
      <Numero n={1} en={num} color={C.rojo} />
      {/* mar con el barco que llega a Melilla */}
      <div style={{ position: "absolute", inset: 0, opacity: 1 - sale, translate: `0 ${sale * -200}px` }}>
        <Fortaleza y={500} escala={1} />
        <Barco x={interpolate(llegada, [0, 1], [-420, 90])} y={720} s={1.05} />
      </div>
      {/* año que cuenta */}
      <div style={{ position: "absolute", left: 0, right: 0, top: interpolate(sale, [0, 1], [360, 330]), textAlign: "center", scale: String(pa), opacity: frame >= anio ? 1 : 0 }}>
        <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 190, color: C.oro, WebkitTextStroke: `10px ${C.tinta}`, paintOrder: "stroke fill", textShadow: `12px 12px 0 ${C.tinta}`, letterSpacing: -4 }}>{cuenta}</span>
      </div>
      {/* línea de tiempo 1497 → 1512 */}
      {frame >= linea ? (
        <div style={{ position: "absolute", left: 90, right: 90, top: 640 }}>
          <div style={{ position: "relative", height: 260 }}>
            <div style={{ position: "absolute", left: 40, top: 110, height: 18, width: `calc(${barra * 100}% - ${barra * 80}px)`, background: C.tinta, borderRadius: 9 }} />
            <div style={{ position: "absolute", left: 0, top: 70, width: 100, height: 100, borderRadius: 50, background: C.rojo, border: borde }} />
            <div style={{ position: "absolute", left: -20, top: 190, fontFamily: DISPLAY, fontWeight: 900, fontSize: 44, color: C.tinta, lineHeight: 1 }}>
              1497
              <div style={{ fontSize: 32, fontFamily: TEXTO, fontWeight: 700 }}>Melilla</div>
            </div>
            <div style={{ position: "absolute", right: 0, top: 70, width: 100, height: 100, borderRadius: 50, background: C.menta, border: borde, scale: String(pn) }} />
            <div style={{ position: "absolute", right: -20, top: 190, textAlign: "right", fontFamily: DISPLAY, fontWeight: 900, fontSize: 44, color: C.tinta, lineHeight: 1, opacity: Math.min(1, pn * 3) }}>
              1512
              <div style={{ fontSize: 32, fontFamily: TEXTO, fontWeight: 700 }}>Navarra</div>
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: -30, textAlign: "center", opacity: barra }}>
              <Pegatina fondo={C.acento} rot={-3} style={{ fontSize: 58 }}>
                +15 años antes
              </Pegatina>
            </div>
          </div>
        </div>
      ) : null}
      <Mascota x={780} y={1650} s={0.95} pose={pose} g={g} f={frame} sombrero="explorador" />
    </AbsoluteFill>
  );
};

const ED2: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = frame + esc("d2").from;
  const [num] = ev("num", "d2");
  const [podio] = ev("podio", "d2");
  const [edificios] = ev("edificios", "d2");
  const [dibujo] = ev("dibujo", "d2");
  const pose = poseEn(frame, fps, [
    [0, "idle"],
    [num, "presume"],
    [podio, "senalaI"],
    [edificios, "feliz"],
    [dibujo + 10, "piensa"],
  ]);
  const p1 = muelle(frame, podio, fps, 11, 220);
  const p2 = muelle(frame, podio + 8, fps, 9, 260);
  const fuera = ip(frame, [edificios - 4, edificios + 12], [0, 1]);
  const dib = (k: number) => ip(frame, [edificios + k * 8, edificios + k * 8 + 1.1 * fps], [0, 1], Easing.inOut(Easing.quad));
  const lapizT = interpolate(frame, [dibujo, dibujo + 1.6 * fps], [0, 1], clamp);
  const rotulo = muelle(frame, relP("d2b", 3, "d2") - 4, fps, 12, 220);
  return (
    <AbsoluteFill style={{ background: C.menta }}>
      <Puntos color="#4FD3B6" />
      <Numero n={2} en={num} color={C.oro} />
      {/* podio */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 530, display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 30, opacity: 1 - fuera, translate: `0 ${fuera * -300}px` }}>
        {[
          { n: "2º", c: "MELILLA", h: 240, col: C.oro, p: p2, sub: "¡en África!" },
          { n: "1º", c: "Barcelona", h: 320, col: C.blanco, p: p1, sub: "" },
        ].map((b) => (
          <div key={b.n} style={{ display: "flex", flexDirection: "column", alignItems: "center", scale: String(b.p), transformOrigin: "50% 100%" }}>
            <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: b.c === "MELILLA" ? 62 : 50, color: C.tinta, marginBottom: 10 }}>{b.c}</div>
            <div style={{ width: 300, height: b.h, background: b.col, border: borde, boxShadow: sombra, borderRadius: "20px 20px 0 0", display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 20 }}>
              <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 110, color: C.tinta }}>{b.n}</div>
              {b.sub ? <div style={{ fontFamily: TEXTO, fontWeight: 700, fontSize: 34, color: C.tinta }}>{b.sub}</div> : null}
            </div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", right: 50, top: 340, textAlign: "right", opacity: frame >= podio ? 1 - fuera : 0 }}>
        <Pegatina rot={2} style={{ fontSize: 46 }}>
          ciudades con más modernismo
        </Pegatina>
      </div>
      {/* fachadas que se dibujan */}
      {frame >= edificios
        ? [
            { x: 70, y: 420, w: 280, c: "#FFD6E0", v: 0 },
            { x: 395, y: 330, w: 300, c: "#FFF1C1", v: 2 },
            { x: 740, y: 440, w: 270, c: "#D7E9FF", v: 1 },
          ].map((f, k) => <Fachada key={k} x={f.x} y={f.y} w={f.w} p={dib(k)} color={f.c} variante={f.v} />)
        : null}
      {frame >= dibujo && lapizT < 1 ? (
        <div style={{ position: "absolute", left: 120 + lapizT * 760 + Math.sin(lapizT * 40) * 40, top: 540 + Math.cos(lapizT * 23) * 140, fontFamily: EMOJI, fontSize: 110, rotate: "-20deg" }}>✏️</div>
      ) : null}
      <div style={{ position: "absolute", left: 70, top: 840, scale: String(rotulo), transformOrigin: "0% 50%", opacity: Math.min(1, rotulo * 3) }}>
        <div style={{ background: C.tinta, color: C.blanco, borderRadius: 18, padding: "14px 26px 18px", border: `5px solid ${C.blanco}`, fontFamily: DISPLAY, fontWeight: 900, fontSize: 44 }}>Enrique Nieto</div>
        <div style={{ display: "inline-block", marginTop: 6, background: C.acento, color: C.tinta, borderRadius: 12, padding: "6px 18px 10px", fontFamily: TEXTO, fontWeight: 700, fontSize: 30, border: `4px solid ${C.tinta}` }}>arquitecto catalán</div>
      </div>
      <Mascota x={800} y={1650} s={0.95} pose={pose} g={g} f={frame} sombrero="boina" />
    </AbsoluteFill>
  );
};

const ED3: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = frame + esc("d3").from;
  const [num] = ev("num", "d3");
  const [baja] = ev("baja", "d3");
  const canones = ev("canon", "d3");
  const [soldado] = ev("soldado", "d3");
  const [ronquido] = ev("ronquido", "d3");
  const pose = poseEn(frame, fps, [
    [0, "idle"],
    [num, "presume"],
    [baja, "sorpresa"],
    [baja + 30, "senalaI"],
    [canones[0], "preocupa"],
    [soldado, "senalaI"],
    [ronquido, "feliz"],
  ]);
  const cam = ip(frame, [baja - 8, baja + 0.7 * fps], [0, 1], Easing.inOut(Easing.cubic));
  const sh = sacudida(frame, canones, fps, 26);
  const ps = muelle(frame, soldado, fps, 11, 220);
  const zzz = frame >= ronquido;
  const llama = 0.85 + 0.15 * Math.sin(frame * 0.9) * Math.sin(frame * 0.37);
  const bum = canones.map((c) => ({ c, p: interpolate(frame, [c, c + 0.5 * fps], [0, 1], clamp) }));
  return (
    <AbsoluteFill style={{ background: C.cueva, translate: `${sh.x}px ${sh.y}px`, overflow: "hidden" }}>
      <Numero n={3} en={num} color={C.menta} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 3200, translate: `0 ${cam * -1250}px` }}>
        {/* superficie */}
        <div style={{ position: "absolute", inset: "0 0 auto 0", height: 1300, background: `linear-gradient(${C.cielo}, #BDEBFF)` }} />
        <Fortaleza y={520} />
        {/* roca */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 1000, height: 2200, background: `linear-gradient(#A8703F, ${C.cueva} 45%)`, borderTop: borde }} />
        {/* galerías */}
        <svg viewBox="0 0 1080 1100" width={1080} height={1100} style={{ position: "absolute", left: 0, top: 1350 }}>
          <path d="M60 180 Q60 100 160 100 L920 100 Q1020 100 1020 180 L1020 420 L60 420 Z" fill="#1E110A" stroke={C.tinta} strokeWidth={8} />
          <path d="M140 560 Q140 480 240 480 L860 480 Q960 480 960 560 L960 820 L140 820 Z" fill="#1E110A" stroke={C.tinta} strokeWidth={8} />
          <path d="M520 420 L520 480 L600 480 L600 420 Z" fill="#1E110A" />
          {/* nichos */}
          {[160, 420, 680].map((x) => (
            <path key={x} d={`M${x} 820 L${x} 760 Q${x} 720 ${x + 40} 720 L${x + 240} 720 Q${x + 280} 720 ${x + 280} 760 L${x + 280} 820`} fill="#2D1A10" stroke="#5C3A24" strokeWidth={5} />
          ))}
        </svg>
        {/* antorchas */}
        {[
          [250, 1500],
          [830, 1500],
        ].map(([x, y]) => (
          <div key={x}>
            <div style={{ position: "absolute", left: x - 160, top: y - 160, width: 320, height: 320, borderRadius: 160, background: "radial-gradient(rgba(255,190,80,0.55), transparent 70%)", opacity: llama }} />
            <div style={{ position: "absolute", left: x - 8, top: y, width: 16, height: 60, background: "#6B4226", border: `4px solid ${C.tinta}` }} />
            <div style={{ position: "absolute", left: x - 18, top: y - 44, width: 36, height: 50, borderRadius: "50% 50% 45% 45%", background: C.oro, scale: `1 ${llama}`, transformOrigin: "50% 100%" }} />
          </div>
        ))}
        {/* soldado durmiendo en un nicho */}
        {frame >= soldado ? <Soldado x={410} y={1960} p={ps * 1.5} /> : null}
        {zzz
          ? [0, 1, 2].map((k) => {
              const t = ((frame - ronquido + k * 18) % 54) / 54;
              return (
                <div key={k} style={{ position: "absolute", left: 420 + t * 90, top: 1930 - t * 160, fontFamily: DISPLAY, fontWeight: 900, fontSize: 44 + t * 30, color: C.blanco, opacity: 1 - t }}>
                  Z
                </div>
              );
            })
          : null}
      </div>
      {/* cañonazos: polvo que cae del techo y «¡BUM!» */}
      {bum.map(({ c, p }) =>
        p > 0 && p < 1 ? (
          <div key={c}>
            {Array.from({ length: 14 }).map((_, i) => (
              <div key={i} style={{ position: "absolute", left: 80 + ((i * 137) % 920), top: 120 + p * (300 + (i % 4) * 120), width: 14, height: 14, borderRadius: 7, background: "#C9A27A", opacity: 1 - p }} />
            ))}
            <div style={{ position: "absolute", left: 260 + ((c * 53) % 400), top: 330, fontFamily: DISPLAY, fontWeight: 900, fontSize: 120, color: C.acento, WebkitTextStroke: `8px ${C.tinta}`, paintOrder: "stroke fill", scale: String(interpolate(p, [0, 0.2, 1], [0.4, 1.1, 1])), opacity: interpolate(p, [0, 0.1, 0.7, 1], [0, 1, 1, 0]), rotate: `${(c % 3) * 6 - 6}deg` }}>
              ¡BUM!
            </div>
          </div>
        ) : null,
      )}
      <div style={{ position: "absolute", left: 0, right: 0, top: 230, display: "flex", justifyContent: "center", opacity: ip(frame, [baja + 10, baja + 25], [0, 1]) }}>
        <Pegatina fondo={C.acento} rot={-2} style={{ fontSize: 48 }}>
          Cuevas del Conventico
        </Pegatina>
      </div>
      <Mascota x={820} y={1650} s={0.92} pose={pose} g={g} f={frame} sombrero="casco" />
    </AbsoluteFill>
  );
};

const EExtra: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = frame + esc("extra").from;
  const [transforma] = ev("transforma", "extra");
  const [toque] = ev("toque", "extra");
  const [nfc] = ev("nfc", "extra");
  const estrellas = ev("estrella", "extra");
  const [check] = ev("check", "extra");
  const inicioMovil = lin("nfc").from - esc("extra").from;
  const pose = poseEn(frame, fps, [
    [0, "idle"],
    [transforma - 4, "presume"],
    [toque, "saluda"],
    [inicioMovil, "senalaD"],
    [nfc, "sorpresa"],
    [nfc + 22, "feliz"],
    [check + 30, "presume"],
  ]);
  const pe = muelle(frame, transforma, fps, 9, 260);
  const giro = ip(frame, [transforma - 6, transforma + 18], [0, 360], Easing.inOut(Easing.cubic));
  const brilla = interpolate(frame, [transforma, transforma + 10, transforma + 40], [0, 1, 0.5], clamp);
  const movil = ip(frame, [inicioMovil, nfc], [0, 1], Easing.out(Easing.cubic));
  const ondas = interpolate(frame, [nfc, nfc + 0.6 * fps], [0, 1], clamp);
  const llenas = estrellas.map((e) => muelle(frame, e, fps, 9, 260));
  const pulsar = interpolate(frame, [check - 10, check - 4, check + 4], [1, 0.92, 1], clamp);
  const hecho = frame >= check ? 1 : 0;
  const chispas = Array.from({ length: 14 }).map((_, i) => ({ a: (i / 14) * Math.PI * 2, r: 260 + (i % 3) * 60 }));
  const pc = ip(frame, [transforma, transforma + 0.7 * fps], [0, 1], Easing.out(Easing.quad));
  const mx = interpolate(movil, [0, 1], [540, 300]);
  return (
    <AbsoluteFill style={{ background: C.azul }}>
      <Puntos color="#3C6BEA" />
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center", scale: String(pe), opacity: Math.min(1, pe * 3) }}>
        <Pegatina fondo={C.acento} rot={-5} style={{ fontSize: 96 }}>
          +1 EXTRA <span style={{ fontFamily: EMOJI }}>🎁</span>
        </Pegatina>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 360, textAlign: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 60, color: C.blanco, lineHeight: 1.05, opacity: ip(frame, [transforma + 10, transforma + 24], [0, 1]) }}>
        reseñas en Google
        <br />
        <span style={{ color: C.acento }}>con un solo toque</span>
      </div>
      {frame >= transforma && pc < 1
        ? chispas.map((c, i) => (
            <div key={i} style={{ position: "absolute", left: mx + Math.cos(c.a) * c.r * pc - 22, top: 1400 + Math.sin(c.a) * c.r * pc - 22, fontFamily: "DejaVu Sans", fontSize: 46, color: C.oro, opacity: 1 - pc, rotate: `${pc * 200}deg` }}>
              ★
            </div>
          ))
        : null}
      {ondas > 0 && ondas < 1
        ? [0, 0.3].map((d) => <div key={d} style={{ position: "absolute", left: mx - 300, top: 1350 - 300, width: 600, height: 600, borderRadius: 300, border: `12px solid ${C.oro}`, scale: String(interpolate(ondas, [d, 1], [0.3, 1.5], clamp)), opacity: interpolate(ondas, [d, d + 0.1, 1], [0, 1, 0], clamp) }} />)
        : null}
      <div style={{ position: "absolute", inset: 0, rotate: "0deg" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `rotateY(${giro}deg)`, transformOrigin: `${mx}px 1400px` }}>
          <Mascota x={mx} y={1660} s={0.95} pose={pose} g={g} f={frame} brilla={brilla} />
        </div>
      </div>
      {frame >= inicioMovil ? (
        <div style={{ position: "absolute", left: interpolate(movil, [0, 1], [1150, 400]), top: interpolate(movil, [0, 1], [1400, 640]), scale: "0.78", rotate: `${(1 - movil) * 25 - 6}deg`, transformOrigin: "50% 50%" }}>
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
  const g = frame + esc("cta").from;
  const [golpe] = ev("golpe", "cta");
  const [pregunta] = ev("pregunta", "cta");
  const palabras = timings.palabras.filter((p) => p.linea === "cta").map((p) => ({ ...p, f: p.from - esc("cta").from }));
  const cuando = (w: string) => palabras.find((p) => p.w.toLowerCase().startsWith(w))?.f ?? 0;
  const grupos = [cuando("seis"), cuando("once"), cuando("cuarenta"), cuando("veintis")];
  const marca = muelle(frame, golpe, fps, 10, 240);
  const tarjeta = muelle(frame, 6, fps, 12, 180);
  const pq = muelle(frame, pregunta, fps, 10, 240);
  const sh = sacudida(frame, [golpe], fps, 20);
  const pose = poseEn(frame, fps, [
    [0, "presume"],
    [grupos[0], "senalaI"],
    [pregunta, "saluda"],
  ]);
  return (
    <AbsoluteFill style={{ background: C.noche, translate: `${sh.x}px ${sh.y}px` }}>
      <Puntos color="#16308F" />
      <div style={{ position: "absolute", top: 170, left: 0, right: 0, display: "flex", justifyContent: "center", scale: String(interpolate(marca, [0, 1], [2.2, 1])), opacity: Math.min(1, marca * 3) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 116, color: C.tinta, background: C.acento, padding: "0 28px 10px", borderRadius: 26, border: borde, boxShadow: sombra }}>NFC</span>
          <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 116, color: C.blanco }}>Melilla</span>
        </div>
      </div>
      <div style={{ position: "absolute", left: 540 - 210, top: 370, width: 420, height: 420, borderRadius: 34, overflow: "hidden", border: `8px solid ${C.tinta}`, boxShadow: `14px 14px 0 ${C.tinta}`, scale: String(tarjeta), rotate: `${Math.sin(frame / 20) * 4}deg` }}>
        <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
      <div style={{ position: "absolute", top: 880, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ background: C.acento, border: borde, boxShadow: `14px 14px 0 ${C.tinta}`, borderRadius: 999, padding: "18px 40px 26px", display: "flex", gap: 20, fontFamily: DISPLAY, fontWeight: 900, fontSize: 80, color: C.tinta, whiteSpace: "nowrap" }}>
          <span>+34</span>
          {["603", "11", "45", "26"].map((n, i) => {
            const p = muelle(frame, grupos[i] - 3, fps, 10, 300);
            return (
              <span key={n} style={{ display: "inline-block", scale: String(p), opacity: Math.min(1, p * 3) }}>
                {n}
              </span>
            );
          })}
        </div>
      </div>
      <div style={{ position: "absolute", top: 1090, left: 60, width: 640, scale: String(pq), opacity: Math.min(1, pq * 3), transformOrigin: "100% 100%" }}>
        <div style={{ background: C.blanco, border: borde, borderRadius: "40px 40px 8px 40px", padding: "26px 32px 30px", fontFamily: DISPLAY, fontWeight: 900, fontSize: 56, lineHeight: 1.08, color: C.tinta, boxShadow: sombra }}>
          ¿Cuál de las 3 no sabías? <span style={{ fontFamily: EMOJI }}>👇</span>
          <div style={{ fontFamily: TEXTO, fontWeight: 700, fontSize: 36, color: C.azul, marginTop: 8 }}>Te leo en comentarios</div>
        </div>
      </div>
      <Mascota x={850} y={1640} s={0.85} pose={pose} g={g} f={frame} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ subtítulos karaoke palabra a palabra
type Pal = { w: string; from: number; to: number; linea: string };
const SIN_SUBS = new Set(["gancho", "cta", "pregunta"]);
const paginas = (() => {
  // «mil cuatrocientos noventa y siete» se muestra como «1497»
  const lista: Pal[] = [];
  const todas = timings.palabras as Pal[];
  for (let i = 0; i < todas.length; i++) {
    const p = todas[i];
    if (SIN_SUBS.has(p.linea)) continue;
    if (p.linea === "d1a" && p.w === "mil") {
      const fin = todas[i + 4];
      lista.push({ w: "1497.", from: p.from, to: fin.to, linea: p.linea });
      i += 4;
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

const Karaoke: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const idx = paginas.findIndex((pg, i) => frame >= pg[0].from - 2 && frame < (paginas[i + 1]?.[0].from ?? pg[pg.length - 1].to + 20) - 2);
  if (idx < 0) return null;
  const pg = paginas[idx];
  if (frame > pg[pg.length - 1].to + 24) return null;
  return (
    <div style={{ position: "absolute", top: 1000, left: 60, right: 60, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0 20px" }}>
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
              fontSize: 78,
              lineHeight: 1.12,
              color: activa ? C.tinta : C.blanco,
              background: activa ? C.acento : "transparent",
              padding: "0 14px 6px",
              borderRadius: 16,
              WebkitTextStroke: activa ? "0" : `12px ${C.tinta}`,
              paintOrder: "stroke fill",
              scale: String(interpolate(s, [0, 1], [0.5, 1]) * (activa ? 1.06 : 1)),
              opacity: frame >= p.from - 2 ? 1 : 0,
              rotate: activa ? "-2deg" : "0deg",
            }}
          >
            {p.w.replace(/[.,:]$/, "")}
          </span>
        );
      })}
    </div>
  );
};

/** Transición de iris: la escena nueva se abre en un círculo sobre la anterior. */
const Iris: React.FC<{ children: React.ReactNode; cx: number; cy: number }> = ({ children, cx, cy }) => {
  const frame = useCurrentFrame();
  const r = ip(frame, [0, 12], [0, 2300], Easing.in(Easing.quad));
  return <AbsoluteFill style={{ clipPath: frame < 12 ? `circle(${r}px at ${cx}px ${cy}px)` : undefined }}>{children}</AbsoluteFill>;
};

const ESCENAS: Record<string, React.FC> = { gancho: EGancho, d1: ED1, d2: ED2, d3: ED3, extra: EExtra, cta: ECta };
const SOLAPE = 14;

export const Melilla: React.FC = () => (
  <AbsoluteFill style={{ background: C.tinta }}>
    {timings.escenas.map((e, i) => {
      const Esc = ESCENAS[e.id];
      const ultima = i === timings.escenas.length - 1;
      return (
        <Sequence key={e.id} from={e.from} durationInFrames={e.dur + (ultima ? 0 : SOLAPE)} name={e.id}>
          {i === 0 ? (
            <Esc />
          ) : (
            <Iris cx={i % 2 ? 800 : 280} cy={1300}>
              <Esc />
            </Iris>
          )}
        </Sequence>
      );
    })}
    <Karaoke />
    <Audio src={staticFile("mezcla_melilla.wav")} />
  </AbsoluteFill>
);
