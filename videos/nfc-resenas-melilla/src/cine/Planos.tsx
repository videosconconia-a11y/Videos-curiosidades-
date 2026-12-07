import { PerspectiveCamera } from "@react-three/drei";
import { ThreeCanvas } from "@remotion/three";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, Easing, Img, getStaticFiles, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import timings from "../timings_cine.json";
import { gsap, SplitText, useGsap } from "../useGsap";
import { Estrella3D, Estudio, Movil3D, ORO3D, Tarjeta3D, useEstrellaGeo } from "./Objetos";
import { clamp, Destello, Flash, FUENTE, ORO } from "./Post";

type V3 = [number, number, number];
const esc = (id: string) => timings.escenas.find((e) => e.id === id)!;
const TELEFONO = "+34 603 11 45 26";

// ------------------------------------------------------------------ utilidades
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
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const suave = Easing.bezier(0.45, 0, 0.2, 1);
const ip = (f: number, i: number[], o: number[], e: (t: number) => number = suave) => interpolate(f, i, o, { ...clamp, easing: e });

const Camara: React.FC<{ pos: V3; mira: V3; fov?: number; roll?: number }> = ({ pos, mira, fov = 30, roll = 0 }) => {
  const ref = useRef<THREE.PerspectiveCamera>(null);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.position.set(...pos);
    c.up.set(Math.sin(roll), Math.cos(roll), 0);
    c.lookAt(...mira);
    c.fov = fov;
    c.updateProjectionMatrix();
  });
  return <PerspectiveCamera ref={ref} makeDefault position={pos} fov={fov} near={0.05} far={200} />;
};

const Lienzo: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} gl={{ antialias: true, alpha: true }} style={{ position: "absolute", inset: 0 }}>
      {children}
    </ThreeCanvas>
  );
};

const Halo: React.FC<{ x: number; y: number; r: number; color: string; o?: number }> = ({ x, y, r, color, o = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: x - r,
      top: y - r,
      width: r * 2,
      height: r * 2,
      borderRadius: "50%",
      background: `radial-gradient(circle, ${color} 0%, transparent 70%)`,
      opacity: o,
      mixBlendMode: "screen",
    }}
  />
);

const Kicker: React.FC<{ className?: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ className, children, style }) => (
  <div className={className} style={{ fontFamily: FUENTE, fontWeight: 600, fontSize: 34, letterSpacing: "0.42em", color: "rgba(255,255,255,0.8)", textAlign: "center", ...style }}>
    {children}
  </div>
);

const Grande: React.FC<{ className?: string; children: React.ReactNode; size?: number; style?: React.CSSProperties }> = ({ className, children, size = 128, style }) => (
  <div
    className={className}
    style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: size, lineHeight: 0.98, letterSpacing: -3, color: "white", textAlign: "center", textShadow: "0 10px 40px rgba(0,0,0,0.6)", ...style }}
  >
    {children}
  </div>
);

// ================================================================== 1. SE ESCAPAN
const EstrellasQueHuyen: React.FC<{ n: number; seed: number; dur: number; destino: V3; spread?: number }> = ({ n, seed, dur, destino, spread = 1 }) => {
  const frame = useCurrentFrame();
  const geo = useEstrellaGeo();
  const datos = useMemo(() => {
    const r = rnd(seed);
    return Array.from({ length: n }).map(() => ({
      ini: [(r() - 0.5) * 2.8 * spread, -1.5 + r() * 1.9, 1.2 + r() * 2.5] as V3,
      fin: [destino[0] + (r() - 0.5) * 1.2, destino[1] + (r() - 0.5) * 0.8, destino[2] - r() * 2] as V3,
      delay: r() * dur * 0.18,
      giro: (r() - 0.5) * 0.12,
      fase: r() * 6,
      esc: 0.22 + r() * 0.22,
    }));
  }, [n, seed, dur, destino, spread]);
  return (
    <>
      {datos.map((d, i) => {
        const t = interpolate(frame - d.delay, [0, dur * 0.75], [0, 1], { ...clamp, easing: Easing.bezier(0.55, 0, 0.75, 0.6) });
        const p = lerp3(d.ini, d.fin, t);
        p[1] += Math.sin(frame / 14 + d.fase) * 0.08 * (1 - t);
        const s = d.esc * (1 - t * 0.6) * interpolate(frame - d.delay, [0, 4], [0, 1], clamp);
        return (
          <Estrella3D
            key={i}
            geo={geo}
            position={p}
            rotation={[0.3, frame * d.giro + d.fase, Math.sin(frame / 30 + d.fase) * 0.4]}
            scale={s}
            glow={lerp(0.9, 0.15, t)}
          />
        );
      })}
    </>
  );
};

