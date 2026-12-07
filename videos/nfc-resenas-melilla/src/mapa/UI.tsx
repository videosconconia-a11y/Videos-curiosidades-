import React from "react";
import { C, EMOJI, UI } from "./comun";

/** Mapa ilustrativo de Melilla en modo oscuro (costa al este, Melilla la Vieja, puerto y playas). */
export const MapaMelilla: React.FC<{ style?: React.CSSProperties }> = ({ style }) => {
  const calles: string[] = [];
  for (let i = -8; i < 20; i++) calles.push(`M${-200 + i * 70} -100 L${200 + i * 70} 2100`);
  for (let j = -2; j < 30; j++) calles.push(`M-100 ${j * 78} L1200 ${j * 78 - 160}`);
  const costa =
    "M760 -20 C740 160 790 300 760 470 C735 610 790 720 820 820 C850 880 905 905 900 960 C895 1010 840 1015 815 1060 C790 1120 800 1230 770 1340 C745 1450 790 1600 770 1760 L760 1960 L-20 1960 L-20 -20 Z";
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={style}>
      <defs>
        <clipPath id="tierra">
          <path d={costa} />
        </clipPath>
        <radialGradient id="mar" cx="0.9" cy="0.5" r="0.8">
          <stop offset="0" stopColor="#0e3157" />
          <stop offset="1" stopColor="#061529" />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#mar)" />
      <path d={costa} fill="#0f1626" />
      <g clipPath="url(#tierra)">
        <path d={calles.join(" ")} stroke="#1b2640" strokeWidth={10} fill="none" />
        <path d="M120 -20 L380 1960 M-20 700 L900 520 M-20 1240 L900 1080" stroke="#2b3a5e" strokeWidth={22} fill="none" />
        <rect x={300} y={1180} width={170} height={120} rx={20} fill="#10291f" />
        <rect x={150} y={420} width={130} height={160} rx={20} fill="#10291f" />
      </g>
      {/* playa */}
      <path d="M770 1340 C745 1450 790 1600 770 1760" stroke="#5c4b2e" strokeWidth={26} fill="none" opacity={0.8} />
      {/* puerto y dique */}
      <path d="M815 1060 L960 1090 L980 1180" stroke="#2b3a5e" strokeWidth={16} fill="none" strokeLinecap="round" />
      <g fontFamily={UI} fontWeight={600} fill="#7f8db0" fontSize={26}>
        <text x={830} y={930}>Melilla la Vieja</text>
        <text x={330} y={760}>Centro</text>
        <text x={880} y={1150}>Puerto</text>
        <text x={800} y={1560}>Playa</text>
      </g>
    </svg>
  );
};

export const Pin: React.FC<{ x: number; y: number; color: string; emoji: string; escala?: number; pulso?: number }> = ({ x, y, color, emoji, escala = 1, pulso = 0 }) => (
  <div style={{ position: "absolute", left: x - 46, top: y - 112, width: 92, height: 112, scale: String(escala), transformOrigin: "50% 100%" }}>
    <div
      style={{
        position: "absolute",
        left: 46 - 60 - pulso * 30,
        top: 112 - 20 - pulso * 10,
        width: 120 + pulso * 60,
        height: 40 + pulso * 20,
        borderRadius: "50%",
        background: color,
        opacity: 0.35 * (1 - pulso),
      }}
    />
    <svg width={92} height={112} viewBox="0 0 92 112" style={{ position: "absolute", inset: 0 }}>
      <path d="M46 110 C46 110 6 66 6 42 A40 40 0 0 1 86 42 C86 66 46 110 46 110 Z" fill={color} stroke="white" strokeWidth={5} />
    </svg>
    <div style={{ position: "absolute", left: 0, top: 14, width: 92, textAlign: "center", fontSize: 40, fontFamily: EMOJI }}>{emoji}</div>
  </div>
);

