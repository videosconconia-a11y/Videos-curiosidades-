import { Audio } from "@remotion/media";
import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import timings from "./timings.json";

// Paleta sacada de la propia tarjeta
const AZUL = "#1f45c8";
const AZUL_OSC = "#0b1f6b";
const ORO = "#ffc531";
const ROJO = "#ff4d5e";
const BLANCO = "#ffffff";
const FUENTE = "Inter, 'Noto Color Emoji', sans-serif";
export const TELEFONO = "+34 603 11 45 26";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ---------- piezas reutilizables ----------

const usePop = (delay = 0, damping = 12) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, stiffness: 160 } });
};

const Pop: React.FC<{
  delay?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ delay = 0, children, style }) => {
  const p = usePop(delay);
  return (
    <div
      style={{
        scale: String(interpolate(p, [0, 1], [0.4, 1])),
        opacity: interpolate(p, [0, 0.4], [0, 1], clamp),
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const Titulo: React.FC<{
  children: React.ReactNode;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ children, size = 96, color = BLANCO, style }) => (
  <div
    style={{
      fontFamily: FUENTE,
      fontWeight: 900,
      fontSize: size,
      lineHeight: 1.05,
      color,
      textAlign: "center",
      letterSpacing: -1,
      textShadow: "0 8px 30px rgba(0,0,0,0.35)",
      ...style,
    }}
  >
    {children}
  </div>
);

const Estrellas: React.FC<{ llenas: number; size?: number; delay?: number }> = ({
  llenas,
  size = 70,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", gap: size * 0.15, justifyContent: "center" }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const on = i < llenas;
        const s = interpolate(frame - delay - i * 3, [0, 8], [0, 1], {
          ...clamp,
          easing: Easing.out(Easing.back(2)),
        });
        return (
          <span
            key={i}
            style={{
              fontSize: size,
              color: on ? ORO : "rgba(255,255,255,0.25)",
              scale: String(s),
              display: "inline-block",
              fontFamily: "DejaVu Sans",
            }}
          >
            ★
          </span>
        );
      })}
    </div>
  );
};

const Tarjeta: React.FC<{ width: number; style?: React.CSSProperties }> = ({ width, style }) => (
  <Img
    src={staticFile("tarjeta.png")}
    style={{
      width,
      borderRadius: width * 0.04,
      boxShadow: "0 40px 90px rgba(0,0,0,0.55), 0 0 0 6px rgba(255,255,255,0.15)",
      ...style,
    }}
  />
);