export const PlanoEscapan: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const ref = useGsap((tl) => {
    const s = SplitText.create(".huyen", { type: "chars" });
    tl.from(".kick", { opacity: 0, letterSpacing: "0.9em", duration: 1.0, ease: "power2.out" }, 0.1)
      .from(s.chars, { opacity: 0, y: 60, stagger: 0.035, duration: 0.5, ease: "power3.out" }, 0.45)
      .to(s.chars, {
        y: () => gsap.utils.random(-260, -120),
        x: () => gsap.utils.random(-40, 40),
        rotation: () => gsap.utils.random(-30, 30),
        opacity: 0,
        filter: "blur(14px)",
        stagger: { each: 0.05, from: "random" },
        duration: 1.1,
        ease: "power2.in",
      }, 2.2);
  });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 28%, #1a2c6e 0%, #070d26 45%, #02040b 100%)" }}>
      <Halo x={540} y={520} r={420} color="rgba(255,200,90,0.28)" o={ip(frame, [0, 40], [0, 1])} />
      <Lienzo>
        <Camara pos={[0, ip(frame, [0, durationInFrames], [-0.3, 0.1]), ip(frame, [0, durationInFrames], [7, 6])]} mira={[0, 0.6, -4]} fov={38} />
        <Estudio />
        <fog attach="fog" args={["#070d26", 6, 16]} />
        <EstrellasQueHuyen n={16} seed={7} dur={durationInFrames} destino={[0, 3.2, -9]} />
      </Lienzo>
      <AbsoluteFill ref={ref} style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 330 }}>
        <Kicker className="kick">CADA DÍA</Kicker>
        <Grande className="huyen" size={140} style={{ marginTop: 26 }}>
          SE ESCAPAN
        </Grande>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ================================================================== 2. LA PUERTA