export const BarraBusqueda: React.FC<{ texto: string; cursor: boolean; escala?: number }> = ({ texto, cursor, escala = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: 60,
      right: 60,
      top: 150,
      height: 120,
      borderRadius: 60,
      background: "#1a2236",
      boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
      display: "flex",
      alignItems: "center",
      padding: "0 40px",
      gap: 24,
      scale: String(escala),
      fontFamily: UI,
    }}
  >
    <svg width={46} height={46} viewBox="0 0 24 24">
      <circle cx={10} cy={10} r={7} stroke="#9fb0d6" strokeWidth={2.5} fill="none" />
      <path d="M15 15 L21 21" stroke="#9fb0d6" strokeWidth={2.5} strokeLinecap="round" />
    </svg>
    <span style={{ fontSize: 48, color: texto ? "white" : "#7d89a6", fontWeight: 500 }}>
      {texto || "Buscar aquí"}
      <span style={{ display: "inline-block", width: 4, height: 52, marginLeft: 4, background: C.turquesa, verticalAlign: "middle", opacity: cursor ? 1 : 0 }} />
    </span>
  </div>
);

export const Estrellas: React.FC<{ nota: number; size?: number; color?: string }> = ({ nota, size = 34, color = C.oro }) => (
  <span style={{ fontFamily: "DejaVu Sans", fontSize: size, letterSpacing: 2 }}>
    {[0, 1, 2, 3, 4].map((i) => (
      <span key={i} style={{ color: i < Math.round(nota) ? color : "#3a4560" }}>
        ★
      </span>
    ))}
  </span>
);

export const Resultado: React.FC<{
  nombre: string;
  nota: string;
  resenas: string;
  emoji: string;
  acento: string;
  style?: React.CSSProperties;
  elegido?: number;
  apagado?: number;
}> = ({ nombre, nota, resenas, emoji, acento, style, elegido = 0, apagado = 0 }) => (
  <div
    style={{
      position: "relative",
      display: "flex",
      alignItems: "center",
      gap: 30,
      background: "#141c2e",
      borderRadius: 40,
      padding: "30px 34px",
      border: `4px solid ${elegido > 0 ? C.oro : "rgba(255,255,255,0.08)"}`,
      boxShadow: elegido > 0 ? `0 0 ${60 * elegido}px rgba(255,197,49,${0.5 * elegido})` : "0 20px 40px rgba(0,0,0,0.4)",
      filter: apagado > 0 ? `grayscale(${apagado}) brightness(${1 - apagado * 0.45})` : undefined,
      fontFamily: UI,
      ...style,
    }}
  >
    <div style={{ width: 130, height: 130, borderRadius: 30, background: acento, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 70, fontFamily: EMOJI }}>{emoji}</div>
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: 44, fontWeight: 800, color: "white" }}>{nombre}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 8 }}>
        <span style={{ fontSize: 40, fontWeight: 700, color: "white" }}>{nota}</span>
        <Estrellas nota={parseFloat(nota.replace(",", "."))} />
        <span style={{ fontSize: 36, color: C.gris }}>({resenas})</span>
      </div>
      <div style={{ fontSize: 30, color: C.gris, marginTop: 6 }}>Restaurante · Melilla</div>
    </div>
    {elegido > 0 ? (
      <div
        style={{
          position: "absolute",
          right: -18,
          top: -30,
          background: C.oro,
          color: "#141c2e",
          fontWeight: 900,
          fontSize: 34,
          padding: "10px 22px",
          borderRadius: 30,
          scale: String(elegido),
        }}
      >
        ✓ ELEGIDO
      </div>
    ) : null}
  </div>
);

/** Burbuja de chat genérica. */
export const Burbuja: React.FC<{ autor: string; texto: string; color: string; escribiendo?: boolean; style?: React.CSSProperties; gris?: number }> = ({
  autor,
  texto,
  color,
  escribiendo,
  style,
  gris = 0,
}) => (
  <div style={{ display: "flex", gap: 22, alignItems: "flex-end", fontFamily: UI, filter: gris ? `grayscale(${gris}) brightness(${1 - gris * 0.4})` : undefined, ...style }}>
    <div style={{ width: 86, height: 86, borderRadius: 43, background: color, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 800, fontSize: 40 }}>
      {autor[0]}
    </div>
    <div style={{ background: "#1e273d", borderRadius: "36px 36px 36px 8px", padding: "24px 32px", maxWidth: 720 }}>
      <div style={{ fontSize: 30, fontWeight: 700, color }}>{autor}</div>
      {escribiendo ? (
        <div style={{ fontSize: 50, color: "#9aa5c0", letterSpacing: 6, lineHeight: 1 }}>• • •</div>
      ) : (
        <div style={{ fontSize: 42, color: "white", lineHeight: 1.25, marginTop: 4 }}>{texto}</div>
      )}
    </div>
  </div>
);