const Fondo: React.FC = () => {
  const frame = useCurrentFrame();
  const x = 50 + 25 * Math.sin(frame / 45);
  const y = 30 + 15 * Math.cos(frame / 60);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at ${x}% ${y}%, #3a66ff 0%, ${AZUL} 35%, ${AZUL_OSC} 100%)`,
      }}
    >
      {/* puntitos brillantes de fondo */}
      {Array.from({ length: 18 }).map((_, i) => {
        const px = (i * 137) % 1080;
        const py = ((i * 311 + frame * (1 + (i % 3))) % 2100) - 100;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: px,
              top: 1920 - py,
              width: 8 + (i % 4) * 4,
              height: 8 + (i % 4) * 4,
              borderRadius: 99,
              background: i % 3 === 0 ? ORO : "rgba(255,255,255,0.35)",
              opacity: 0.35,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// Zona útil: dejamos libre la parte baja (subtítulos + interfaz de TikTok)
const Zona: React.FC<{ children: React.ReactNode; gap?: number }> = ({ children, gap = 40 }) => (
  <AbsoluteFill
    style={{
      top: 170,
      bottom: 640,
      left: 80,
      right: 80,
      width: "auto",
      height: "auto",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap,
    }}
  >
    {children}
  </AbsoluteFill>
);

// ---------- escenas ----------

const Contador: React.FC<{ hasta: number; desde?: number; frames: number; delay?: number }> = ({
  hasta,
  desde = 0,
  frames,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const v = interpolate(frame - delay, [0, frames], [desde, hasta], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  });
  return <>{Math.round(v)}</>;
};

const Panel: React.FC<{
  etiqueta: string;
  color: string;
  children: React.ReactNode;
  delay: number;
}> = ({ etiqueta, color, children, delay }) => (
  <Pop delay={delay} style={{ width: "100%" }}>
    <div
      style={{
        background: "rgba(255,255,255,0.1)",
        border: `5px solid ${color}`,
        borderRadius: 40,
        padding: "26px 30px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
      }}
    >
      <Titulo size={46} color={color}>
        {etiqueta}
      </Titulo>
      {children}
    </div>
  </Pop>
);

const Gancho: React.FC = () => {
  const frame = useCurrentFrame();
  const shake = frame > 60 && frame < 75 ? Math.sin(frame * 2.5) * 8 : 0;
  return (
    <Zona gap={36}>
      <Pop>
        <Titulo size={64}>📍 MELILLA</Titulo>
      </Pop>
      <Panel etiqueta="TU NEGOCIO" color={ROJO} delay={4}>
        <Titulo size={150}>5</Titulo>
        <Titulo size={40} style={{ opacity: 0.85 }}>
          reseñas en Google
        </Titulo>
      </Panel>
      <div style={{ translate: `${shake}px 0`, width: "100%" }}>
        <Panel etiqueta="EL DE ENFRENTE" color={ORO} delay={26}>
          <Titulo size={150} color={ORO}>
            <Contador hasta={500} frames={40} delay={28} />
          </Titulo>
          <Estrellas llenas={5} size={56} delay={50} />
        </Panel>
      </div>
    </Zona>
  );
};

const Peor: React.FC = () => {
  const frame = useCurrentFrame();
  const linea = interpolate(frame, [12, 24], [0, 100], clamp);
  return (
    <Zona>
      <Pop>
        <Titulo size={84}>¿LO HACES</Titulo>
      </Pop>
      <Pop delay={4}>
        <div style={{ position: "relative" }}>
          <Titulo size={200} color={ROJO}>
            PEOR?
          </Titulo>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: "48%",
              height: 26,
              width: `${linea}%`,
              background: BLANCO,
              borderRadius: 20,
              rotate: "-6deg",
            }}
          />
        </div>
      </Pop>
      <Pop delay={22}>
        <Titulo size={110} color={ORO}>
          ¡NO!
        </Titulo>
      </Pop>
    </Zona>
  );
};

const Olvido: React.FC = () => {
  const { fps } = useVideoConfig();
  const mitad = Math.round(1.6 * fps);
  return (
    <Zona gap={60}>
      <Pop>
        <Titulo size={190}>😊</Titulo>
      </Pop>
      <Pop delay={6}>
        <Titulo size={92}>SALEN CONTENTOS…</Titulo>
      </Pop>
      <Pop delay={mitad}>
        <Titulo size={92} color={ORO}>
          …Y SE OLVIDAN DE LA RESEÑA 🤷
        </Titulo>
      </Pop>
    </Zona>
  );
};

const Solucion: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame, fps, config: { damping: 11, stiffness: 120 } });
  const brillo = interpolate(frame, [10, 40], [-120, 220], clamp);
  return (
    <Zona gap={50}>
      <Pop>
        <Titulo size={86} color={ORO}>
          LA SOLUCIÓN 👇
        </Titulo>
      </Pop>
      <div
        style={{
          position: "relative",
          scale: String(interpolate(p, [0, 1], [0.2, 1])),
          rotate: `${interpolate(p, [0, 1], [-25, -4])}deg`,
          overflow: "hidden",
          borderRadius: 30,
        }}
      >
        <Tarjeta width={720} />
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${brillo}%`,
            width: "35%",
            background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)",
            rotate: "15deg",
          }}
        />
      </div>
    </Zona>
  );
};

const Movil: React.FC<{ pantalla: number }> = ({ pantalla }) => (
  <div
    style={{
      width: 330,
      height: 640,
      borderRadius: 56,
      background: "#111",
      padding: 16,
      boxShadow: "0 30px 80px rgba(0,0,0,0.6)",
    }}
  >
    <div
      style={{
        width: "100%",
        height: "100%",
        borderRadius: 42,
        background: `linear-gradient(#22262f, #22262f)`,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: BLANCO,
          opacity: pantalla,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
          padding: 20,
        }}
      >
        <div style={{ fontFamily: FUENTE, fontWeight: 800, fontSize: 34, color: "#222", textAlign: "center" }}>
          Tu negocio
        </div>
        <div style={{ fontSize: 46, color: ORO, fontFamily: "DejaVu Sans", letterSpacing: 2 }}>★★★★★</div>
        <div style={{ fontFamily: FUENTE, fontSize: 24, color: "#555", textAlign: "center" }}>
          Valora tu experiencia
        </div>
        <div
          style={{
            background: AZUL,
            color: BLANCO,
            fontFamily: FUENTE,
            fontWeight: 800,
            fontSize: 26,
            padding: "14px 26px",
            borderRadius: 40,
          }}
        >
          Escribir reseña
        </div>
      </div>
    </div>
  </div>
);