export const PlanoPuerta: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const geo = useEstrellaGeo();
  // silueta del cliente que sale por la puerta
  const camina = ip(frame, [0, durationInFrames * 0.85], [0, 1], Easing.linear);
  const cz = lerp(1.2, -4.6, camina);
  const paso = Math.sin(frame / 4.2) * 0.04;
  const ref = useGsap((tl) => {
    tl.from(".cuenta", { opacity: 0, y: 40, duration: 0.5 }, 1.1)
      .to(".num", { scrambleText: { text: "0", chars: "0123456789", speed: 0.4 }, duration: 0.6 }, 1.3)
      .to(".cuenta", { opacity: 0.35, duration: 0.08, yoyo: true, repeat: 5 }, 2.2);
  });
  return (
    <AbsoluteFill style={{ background: "#050812" }}>
      <Lienzo>
        <Camara pos={[ip(frame, [0, durationInFrames], [0.7, -0.2]), 1.2, ip(frame, [0, durationInFrames], [5.4, 4.6])]} mira={[0, 1.4, -4]} fov={44} />
        <ambientLight intensity={0.12} color="#ffcf9a" />
        {/* lámpara colgante del local */}
        <pointLight position={[0, 3.0, 0.6]} intensity={16} color="#ffb766" distance={9} decay={1.4} />
        <mesh position={[0, 3.05, 0.6]}>
          <sphereGeometry args={[0.12, 24, 24]} />
          <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
        </mesh>
        <pointLight position={[0, 2.2, -5]} intensity={10} color="#6f9bff" distance={6} />
        {/* suelo de madera */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]}>
          <planeGeometry args={[14, 14]} />
          <meshStandardMaterial color="#5a3a22" roughness={0.45} metalness={0.1} />
        </mesh>
        {/* pared con el hueco de la puerta */}
        {[
          [-2.35, 2, 3.5, 4],
          [2.35, 2, 3.5, 4],
          [0, 3.55, 1.2, 0.9],
        ].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, -4]}>
            <boxGeometry args={[w, h, 0.2]} />
            <meshStandardMaterial color="#4a3326" roughness={0.85} />
          </mesh>
        ))}
        {/* marco de la puerta */}
        {[
          [-0.64, 1.55, 0.08, 3.1],
          [0.64, 1.55, 0.08, 3.1],
          [0, 3.1, 1.36, 0.08],
        ].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, -3.88]}>
            <boxGeometry args={[w, h, 0.12]} />
            <meshStandardMaterial color="#2b1a10" roughness={0.6} />
          </mesh>
        ))}
        {/* la noche de Melilla al otro lado: cielo, farolas y luces lejanas */}
        <mesh position={[0, 2.2, -6.5]}>
          <planeGeometry args={[6, 5]} />
          <meshBasicMaterial color="#13296b" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.5, -6.45]}>
          <planeGeometry args={[6, 1.4]} />
          <meshBasicMaterial color="#0a1230" toneMapped={false} />
        </mesh>
        {[[-0.35, 1.25], [0.1, 1.05], [0.42, 1.35], [-0.1, 1.5], [0.3, 0.95]].map(([x, y], i) => (
          <mesh key={i} position={[x, y, -6.4]}>
            <circleGeometry args={[0.035, 12]} />
            <meshBasicMaterial color="#ffd38a" toneMapped={false} />
          </mesh>
        ))}
        <mesh position={[0.2, 2.75, -6.4]}>
          <circleGeometry args={[0.16, 32]} />
          <meshBasicMaterial color="#f4f1e0" toneMapped={false} />
        </mesh>
        {/* cliente */}
        <group position={[0.15, 0, cz]}>
          <mesh position={[0, 0.85 + paso, 0]}>
            <capsuleGeometry args={[0.24, 0.95, 8, 16]} />
            <meshStandardMaterial color="#07070a" roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.78 + paso, 0]}>
            <sphereGeometry args={[0.17, 24, 24]} />
            <meshStandardMaterial color="#07070a" roughness={0.8} />
          </mesh>
        </group>
        {/* sus cinco estrellas se van con él */}
        {[0, 1, 2, 3, 4].map((i) => {
          const d = i * 0.12 * fps;
          const t = ip(frame - d, [0, durationInFrames * 0.95], [0, 1], Easing.linear);
          const z = lerp(2.2, -6, t);
          const o = interpolate(z, [-5.5, -4.2], [0, 1], clamp);
          return (
            <Estrella3D
              key={i}
              geo={geo}
              position={[0.15 + Math.sin(frame / 10 + i * 1.3) * 0.35, 2.3 + Math.cos(frame / 12 + i) * 0.18 + i * 0.05, z - 0.3 - i * 0.18]}
              rotation={[0.2, frame * 0.08 + i, 0]}
              scale={0.16 * o}
              glow={1.2}
            />
          );
        })}
      </Lienzo>
      <AbsoluteFill ref={ref} style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 300 }}>
        <div
          className="cuenta"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "18px 34px",
            borderRadius: 24,
            background: "rgba(10,14,30,0.72)",
            border: "2px solid rgba(255,255,255,0.15)",
            fontFamily: FUENTE,
            color: "white",
          }}
        >
          <span style={{ fontSize: 34, fontWeight: 600, opacity: 0.8 }}>Reseñas nuevas hoy</span>
          <span className="num" style={{ fontSize: 64, fontWeight: 900, color: "#ff5a6a" }}>
            12
          </span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ================================================================== 3. HASTA HOY.
