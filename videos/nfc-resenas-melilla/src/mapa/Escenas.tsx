import { ThreeCanvas } from "@remotion/three";
import { PerspectiveCamera, RoundedBox } from "@react-three/drei";
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import timings from "../timings_mapa.json";
import { Estudio, Movil3D, Tarjeta3D } from "../cine/Objetos";
import { SplitText, gsap, useGsap } from "../useGsap";
import { Ciudad3D, Cam, POS_OTRO, POS_TU, V3, proyectar, rnd } from "./Ciudad3D";
import { C, Cursiva, EMOJI, TELEFONO, TITULAR, Titular, UI, clamp, ease, eventos, muelle } from "./comun";
import { BarraBusqueda, Burbuja, Estrellas, MapaMelilla, Pin, Resultado } from "./UI";

const ip = (f: number, a: number[], b: number[], e: (t: number) => number = ease) => interpolate(f, a, b, { ...clamp, easing: e });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ---------------------------------------------------------------- piezas compartidas
const Dedo: React.FC<{ x: number; y: number; toque: number; visible: number }> = ({ x, y, toque, visible }) => {
  const anillo = toque > 0 && toque < 1;
  return (
    <>
      {anillo ? (
        <div
          style={{
            position: "absolute",
            left: x - 90,
            top: y - 90,
            width: 180,
            height: 180,
            borderRadius: "50%",
            border: "6px solid rgba(255,255,255,0.9)",
            scale: String(0.4 + toque * 1.4),
            opacity: 1 - toque,
          }}
        />
      ) : null}
      <div
        style={{
          position: "absolute",
          left: x - 46,
          top: y - 46,
          width: 92,
          height: 92,
          borderRadius: "50%",
          background: "rgba(255,255,255,0.85)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
          opacity: visible,
          scale: String(toque > 0 && toque < 0.3 ? 0.8 : 1),
        }}
      />
    </>
  );
};

const Chip: React.FC<{ x: number; y: number; color: string; children: React.ReactNode; o?: number; s?: number }> = ({ x, y, color, children, o = 1, s = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: Math.min(860, Math.max(220, x)),
      top: Math.max(420, y),
      translate: "-50% -100%",
      background: "rgba(8,12,26,0.85)",
      border: `3px solid ${color}`,
      borderRadius: 26,
      padding: "12px 22px",
      fontFamily: UI,
      fontWeight: 800,
      fontSize: 34,
      color: "white",
      whiteSpace: "nowrap",
      opacity: o,
      scale: String(s),
      transformOrigin: "50% 100%",
      boxShadow: `0 0 30px ${color}55`,
    }}
  >
    {children}
  </div>
);

// ================================================================ 1. BUSCA
export const EBusca: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const [e0] = eventos("busca", "teclear");
  const texto = "cenar en Melilla";
  const n = Math.max(0, Math.min(texto.length, Math.floor((frame - e0) / (timings.tecla * fps)) + 1));
  const bote = frame > e0 && n < texto.length ? 1 + 0.012 * Math.sin(((frame - e0) / (timings.tecla * fps)) * Math.PI) : 1;
  const ref = useGsap((tl) => {
    const s = SplitText.create(".hook", { type: "chars" });
    tl.from(s.chars, { yPercent: 60, opacity: 0, stagger: 0.025, duration: 0.35, ease: "back.out(2)" }, 0);
  });
  return (
    <AbsoluteFill style={{ background: C.noche, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, scale: String(ip(frame, [0, durationInFrames], [1.3, 1.18], Easing.linear)) }}>
        <MapaMelilla />
      </div>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,10,26,0.2), rgba(5,10,26,0.75) 60%)" }} />
      <BarraBusqueda texto={texto.slice(0, frame >= e0 ? n : 0)} cursor={Math.floor(frame / (0.25 * fps)) % 2 === 0 || (frame > e0 && n < texto.length)} escala={bote} />
      <AbsoluteFill ref={ref} style={{ justifyContent: "center", alignItems: "center", paddingBottom: 260 }}>
        <Titular className="hook" size={170} style={{ textShadow: "0 12px 40px rgba(0,0,0,0.7)" }}>
          ¿A QUIÉN
          <br />
          <Cursiva>eligen?</Cursiva>
        </Titular>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ================================================================ 2 y 3. ELIGE / GANA (misma interfaz)