const Toque: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const contacto = Math.round(1.25 * fps);
  const baja = interpolate(frame, [0, contacto], [-520, 0], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  const sube = interpolate(frame, [contacto + 8, contacto + 22], [0, -150], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  });
  const pantalla = interpolate(frame, [contacto + 4, contacto + 14], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ top: 560, height: "auto", bottom: 640, alignItems: "center", justifyContent: "center" }}>
        <Tarjeta width={560} />
      </AbsoluteFill>
      {/* ondas NFC al tocar */}
      {[0, 1, 2].map((i) => {
        const f = frame - contacto - i * 6;
        const s = interpolate(f, [0, 24], [0.3, 2.2], clamp);
        const o = interpolate(f, [0, 4, 24], [0, 0.9, 0], clamp);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 540 - 200,
              top: 760 - 200,
              width: 400,
              height: 400,
              borderRadius: 999,
              border: `12px solid ${ORO}`,
              scale: String(s),
              opacity: o,
            }}
          />
        );
      })}
      <AbsoluteFill
        style={{
          top: 150,
          height: "auto",
          bottom: "auto",
          alignItems: "center",
          translate: `0 ${baja + sube}px`,
        }}
      >
        <Movil pantalla={pantalla} />
      </AbsoluteFill>
      <Pop delay={contacto + 10} style={{ position: "absolute", top: 150, left: 690, rotate: "8deg" }}>
        <div
          style={{
            background: ORO,
            color: AZUL_OSC,
            fontFamily: FUENTE,
            fontWeight: 900,
            fontSize: 54,
            padding: "14px 26px",
            borderRadius: 24,
          }}
        >
          ¡ZAS!
        </div>
      </Pop>
    </AbsoluteFill>
  );
};

const Fila: React.FC<{ icono: string; texto: string; delay: number; color?: string }> = ({
  icono,
  texto,
  delay,
  color = BLANCO,
}) => (
  <Pop delay={delay} style={{ width: "100%" }}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 30,
        background: "rgba(255,255,255,0.12)",
        borderRadius: 34,
        padding: "28px 36px",
      }}
    >
      <span style={{ fontSize: 80, fontFamily: FUENTE }}>{icono}</span>
      <Titulo size={64} color={color} style={{ textAlign: "left" }}>
        {texto}
      </Titulo>
    </div>
  </Pop>
);

const Sin: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <Zona gap={36}>
      <Fila icono="❌" texto="Sin descargar apps" delay={0} />
      <Fila icono="❌" texto="Sin buscar tu nombre" delay={Math.round(1.2 * fps)} />
      <Fila icono="⚡" texto="En segundos" delay={Math.round(2.4 * fps)} color={ORO} />
    </Zona>
  );
};

const Sitio: React.FC<{ icono: string; texto: string; delay: number }> = ({ icono, texto, delay }) => (
  <Pop delay={delay}>
    <div
      style={{
        width: 280,
        height: 320,
        background: BLANCO,
        borderRadius: 40,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
      }}
    >
      <span style={{ fontSize: 120, fontFamily: FUENTE }}>{icono}</span>
      <span style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: 52, color: AZUL }}>{texto}</span>
    </div>
  </Pop>
);