export const PlanoHastaHoy: React.FC = () => {
  const frame = useCurrentFrame();
  const hit = timings.cues.hit_hoy - esc("hastahoy").from;
  const ref = useGsap((tl) => {
    const s = SplitText.create(".hoy", { type: "chars" });
    tl.set(".hoy", { opacity: 0 }, 0)
      .set(".hoy", { opacity: 1 }, hit / 30)
      .from(s.chars, { opacity: 0, scale: 1.6, filter: "blur(18px)", stagger: 0.03, duration: 0.35, ease: "expo.out" }, hit / 30)
      .from(".linea", { scaleX: 0, duration: 0.6, ease: "expo.out" }, hit / 30 + 0.1)
      .to(".hoy", { letterSpacing: "0.02em", duration: 1.4, ease: "none" }, hit / 30);
  });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill ref={ref} style={{ justifyContent: "center", alignItems: "center", gap: 30, paddingBottom: 180 }}>
        <Grande className="hoy" size={150} style={{ letterSpacing: "-0.04em" }}>
          HASTA HOY.
        </Grande>
        <div className="linea" style={{ width: 520, height: 6, background: ORO, borderRadius: 4, boxShadow: `0 0 30px ${ORO}` }} />
      </AbsoluteFill>
      <Destello y={808} desde={hit} dur={26} color="255,200,90" />
      <Flash en={hit} dur={7} max={0.85} />
      <div style={{ display: "none" }}>{frame}</div>
    </AbsoluteFill>
  );
};

// ================================================================== 4. PRESENTAMOS
export const PlanoPresenta: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const ang = ip(frame, [0, durationInFrames * 0.8], [1.35, -0.12], Easing.bezier(0.2, 0.6, 0.2, 1));
  const r = ip(frame, [0, durationInFrames], [8.4, 10.8]);
  const luz = ip(frame, [0, durationInFrames], [-7, 7], Easing.linear);
  const aparece = ip(frame, [0, 18], [0, 1]);
  const ref = useGsap((tl) => {
    const s = SplitText.create(".nombre", { type: "chars" });
    tl.from(".pre", { opacity: 0, letterSpacing: "1em", duration: 1.2, ease: "power3.out" }, 0.2)
      .from(s.chars, { opacity: 0, y: 30, filter: "blur(10px)", stagger: 0.025, duration: 0.6, ease: "power3.out" }, 0.75)
      .from(".sub", { opacity: 0, y: 20, duration: 0.6 }, 1.4);
  });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, #14286b 0%, #060b22 50%, #010208 100%)" }}>
      <Halo x={540} y={900} r={560} color="rgba(60,110,255,0.35)" o={aparece} />
      <Lienzo>
        <Camara pos={[Math.sin(ang) * r, 0.5, Math.cos(ang) * r]} mira={[0, -0.4, 0]} fov={30} />
        <Estudio />
        <spotLight position={[luz, 2.5, 4]} angle={0.35} penumbra={0.8} intensity={120} color="#ffffff" />
        <group position={[0, -0.25, 0]} rotation={[0.05, 0, 0]} scale={aparece}>
          <Tarjeta3D />
        </group>
      </Lienzo>
      <Destello y={900} desde={Math.round(durationInFrames * 0.45)} dur={30} />
      <AbsoluteFill ref={ref} style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 215 }}>
        <Kicker className="pre">PRESENTAMOS</Kicker>
        <Grande className="nombre" size={108} style={{ marginTop: 26, letterSpacing: -2 }}>
          TARJETA NFC
        </Grande>
        <div className="sub" style={{ fontFamily: FUENTE, fontWeight: 300, fontSize: 64, color: ORO, marginTop: 8, letterSpacing: "0.08em" }}>
          de reseñas
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ================================================================== 5. EL TOQUE
const RANURAS: V3[] = [-0.448, -0.224, -0.002, 0.222, 0.446].map((x) => [x, -0.21, 0.1] as V3);