const PIN_TU = { x: 470, y: 880 };
const PIN_OTRO = { x: 640, y: 780 };

const Resultados: React.FC<{ fase: "elige" | "gana" }> = ({ fase }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const pops = eventos("elige", "pop");
  const enElige = fase === "elige";
  const [tap] = enElige ? [1e6] : eventos("gana", "tap");
  const [sello] = enElige ? [1e6] : eventos("gana", "sello");
  const pop1 = enElige ? muelle(frame, pops[0], fps, 14, 200) : 1;
  const pop2 = enElige ? muelle(frame, pops[1], fps, 14, 200) : 1;
  const zoom = enElige ? ip(frame, [0, durationInFrames], [1.18, 1.55]) : 1.55 + ip(frame, [0, durationInFrames], [0, 0.08], Easing.linear);
  const subeHoja = enElige ? ip(frame, [0, 0.45 * fps], [900, 0]) : 0;
  const elegido = muelle(frame, tap, fps, 11, 220);
  const apagado = ip(frame, [tap, tap + 0.3 * fps], [0, 1]);
  const dedoX = enElige ? 0 : ip(frame, [0, tap], [760, 540]);
  const dedoY = enElige ? 0 : ip(frame, [0, tap], [1150, 720]);
  const toque = enElige ? 0 : interpolate(frame, [tap, tap + 0.35 * fps], [0, 1], clamp);
  const s = muelle(frame, sello, fps, 12, 260);
  const pulso = (frame / fps) % 1;
  return (
    <AbsoluteFill style={{ background: C.noche, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, scale: String(zoom), transformOrigin: "560px 830px" }}>
        <MapaMelilla />
        <Pin x={PIN_OTRO.x} y={PIN_OTRO.y} color={C.oro} emoji="🍷" escala={pop1 * 0.8} pulso={pulso} />
        <Pin x={PIN_TU.x} y={PIN_TU.y} color={C.turquesa} emoji="🍽️" escala={pop2 * 0.8} pulso={(pulso + 0.5) % 1} />
      </div>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,10,26,0) 20%, rgba(5,10,26,0.9) 45%)" }} />
      <div style={{ position: "absolute", left: 50, right: 50, top: 560, translate: `0 ${subeHoja}px`, display: "flex", flexDirection: "column", gap: 34 }}>
        <div style={{ scale: String(pop1), transformOrigin: "50% 50%" }}>
          <Resultado nombre="La Taberna de al lado" nota="4,8" resenas="512" emoji="🍷" acento="#5a2a12" elegido={elegido} />
        </div>
        <div style={{ scale: String(pop2), transformOrigin: "50% 50%" }}>
          <Resultado nombre="Tu Restaurante" nota="4,3" resenas="9" emoji="🍽️" acento="#0d3b47" apagado={apagado} />
        </div>
      </div>
      {enElige ? (
        <div
          style={{
            position: "absolute",
            top: 200,
            left: 0,
            right: 0,
            textAlign: "center",
            opacity: ip(frame, [0.6 * fps, 0.9 * fps], [0, 1]),
            translate: `0 ${ip(frame, [0.6 * fps, 0.9 * fps], [30, 0])}px`,
          }}
        >
          <Titular size={120}>
            ¿Cuál <Cursiva>elige</Cursiva>?{" "}
            <span style={{ fontFamily: EMOJI, display: "inline-block", rotate: `${Math.sin(frame / 7) * 12}deg` }}>🤔</span>
          </Titular>
        </div>
      ) : (
        <>
          <Dedo x={dedoX} y={dedoY} toque={toque} visible={ip(frame, [0, 6], [0, 1])} />
          <div style={{ position: "absolute", top: 170, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
            <div style={{ scale: String(s > 0 ? 2.2 - 1.2 * s : 0), rotate: "-4deg", opacity: Math.min(1, s * 3) }}>
              <Titular size={124} style={{ textShadow: "0 12px 40px rgba(0,0,0,0.7)" }}>
                EL DE <span style={{ color: C.oro }}>500</span>
                <br />
                RESEÑAS
              </Titular>
            </div>
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};
export const EElige: React.FC = () => <Resultados fase="elige" />;
export const EGana: React.FC = () => <Resultados fase="gana" />;

// ================================================================ 4. IGUAL (ciudad 3D)
const etiquetas = (cam: Cam, altTu: number, altOtro: number) => ({
  tu: proyectar(cam, [POS_TU[0], altTu + 0.35, POS_TU[2]]),
  otro: proyectar(cam, [POS_OTRO[0], altOtro + 0.35, POS_OTRO[2]]),
});

export const EIgual: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = ip(frame, [0, durationInFrames], [0, 1], Easing.bezier(0.3, 0, 0.2, 1));
  const cam: Cam = { pos: lerp3([0.5, 10, 5], [-3.6, 3.0, 5.6], t), mira: lerp3([0, 1.2, -2.5], [0.2, 2.3, -2.0], t), fov: 42 };
  const altOtro = 3.2 * muelle(frame, 0.15 * fps, fps, 16, 120);
  const altTu = 0.12 * muelle(frame, 0.35 * fps, fps, 16, 120);
  const L = etiquetas(cam, altTu, altOtro);
  const ref = useGsap((tl) => {
    const s = SplitText.create(".aunque", { type: "words" });
    tl.from(s.words, { y: 60, opacity: 0, stagger: 0.08, duration: 0.45, ease: "power3.out" }, 0.15).from(".bien", { opacity: 0, scale: 1.4, duration: 0.5, ease: "expo.out" }, 0.55);
  });
  return (
    <AbsoluteFill>
      <Ciudad3D cam={cam} alturaTu={altTu} alturaOtro={altOtro} />
      <Chip x={L.otro.x} y={L.otro.y} color={C.oro} o={ip(frame, [0.4 * fps, 0.6 * fps], [0, 1])}>
        🍷 La Taberna · <span style={{ color: C.oro }}>512 ★</span>
      </Chip>
      <Chip x={L.tu.x} y={L.tu.y} color={C.turquesa} o={ip(frame, [0.6 * fps, 0.8 * fps], [0, 1])}>
        🍽️ Tú · <span style={{ color: C.turquesa }}>9 ★</span>
      </Chip>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(3,6,16,0.92) 0%, rgba(3,6,16,0.6) 22%, rgba(3,6,16,0) 38%)" }} />
      <AbsoluteFill ref={ref} style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 190 }}>
        <Titular className="aunque" size={112} style={{ textShadow: "0 10px 30px rgba(0,0,0,0.8)" }}>
          AUNQUE COCINES
        </Titular>
        <div className="bien">
          <Titular size={124} style={{ marginTop: 6 }}>
            <Cursiva>igual de bien</Cursiva>
          </Titular>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ================================================================ 5. OLVIDO (chat)
const MENSAJES = [
  { autor: "Laura", texto: "¡Estaba todo buenísimo! 😍 Luego te pongo la reseña", color: "#ff7aa8" },
  { autor: "Javi", texto: "Mañana sin falta te dejo 5 estrellas ⭐", color: "#7ab8ff" },
  { autor: "Nadia", texto: "Al llegar a casa os pongo la reseña 🙌", color: "#ffb35c" },
];

export const EOlvido: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const msgs = eventos("olvido", "mensaje");
  const [sello] = eventos("olvido", "sello");
  const s = muelle(frame, sello, fps, 10, 300);
  const temblor = frame >= sello && frame < sello + 0.25 * fps ? Math.sin(frame * 3.1) * 14 * (1 - (frame - sello) / (0.25 * fps)) : 0;
  const gris = ip(frame, [sello, sello + 0.2 * fps], [0, 1]);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #0b1122, #070b16)", translate: `${temblor}px ${temblor * 0.4}px` }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 230, background: "#111a30", display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "0 60px 34px", fontFamily: UI }}>
        <div style={{ fontSize: 48, fontWeight: 800, color: "white" }}>Clientes</div>
        <div style={{ fontSize: 32, fontWeight: 700, color: C.rojo, background: "rgba(255,75,92,0.12)", padding: "10px 20px", borderRadius: 20 }}>
          Reseñas esta semana: 0
        </div>
      </div>
      {MENSAJES.map((m, i) => {
        const f = msgs[i];
        const escribiendo = frame >= f - 0.5 * fps && frame < f;
        const p = muelle(frame, f, fps, 13, 220);
        const visible = frame >= f - 0.5 * fps;
        if (!visible) return null;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 60,
              top: 320 + i * 270,
              scale: String(escribiendo ? 1 : 0.6 + 0.4 * p),
              transformOrigin: "0% 100%",
              opacity: escribiendo ? 1 : Math.min(1, p * 2),
            }}
          >
            <Burbuja autor={m.autor} texto={m.texto} color={m.color} escribiendo={escribiendo} gris={gris} />
          </div>
        );
      })}
      {frame >= sello ? (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingBottom: 380 }}>
          <div
            style={{
              scale: String(2.6 - 1.6 * s),
              opacity: Math.min(1, s * 3),
              rotate: "-12deg",
              border: `12px solid ${C.rojo}`,
              borderRadius: 28,
              padding: "18px 44px",
              color: C.rojo,
              fontFamily: TITULAR,
              fontWeight: 800,
              fontSize: 128,
              letterSpacing: 2,
              background: "rgba(10,5,10,0.55)",
              boxShadow: `0 0 60px ${C.rojo}66`,
            }}
          >
            NUNCA LLEGÓ
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