const Donde: React.FC = () => (
  <Zona gap={60}>
    <Pop>
      <Titulo size={84}>PONLA EN…</Titulo>
    </Pop>
    <div style={{ display: "flex", gap: 30 }}>
      <Sitio icono="🍺" texto="BARRA" delay={8} />
      <Sitio icono="💳" texto="CAJA" delay={22} />
      <Sitio icono="🍽️" texto="MESA" delay={36} />
    </div>
    <Pop delay={44}>
      <Titulo size={46} color={ORO}>
        Bares · Peluquerías · Tiendas · Clínicas
      </Titulo>
    </Pop>
  </Zona>
);

const Mas: React.FC = () => {
  const { fps } = useVideoConfig();
  const d = Math.round(1.25 * fps);
  return (
    <Zona gap={36}>
      <Fila icono="⭐" texto="+ RESEÑAS" delay={0} color={ORO} />
      <Fila icono="🤝" texto="+ CONFIANZA" delay={d} />
      <Fila icono="📈" texto="+ GENTE TE ENCUENTRA" delay={2 * d} />
    </Zona>
  );
};

const Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const latido = 1 + 0.04 * Math.sin(frame / 4);
  return (
    <Zona gap={40}>
      <Pop>
        <Titulo size={96}>¿QUIERES LA TUYA?</Titulo>
      </Pop>
      <Pop delay={6}>
        <Tarjeta width={420} style={{ rotate: "-4deg" }} />
      </Pop>
      <Pop delay={14}>
        <div
          style={{
            background: ORO,
            borderRadius: 40,
            padding: "26px 40px",
            scale: String(latido),
            boxShadow: "0 20px 60px rgba(255,197,49,0.45)",
          }}
        >
          <Titulo size={88} color={AZUL_OSC} style={{ textShadow: "none", whiteSpace: "nowrap" }}>
            📞 {TELEFONO}
          </Titulo>
        </div>
      </Pop>
      <Pop delay={24}>
        <Titulo size={44}>Tarjetas NFC de reseñas · Melilla</Titulo>
      </Pop>
      <Pop delay={70}>
        <Titulo size={42} color={ORO}>
          💬 ¿Cuántas reseñas tiene tu negocio? Comenta 👇
        </Titulo>
      </Pop>
    </Zona>
  );
};

// ---------- subtítulos (palabra a palabra) ----------

const Subtitulo: React.FC<{ texto: string; dur: number }> = ({ texto, dur }) => {
  const frame = useCurrentFrame();
  const palabras = texto.split(" ");
  const total = texto.length;
  let acc = 0;
  const entrada = interpolate(frame, [0, 5], [0, 1], clamp);
  return (
    <AbsoluteFill
      style={{
        top: 1310,
        height: "auto",
        bottom: "auto",
        left: 90,
        right: 90,
        width: "auto",
        alignItems: "center",
        opacity: entrada,
      }}
    >
      <div
        style={{
          background: "rgba(0,0,0,0.6)",
          borderRadius: 26,
          padding: "18px 28px",
          textAlign: "center",
          fontFamily: FUENTE,
          fontWeight: 800,
          fontSize: 50,
          lineHeight: 1.25,
          color: BLANCO,
        }}
      >
        {palabras.map((p, i) => {
          const ini = (acc / total) * (dur - 6);
          acc += p.length + 1;
          const activa = frame >= ini;
          return (
            <span key={i} style={{ color: activa ? BLANCO : "rgba(255,255,255,0.45)" }}>
              {p}{" "}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const ESCENAS: Record<string, React.FC> = {
  gancho: Gancho,
  peor: Peor,
  olvido: Olvido,
  solucion: Solucion,
  toque: Toque,
  sin: Sin,
  donde: Donde,
  mas: Mas,
  cta: Cta,
};

export const Anuncio: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: AZUL_OSC }}>
      <Fondo />
      {timings.escenas.map((e) => {
        const C = ESCENAS[e.id];
        return (
          <Sequence key={e.id} name={e.id} from={e.from} durationInFrames={e.dur}>
            <C />
          </Sequence>
        );
      })}
      {timings.subs.map((s, i) => (
        <Sequence key={i} name={`sub ${i + 1}`} from={s.from} durationInFrames={s.dur} layout="none">
          <Subtitulo texto={s.texto} dur={s.dur} />
        </Sequence>
      ))}
      <Audio src={staticFile("mezcla.wav")} />
    </AbsoluteFill>
  );
};