export const PlanoToque: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const geo = useEstrellaGeo();
  const T = timings.cues.tap - esc("toque").from; // fotograma del contacto
  const contacto: V3 = [0, -0.1, 0.45];

  // móvil: baja hasta la tarjeta, toca, y sube girando hacia cámara
  const baja = ip(frame, [0, T], [0, 1], Easing.bezier(0.5, 0, 0.3, 1));
  const sube = ip(frame, [T + 6, T + 34], [0, 1], Easing.bezier(0.3, 0, 0.1, 1));
  const posAire: V3 = [1.4, 4.6, 1.2];
  const posToque: V3 = [contacto[0], contacto[1] + 0.2, contacto[2] + 0.12];
  const posFinal: V3 = [0, 1.05, 2.6];
  const pm = sube > 0 ? lerp3(posToque, posFinal, sube) : lerp3(posAire, posToque, baja);
  const rotM: V3 = sube > 0 ? lerp3([-0.3, 0, 0], [0, 0, 0], sube) : lerp3([-0.9, 0.5, -0.4], [-0.3, 0, 0], baja);

  // cámara: plano 3/4 bajo -> se acerca a la pantalla
  const cam0: V3 = [2.4, 1.2, 6.4];
  const cam1: V3 = [0.25, 0.45, 12.2];
  const cp = lerp3(cam0, cam1, ip(frame, [T, T + 40], [0, 1]));
  const mira = lerp3([0, 0, 0], [0, 0.15, 2.6], ip(frame, [T + 6, T + 40], [0, 1]));
  const pantalla = frame < T ? "pantallas/bloqueo.png" : "pantallas/resena.png";
  const brillo = frame < T ? 1 : interpolate(frame, [T, T + 6], [1.6, 0.92], clamp);
  const onda = interpolate(frame, [T, T + 22], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #10215c 0%, #050a1f 55%, #010208 100%)" }}>
      <Halo x={540} y={960} r={520} color="rgba(255,195,80,0.4)" o={interpolate(frame, [T, T + 4, T + 40], [0, 1, 0.25], clamp)} />
      <Lienzo>
        <Camara pos={cp} mira={mira} fov={32} />
        <Estudio calido={1 + interpolate(frame, [T, T + 3, T + 25], [0, 2.5, 0.5], clamp)} />
        <group rotation={[-0.38, 0.15, 0]} position={[0, -0.6, 0]}>
          <Tarjeta3D />
        </group>
        <group position={pm} rotation={rotM}>
          <Movil3D pantalla={pantalla} brillo={brillo} />
          {/* las estrellas que se habían escapado vuelven y aterrizan en su sitio */}
          {RANURAS.map((slot, i) => {
            const lleg = T + 14 + i * 0.16 * fps;
            const t = ip(frame, [lleg - 18, lleg], [0, 1], Easing.bezier(0.3, 0, 0.2, 1));
            const a = (i / 5) * Math.PI * 2 + 0.6;
            const desde: V3 = [Math.cos(a) * 3.2, Math.sin(a) * 3.2 + 1, 2.4];
            const p = lerp3(desde, slot, t);
            const pulso = interpolate(frame, [lleg, lleg + 3, lleg + 14], [0.5, 2.4, 0.55], clamp);
            return (
              <Estrella3D
                key={i}
                geo={geo}
                position={p}
                rotation={[0, (1 - t) * 9 + (frame > lleg ? 0 : 0), 0]}
                scale={frame < lleg - 18 ? 0 : lerp(0.4, 0.165, t)}
                glow={pulso}
              />
            );
          })}
        </group>
      </Lienzo>
      {/* onda expansiva del contacto NFC */}
      {onda > 0 && onda < 1 ? (
        <>
          {[0, 0.25, 0.5].map((d) => {
            const o = interpolate(onda, [d, d + 0.1, 1], [0, 0.9, 0], clamp);
            const s = interpolate(onda, [d, 1], [0.1, 2.4], clamp);
            return (
              <div
                key={d}
                style={{ position: "absolute", left: 540 - 260, top: 1010 - 260, width: 520, height: 520, borderRadius: "50%", border: `10px solid ${ORO}`, opacity: o, scale: String(s), boxShadow: `0 0 40px ${ORO}` }}
              />
            );
          })}
        </>
      ) : null}
      <Destello y={1010} desde={T} dur={20} color="255,200,90" ancho={2000} />
      <Flash en={T} dur={6} max={0.55} />
    </AbsoluteFill>
  );
};

// ================================================================== 6. SIN APPS / SIN CÓDIGOS / SIN ESPERAS
const TOMAS: { pos: V3; mira: V3; fov: number; roll: number; palabra: string }[] = [
  { pos: [-0.9, -0.55, 2.3], mira: [-0.2, -0.55, 0], fov: 26, roll: -0.08, palabra: "SIN APPS" },
  { pos: [3.6, 0.3, 0.9], mira: [0, 0, 0], fov: 22, roll: 0.12, palabra: "SIN CÓDIGOS" },
  { pos: [0, 5.5, 2.2], mira: [0, 0, 0], fov: 30, roll: 0, palabra: "SIN ESPERAS" },
];