// ================================================================ 6. SOLUCIÓN (la tarjeta cae sobre la barra)
const useMadera = () =>
  useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = 64;
    const g = cv.getContext("2d")!;
    const r = rnd(9);
    for (let x = 0; x < 512; x++) {
      const v = 70 + 25 * Math.sin(x * 0.05 + Math.sin(x * 0.013) * 4) + r() * 12;
      g.fillStyle = `rgb(${v + 40},${v * 0.62},${v * 0.36})`;
      g.fillRect(x, 0, 1, 64);
    }
    return cv.toDataURL();
  }, []);

const Barra3D: React.FC = () => {
  const url = useMadera();
  const tex = useMemo(() => {
    const t = new THREE.TextureLoader().load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [url]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.05, 0]}>
      <planeGeometry args={[14, 6]} />
      <meshStandardMaterial map={tex} roughness={0.35} metalness={0.05} />
    </mesh>
  );
};

const Bokeh: React.FC<{ seed: number; n?: number }> = ({ seed, n = 22 }) => {
  const frame = useCurrentFrame();
  const b = useMemo(() => {
    const r = rnd(seed);
    return Array.from({ length: n }).map(() => ({ x: r() * 1080, y: 200 + r() * 900, s: 60 + r() * 180, c: r() > 0.5 ? "255,190,110" : "255,140,70", o: 0.15 + r() * 0.3, v: r() * 0.4 }));
  }, [seed, n]);
  return (
    <>
      {b.map((p, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: p.x - p.s / 2 + Math.sin(frame / 80 + i) * 20 * p.v,
            top: p.y - p.s / 2,
            width: p.s,
            height: p.s,
            borderRadius: "50%",
            background: `radial-gradient(circle, rgba(${p.c},${p.o}) 0%, rgba(${p.c},${p.o * 0.6}) 55%, transparent 72%)`,
          }}
        />
      ))}
    </>
  );
};

const Escenario3D: React.FC<{ children: React.ReactNode; cam: { pos: V3; mira: V3; fov: number } }> = ({ children, cam }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} gl={{ antialias: true, alpha: true }} style={{ position: "absolute", inset: 0 }}>
      <PerspectiveCamera
        makeDefault
        position={cam.pos}
        fov={cam.fov}
        near={0.05}
        far={100}
        ref={(c: import("three").PerspectiveCamera | null) => {
          if (c) {
            c.position.set(...cam.pos);
            c.lookAt(...cam.mira);
            c.updateProjectionMatrix();
          }
        }}
      />
      {children}
    </ThreeCanvas>
  );
};

export const ESolucion: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const [caida] = eventos("solucion", "caida");
  const cae = frame < caida ? ip(frame, [caida - 0.45 * fps, caida], [0, 1], Easing.in(Easing.quad)) : 1;
  const rebote = frame >= caida ? Math.exp(-(frame - caida) / (0.12 * fps)) * Math.abs(Math.sin((frame - caida) / (0.05 * fps))) * 0.25 : 0;
  const y = lerp(5, 0, cae) + rebote;
  const temblor = frame >= caida && frame < caida + 0.15 * fps ? Math.sin(frame * 2.7) * 8 : 0;
  const ref = useGsap((tl) => {
    const s = SplitText.create(".existe", { type: "chars" });
    tl.from(s.chars, { opacity: 0, y: -80, stagger: 0.03, duration: 0.4, ease: "back.out(2.5)" }, 0.1).from(".esto", { opacity: 0, scale: 0.4, duration: 0.5, ease: "back.out(3)" }, (caida + 6) / fps);
  });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 35%, #3a2412 0%, #140b06 60%, #050302 100%)", translate: `0 ${temblor}px` }}>
      <Bokeh seed={3} />
      <Escenario3D cam={{ pos: [0, 1.2 + ip(frame, [0, durationInFrames], [0, -0.4]), ip(frame, [0, durationInFrames], [9.5, 8])], mira: [0, -0.2, 0], fov: 32 }}>
        <Estudio calido={2} />
        <pointLight position={[0, 3, 3]} intensity={30} color="#ffcf8a" />
        <Barra3D />
        <group position={[0, y, 0]} rotation={[-0.22, 0.25 * (1 - cae), 0.4 * (1 - cae)]}>
          <Tarjeta3D />
        </group>
      </Escenario3D>
      <AbsoluteFill ref={ref} style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 200 }}>
        <Titular className="existe" size={118}>
          POR ESO EXISTE
        </Titular>
        <div className="esto">
          <Titular size={150}>
            <Cursiva>esto.</Cursiva>
          </Titular>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ================================================================ 7. TOQUE (3D) + VALORACIÓN (interfaz)