export const PlanoSin: React.FC = () => {
  const frame = useCurrentFrame();
  const base = esc("sin").from;
  const g = timings.cues.golpes_sin.map((x) => x - base);
  const k = frame < g[1] ? 0 : frame < g[2] ? 1 : 2;
  const ini = k === 0 ? 0 : g[k];
  const local = frame - ini;
  const tm = TOMAS[k];
  const deriva = local * 0.012;
  const pos: V3 = [tm.pos[0] + deriva * (k === 1 ? -0.5 : 0.4), tm.pos[1], tm.pos[2] - deriva * 0.6];
  const golpe = Math.max(0, frame - (k === 0 ? g[0] : g[k]));
  const s = interpolate(golpe, [0, 7], [1.9, 1], { ...clamp, easing: Easing.out(Easing.exp) });
  const o = interpolate(golpe, [0, 3], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: k === 1 ? "radial-gradient(circle at 70% 40%, #2a1a05, #050505 70%)" : "radial-gradient(circle at 40% 40%, #0f2160, #020410 70%)" }}>
      <Lienzo>
        <Camara pos={pos} mira={tm.mira} fov={tm.fov} roll={tm.roll} />
        <Estudio calido={k === 1 ? 2.2 : 1} />
        <group rotation={[k === 2 ? -0.2 : 0, local * (k === 2 ? 0.02 : 0.004), 0]}>
          <Tarjeta3D />
        </group>
      </Lienzo>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingBottom: k === 2 ? 0 : 640 }}>
        <Grande size={150} style={{ scale: String(s), opacity: o, color: k === 0 ? "#0a1440" : k === 2 ? ORO : "white", letterSpacing: -4, textShadow: k === 0 ? "0 4px 24px rgba(255,255,255,0.6)" : "0 8px 34px rgba(0,0,0,0.85)" }}>
          {tm.palabra}
        </Grande>
      </AbsoluteFill>
      {g.map((x, i) => (
        <Flash key={i} en={x} dur={4} max={0.35} />
      ))}
    </AbsoluteFill>
  );
};

// ================================================================== 7. MELILLA
const FOTO_MELILLA = "fotos/melilla-la-vieja.jpg";