const ESTRELLA_X = [190, 365, 540, 715, 890];
const ESTRELLA_Y = 760;

export const EToque: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [nfc] = eventos("toque", "nfc");
  const est = eventos("toque", "estrella");
  const [pub] = eventos("toque", "publicar");
  const corte = nfc + Math.round(0.4 * fps);
  if (frame < corte) {
    const baja = ip(frame, [0, nfc], [0, 1], Easing.bezier(0.5, 0, 0.3, 1));
    const pm = lerp3([1.6, 5.2, 2], [0, 0.35, 0.7], baja);
    const onda = interpolate(frame, [nfc, nfc + 0.35 * fps], [0, 1], clamp);
    return (
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 35%, #3a2412 0%, #140b06 60%, #050302 100%)" }}>
        <Bokeh seed={3} />
        <Escenario3D cam={{ pos: [1.4, 1.3, 7.5], mira: [0, 0.1, 0], fov: 34 }}>
          <Estudio calido={2 + (frame > nfc ? 2 : 0)} />
          <pointLight position={[0, 3, 3]} intensity={30} color="#ffcf8a" />
          <Barra3D />
          <group rotation={[-0.22, 0, 0]}>
            <Tarjeta3D />
          </group>
          <group position={pm} rotation={lerp3([-0.9, 0.5, -0.3], [-0.22, 0, 0], baja)}>
            <Movil3D pantalla="pantallas/bloqueo.png" brillo={1 + onda} />
          </group>
        </Escenario3D>
        {onda > 0
          ? [0, 0.25, 0.5].map((d) => (
              <div
                key={d}
                style={{
                  position: "absolute",
                  left: 540 - 250,
                  top: 960 - 250,
                  width: 500,
                  height: 500,
                  borderRadius: "50%",
                  border: `10px solid ${C.oro}`,
                  scale: String(interpolate(onda, [d, 1], [0.2, 2.2], clamp)),
                  opacity: interpolate(onda, [d, d + 0.1, 1], [0, 1, 0], clamp),
                  boxShadow: `0 0 40px ${C.oro}`,
                }}
              />
            ))
          : null}
      </AbsoluteFill>
    );
  }
  // pantalla de valoración (interfaz genérica)
  const local = frame - corte;
  const abre = muelle(local, 0, fps, 18, 160);
  const textoRes = "¡Comida increíble y un trato de 10!";
  const escritos = Math.max(0, Math.min(textoRes.length, Math.floor((local - 0.5 * fps) / (0.045 * fps))));
  const pubP = interpolate(frame, [pub, pub + 0.12 * fps, pub + 0.25 * fps], [1, 0.9, 1], clamp);
  const exito = muelle(frame, pub + 0.15 * fps, fps, 12, 200);
  const dedoObjetivo = frame < est[0] - 0.2 * fps ? null : frame < pub - 0.25 * fps ? { x: ESTRELLA_X[Math.min(4, est.filter((e) => frame >= e - 0.08 * fps).length)] ?? 890, y: ESTRELLA_Y } : { x: 540, y: 1130 };
  const confeti = useMemo(() => {
    const r = rnd(77);
    return Array.from({ length: 40 }).map(() => ({ a: r() * Math.PI * 2, v: 500 + r() * 700, rot: (r() - 0.5) * 900, s: 30 + r() * 40, c: [C.oro, C.turquesa, "#ff7aa8", "#ffffff"][Math.floor(r() * 4)] }));
  }, []);
  const tc = (frame - pub) / fps;
  return (
    <AbsoluteFill style={{ background: "#f4f6fb", fontFamily: UI, scale: String(0.6 + 0.4 * abre), borderRadius: 80 * (1 - abre), overflow: "hidden", opacity: Math.min(1, abre * 3) }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 380, background: "linear-gradient(135deg, #0d3b47, #1f45c8)" }} />
      <div style={{ position: "absolute", top: 250, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ width: 200, height: 200, borderRadius: 50, background: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 110, fontFamily: EMOJI, boxShadow: "0 20px 50px rgba(0,0,0,0.2)" }}>🍽️</div>
        <div style={{ marginTop: 26, fontSize: 60, fontWeight: 800, color: "#111" }}>Tu Restaurante</div>
        <div style={{ marginTop: 4, fontSize: 36, color: "#6a7287" }}>📍 Melilla · Valora tu experiencia</div>
      </div>
      {ESTRELLA_X.map((x, i) => {
        const p = muelle(frame, est[i], fps, 9, 260);
        const lleno = frame >= est[i];
        return (
          <div key={i} style={{ position: "absolute", left: x - 75, top: ESTRELLA_Y - 75, width: 150, height: 150, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {lleno
              ? Array.from({ length: 6 }).map((_, k) => {
                  const a = (k / 6) * Math.PI * 2;
                  const d = interpolate(frame - est[i], [0, 0.35 * fps], [20, 110], clamp);
                  return (
                    <div
                      key={k}
                      style={{
                        position: "absolute",
                        left: 75 + Math.cos(a) * d - 7,
                        top: 75 + Math.sin(a) * d - 7,
                        width: 14,
                        height: 14,
                        borderRadius: 7,
                        background: C.oro,
                        opacity: interpolate(frame - est[i], [0, 0.35 * fps], [1, 0], clamp),
                      }}
                    />
                  );
                })
              : null}
            <span style={{ fontFamily: "DejaVu Sans", fontSize: 140, lineHeight: 1, color: lleno ? C.oro : "#d5dae6", scale: String(lleno ? 0.6 + 0.4 * p + 0.25 * Math.sin(Math.min(1, p) * Math.PI) : 1) }}>★</span>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 80, right: 80, top: 880, height: 150, borderRadius: 30, border: "4px solid #dfe3ec", background: "white", padding: "24px 30px", fontSize: 40, color: escritos ? "#222" : "#9aa1b2" }}>
        {escritos ? textoRes.slice(0, escritos) : "Cuenta tu experiencia…"}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1090, display: "flex", justifyContent: "center" }}>
        <div style={{ background: C.azul, color: "white", fontWeight: 800, fontSize: 50, padding: "30px 150px", borderRadius: 70, scale: String(pubP), boxShadow: "0 18px 40px rgba(31,69,200,0.35)" }}>Publicar</div>
      </div>
      {dedoObjetivo ? (
        <Dedo
          x={dedoObjetivo.x}
          y={dedoObjetivo.y + 20}
          toque={(() => {
            const todos = [...est, pub];
            const ult = todos.filter((e) => frame >= e).pop();
            return ult === undefined ? 0 : interpolate(frame, [ult, ult + 0.3 * fps], [0, 1], clamp);
          })()}
          visible={1}
        />
      ) : null}
      {frame >= pub
        ? confeti.map((c, i) => (
            <span
              key={i}
              style={{
                position: "absolute",
                left: 540 + Math.cos(c.a) * c.v * tc - c.s / 2,
                top: 1130 + Math.sin(c.a) * c.v * tc + 900 * tc * tc - c.s / 2,
                fontSize: c.s,
                color: c.c,
                fontFamily: "DejaVu Sans",
                rotate: `${c.rot * tc}deg`,
                opacity: interpolate(tc, [0, 0.9], [1, 0], clamp),
              }}
            >
              ★
            </span>
          ))
        : null}
      {exito > 0.01 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 470, display: "flex", justifyContent: "center" }}>
          <div style={{ scale: String(exito), background: "#13b37a", color: "white", fontWeight: 800, fontSize: 46, padding: "22px 40px", borderRadius: 40, boxShadow: "0 20px 50px rgba(19,179,122,0.4)" }}>✓ ¡Reseña publicada!</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ================================================================ 8. CRECE (ciudad 3D + notificaciones)
const NOTIS = ["«¡Volveremos seguro!»", "«El mejor pescaíto de Melilla»", "«Trato de 10, muy recomendable»", "«Todo riquísimo»", "«Repetiremos»"];

export const ECrece: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const nt = eventos("crece", "noti");
  const ang = ip(frame, [0, durationInFrames], [1.0, 0.35], Easing.linear);
  const centro: V3 = [(POS_TU[0] + POS_OTRO[0]) / 2, 1.4, (POS_TU[2] + POS_OTRO[2]) / 2];
  const cam: Cam = { pos: [centro[0] + Math.sin(ang - 0.5) * 8.5, 3.4, centro[2] + Math.cos(ang - 0.5) * 8.5], mira: [centro[0], 1.0, centro[2]], fov: 44 };
  const pasos = [0.12, 0.7, 1.3, 1.9, 2.5, 3.3];
  let alt = pasos[0];
  nt.forEach((f, i) => {
    alt += (pasos[i + 1] - pasos[i]) * muelle(frame, f, fps, 11, 180);
  });
  const brillo = 1 + nt.filter((f) => frame >= f).length * 0.25;
  const L = etiquetas(cam, alt, 3.2);
  return (
    <AbsoluteFill>
      <Ciudad3D cam={cam} alturaTu={alt} alturaOtro={3.2} brilloTu={brillo} />
      <Chip x={L.tu.x} y={L.tu.y} color={C.turquesa} s={1 + 0.06 * Math.sin(frame / 6)}>
        🍽️ Tu Restaurante <span style={{ color: C.oro }}>★★★★★</span> ↑
      </Chip>
      {L.otro.visible ? (
        <Chip x={L.otro.x} y={L.otro.y} color={C.oro} o={0.75}>
          🍷 La Taberna
        </Chip>
      ) : null}
      {nt.map((f, i) => {
        if (frame < f) return null;
        const p = muelle(frame, f, fps, 15, 220);
        const despues = nt.filter((g) => frame >= g).length - 1 - i;
        if (despues > 2) return null;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 50,
              right: 50,
              top: 150 + despues * 165,
              translate: `0 ${(1 - p) * -200}px`,
              opacity: (despues === 2 ? 0.45 : despues === 1 ? 0.75 : 1) * Math.min(1, p * 2),
              scale: String(1 - despues * 0.05),
              background: "rgba(22,28,46,0.92)",
              border: "2px solid rgba(255,255,255,0.12)",
              borderRadius: 40,
              padding: "24px 30px",
              display: "flex",
              alignItems: "center",
              gap: 24,
              fontFamily: UI,
              boxShadow: "0 20px 40px rgba(0,0,0,0.45)",
            }}
          >
            <div style={{ width: 90, height: 90, borderRadius: 22, background: `linear-gradient(135deg, ${C.oro}, #ff9b3d)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 54, color: "white", fontFamily: "DejaVu Sans" }}>★</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 34, fontWeight: 800, color: "white" }}>Nueva reseña</span>
                <span style={{ fontSize: 28, color: C.gris }}>ahora</span>
              </div>
              <div style={{ fontSize: 32, color: "#d7dceb", marginTop: 4 }}>
                <Estrellas nota={5} size={30} /> {NOTIS[i]}
              </div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ================================================================ 9. CTA (marca NFC MELILLA)
export const ECta: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ref = useGsap((tl) => {
    tl.from(".nfc", { scale: 0, rotation: -20, duration: 0.5, ease: "back.out(2.5)" }, 0.05)
      .from(".mel", { x: 60, opacity: 0, duration: 0.5, ease: "power3.out" }, 0.2)
      .from(".pill", { scaleX: 0, opacity: 0, duration: 0.55, ease: "expo.out" }, 0.9)
      .to(".tel", { scrambleText: { text: TELEFONO, chars: "0123456789", revealDelay: 0.25, speed: 0.6 }, duration: 1.6 }, 0.95)
      .from(".lema", { opacity: 0, y: 30, duration: 0.5 }, 1.6)
      .from(".coment", { opacity: 0, y: 30, scale: 0.9, duration: 0.5, ease: "back.out(2)" }, 3.6);
  });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #13275f 0%, #060b1d 55%, #02040b 100%)" }}>
      <Bokeh seed={11} n={18} />
      <AbsoluteFill style={{ background: "rgba(3,6,18,0.55)" }} />
      <Escenario3D cam={{ pos: [0, 0.2, 10.5], mira: [0, 0.2, 0], fov: 30 }}>
        <Estudio calido={1.6} />
        <group position={[0, 0.8, 0]} rotation={[0.05, Math.sin(frame / (0.9 * fps)) * 0.42, 0]}>
          <Tarjeta3D />
        </group>
        <RoundedBox args={[0.01, 0.01, 0.01]} visible={false} />
      </Escenario3D>
      <AbsoluteFill ref={ref} style={{ alignItems: "center" }}>
        <div style={{ position: "absolute", top: 210, display: "flex", alignItems: "center", gap: 22 }}>
          <div className="nfc" style={{ background: C.oro, color: "#0a1440", fontFamily: TITULAR, fontWeight: 800, fontSize: 96, padding: "4px 30px 10px", borderRadius: 28, lineHeight: 1 }}>
            NFC
          </div>
          <div className="mel" style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 104, color: "white", letterSpacing: -2, lineHeight: 1 }}>
            MELILLA
          </div>
        </div>
        <div style={{ position: "absolute", top: 1210, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <div className="pill" style={{ background: `linear-gradient(180deg, #ffe08a, ${C.oro})`, borderRadius: 999, padding: "22px 50px", boxShadow: "0 18px 60px rgba(255,197,49,0.45)" }}>
            <span className="tel" style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 84, color: "#0a1440", whiteSpace: "nowrap" }}>
              {TELEFONO}
            </span>
          </div>
          <div className="lema" style={{ fontFamily: UI, fontWeight: 600, fontSize: 40, color: "rgba(255,255,255,0.9)" }}>
            Tarjetas NFC de reseñas para tu negocio
          </div>
          <div className="coment" style={{ fontFamily: UI, fontWeight: 800, fontSize: 40, color: C.oro, marginTop: 8 }}>
            💬 ¿Qué negocio de Melilla debería tenerla?
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export { gsap };