export const PlanoMelilla: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const hayFoto = getStaticFiles().some((f) => f.name === FOTO_MELILLA);
  const par = (v: number) => interpolate(frame, [0, durationInFrames], [0, v], clamp);
  const haz = Math.sin(frame / 18) * 22 - 10;
  const ref = useGsap((tl) => {
    const s = SplitText.create(".mel", { type: "chars" });
    tl.from(s.chars, { opacity: 0, y: 80, rotationX: -90, stagger: 0.06, duration: 0.7, ease: "back.out(1.7)" }, 0.15)
      .from(".mel", { letterSpacing: "0.35em", duration: 2.6, ease: "power2.out" }, 0.15)
      .from(".usos span", { opacity: 0, y: 24, stagger: 0.18, duration: 0.45 }, 0.9)
      .from(".trazo", { drawSVG: 0, duration: 1.4, ease: "power2.inOut", stagger: 0.1 }, 0);
  });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {hayFoto ? (
        <Img src={staticFile(FOTO_MELILLA)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", scale: String(1.15 - par(0.1)) }} />
      ) : (
        <>
          {/* cielo de atardecer */}
          <AbsoluteFill style={{ background: "linear-gradient(180deg, #0b1440 0%, #3b2a7a 30%, #c2507a 52%, #ff9a4a 64%, #ffd27a 70%, #0b1a3e 71%, #050b20 100%)" }} />
          <div style={{ position: "absolute", left: 540 - 170, top: 1180 - 170 + par(40), width: 340, height: 340, borderRadius: "50%", background: "radial-gradient(circle, #fff3c4 0%, #ffcf6b 45%, rgba(255,160,70,0) 70%)" }} />
          {/* reflejo en el mar */}
          {Array.from({ length: 16 }).map((_, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 540 - (160 - i * 7) + Math.sin(frame / 6 + i) * 14,
                top: 1370 + i * 26,
                width: (160 - i * 7) * 2,
                height: 5,
                borderRadius: 4,
                background: "#ffcf6b",
                opacity: 0.55 - i * 0.03,
              }}
            />
          ))}
        </>
      )}
      {/* silueta de Melilla la Vieja con el faro (dibujada sobre el horizonte) */}
      <svg width={1080} height={620} viewBox="0 0 1080 620" style={{ position: "absolute", left: par(-30), top: 790 }}>
        <defs>
          <linearGradient id="hz" x1="0" x2="1">
            <stop offset="0" stopColor="#fff4c8" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff4c8" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g style={{ transform: `rotate(${haz}deg)`, transformOrigin: "640px 215px" }}>
          <path d="M640 215 L1100 120 L1100 300 Z" fill="url(#hz)" />
        </g>
        <path
          d="M0 560 C80 520 150 470 210 455 L215 395 L238 395 L238 372 L262 372 L262 395 L288 395 L288 372 L312 372 L312 395 L336 395 L336 372 L360 372 L360 395 L470 395 L470 340 L492 340 L492 318 L516 318 L516 340 L540 340 L540 395 L610 395 L622 240 L658 240 L670 395 L760 395 C820 420 880 470 950 505 L1080 545 C900 560 700 572 520 575 C300 578 120 572 0 566 Z"
          fill="#060912"
        />
        <path d="M614 240 L666 240 L666 216 L614 216 Z M624 216 L640 194 L656 216" fill="#060912" />
        <circle cx={640} cy={228} r={9} fill="#fff6c8" />
        <path className="trazo" d="M0 560 C80 520 150 470 210 455 L215 395 L470 395 L470 340 L540 340 L540 395 L610 395 L622 240 L658 240 L670 395 L760 395 C820 420 880 470 950 505 L1080 530" stroke={ORO} strokeWidth={3} fill="none" opacity={0.85} />
      </svg>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(2,4,12,0.55) 0%, rgba(2,4,12,0) 35%)" }} />
      <AbsoluteFill ref={ref} style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 270, perspective: 800 }}>
        <Kicker style={{ color: "rgba(255,255,255,0.85)" }}>HECHA PARA</Kicker>
        <Grande
          className="mel"
          size={150}
          style={{
            marginTop: 20,
            letterSpacing: "0.06em",
            color: "#ffd25e",
            textShadow: "0 0 40px rgba(255,170,60,0.55), 0 10px 30px rgba(0,0,0,0.6)",
          }}
        >
          MELILLA
        </Grande>
        <div className="usos" style={{ marginTop: 30, display: "flex", gap: 18, fontFamily: FUENTE, fontWeight: 600, fontSize: 36, color: "white" }}>
          <span>Bares</span>
          <span style={{ color: ORO }}>·</span>
          <span>Tiendas</span>
          <span style={{ color: ORO }}>·</span>
          <span>Restaurantes</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ================================================================== 8. UN TOQUE. CINCO ESTRELLAS.
export const PlanoLema: React.FC = () => {
  const frame = useCurrentFrame();
  const geo = useEstrellaGeo();
  const base = esc("lema").from;
  const [g1, g2] = timings.cues.golpes_lema.map((x) => x - base);
  const a1 = interpolate(frame - g1, [0, 6], [0, 1], clamp);
  const a2 = interpolate(frame - g2, [0, 6], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 60%, #0d1c52 0%, #02040d 65%)" }}>
      <Halo x={540} y={1000} r={500} color="rgba(255,190,60,0.35)" o={a2} />
      <Lienzo>
        <Camara pos={[0, 0, 9]} mira={[0, 0, 0]} fov={30} />
        <Estudio calido={2} />
        {[0, 1, 2, 3, 4].map((i) => {
          const t = interpolate(frame - g2 - i * 3, [0, 10], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2.2)) });
          const a = Math.PI * (0.85 - i * 0.175);
          return (
            <Estrella3D
              key={i}
              geo={geo}
              position={[Math.cos(a) * 1.08, Math.sin(a) * 0.42 - 0.3, 0]}
              rotation={[0.15, (1 - t) * 6 + Math.sin(frame / 20 + i) * 0.25, 0]}
              scale={0.46 * t}
              glow={0.7}
            />
          );
        })}
      </Lienzo>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 360 }}>
        <Grande size={150} style={{ opacity: a1, scale: String(interpolate(frame - g1, [0, 8], [1.25, 1], { ...clamp, easing: Easing.out(Easing.exp) })) }}>
          UN TOQUE.
        </Grande>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 1130 }}>
        <Grande size={104} style={{ opacity: a2, color: ORO, letterSpacing: -1, scale: String(interpolate(frame - g2, [0, 8], [1.25, 1], { ...clamp, easing: Easing.out(Easing.exp) })) }}>
          CINCO ESTRELLAS.
        </Grande>
      </AbsoluteFill>
      <Flash en={g1} dur={5} max={0.4} />
      <Flash en={g2} dur={6} max={0.5} color="#ffe6a8" />
    </AbsoluteFill>
  );
};

// ================================================================== 9. PIDE LA TUYA
export const PlanoCta: React.FC = () => {
  const frame = useCurrentFrame();
  const geo = useEstrellaGeo();
  const ref = useGsap((tl) => {
    const s = SplitText.create(".pide", { type: "words,chars" });
    tl.from(s.chars, { opacity: 0, y: 50, stagger: 0.03, duration: 0.5, ease: "power3.out" }, 0.1)
      .from(".pill", { scaleX: 0, opacity: 0, duration: 0.6, ease: "expo.out" }, 0.6)
      .to(".tel", { scrambleText: { text: TELEFONO, chars: "0123456789", revealDelay: 0.25, speed: 0.6 }, duration: 1.7 }, 0.65)
      .from(".marca", { opacity: 0, y: 20, duration: 0.6 }, 1.4)
      .from(".coment", { opacity: 0, y: 20, duration: 0.6 }, 3.3);
  });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 48%, #18307a 0%, #060c26 50%, #010208 100%)" }}>
      <Halo x={540} y={880} r={520} color="rgba(70,120,255,0.35)" />
      <Lienzo>
        <Camara pos={[0, 0.25, 10.5]} mira={[0, 0.25, 0]} fov={30} />
        <Estudio calido={1.4} />
        <group position={[0, 0.55, 0]} rotation={[0.06, Math.sin(frame / 45) * 0.38, Math.sin(frame / 60) * 0.03]}>
          <Tarjeta3D />
        </group>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = frame / 40 + (i / 5) * Math.PI * 2;
          return (
            <Estrella3D
              key={i}
              geo={geo}
              position={[Math.cos(a) * 1.85, 0.55 + Math.sin(a) * 0.35, Math.sin(a) * 1.2]}
              rotation={[0.2, a * 2, 0]}
              scale={0.24}
              glow={0.8}
            />
          );
        })}
      </Lienzo>
      <AbsoluteFill ref={ref} style={{ alignItems: "center" }}>
        <div style={{ position: "absolute", top: 240, left: 0, right: 0 }}>
          <Grande className="pide" size={118}>
            PIDE LA TUYA
          </Grande>
        </div>
        <div style={{ position: "absolute", top: 1215, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
          <div className="pill" style={{ background: `linear-gradient(180deg, #ffe08a, ${ORO})`, borderRadius: 999, padding: "22px 46px", boxShadow: "0 18px 60px rgba(255,197,49,0.45)" }}>
            <span className="tel" style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: 78, color: "#0a1440", letterSpacing: -1, whiteSpace: "nowrap" }}>
              {TELEFONO}
            </span>
          </div>
          <div className="marca" style={{ fontFamily: FUENTE, fontWeight: 600, fontSize: 36, color: "rgba(255,255,255,0.85)", letterSpacing: "0.12em" }}>
            TARJETAS NFC DE RESEÑAS · MELILLA
          </div>
          <div className="coment" style={{ fontFamily: FUENTE, fontWeight: 700, fontSize: 38, color: ORO, marginTop: 6 }}>
            💬 ¿Cuántas reseñas tiene tu negocio?
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export { ORO3D };
