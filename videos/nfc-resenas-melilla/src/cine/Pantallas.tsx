import React from "react";
import { AbsoluteFill } from "remotion";

const F = "Inter, 'Noto Color Emoji', sans-serif";

/** Pantallas del móvil (interfaz genérica, sin marcas) que se usan como textura en el 3D. */
export const Pantalla: React.FC<{ variante: "bloqueo" | "resena" }> = ({ variante }) => {
  if (variante === "bloqueo") {
    return (
      <AbsoluteFill style={{ background: "radial-gradient(circle at 30% 20%, #2a3f9e, #0a0f2e 55%, #04060f)", fontFamily: F, color: "white", alignItems: "center" }}>
        <div style={{ marginTop: 210, fontSize: 40, fontWeight: 500, opacity: 0.85 }}>sábado, 12 de diciembre</div>
        <div style={{ fontSize: 230, fontWeight: 300, letterSpacing: -8, lineHeight: 1 }}>21:47</div>
        <div style={{ position: "absolute", bottom: 120, width: 220, height: 10, borderRadius: 10, background: "rgba(255,255,255,0.8)" }} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: "#ffffff", fontFamily: F, color: "#111", alignItems: "center" }}>
      <div style={{ width: "100%", height: 120, display: "flex", justifyContent: "space-between", alignItems: "flex-end", padding: "0 60px", fontSize: 36, fontWeight: 600 }}>
        <span>21:47</span>
        <span>●●●</span>
      </div>
      <div style={{ marginTop: 90, width: 220, height: 220, borderRadius: 60, background: "linear-gradient(135deg,#1f45c8,#2ee6d6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 120 }}>
        🍽️
      </div>
      <div style={{ marginTop: 40, fontSize: 64, fontWeight: 800 }}>Tu Negocio</div>
      <div style={{ marginTop: 12, fontSize: 38, color: "#666" }}>📍 Melilla</div>
      <div style={{ marginTop: 80, fontSize: 44, fontWeight: 600, color: "#333" }}>¿Qué tal tu experiencia?</div>
      {/* huecos donde aterrizan las estrellas 3D */}
      <div style={{ marginTop: 50, display: "flex", gap: 22 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} style={{ fontSize: 100, color: "#d9dde6", fontFamily: "DejaVu Sans" }}>★</span>
        ))}
      </div>
      <div style={{ marginTop: 70, width: 560, height: 220, borderRadius: 30, border: "4px solid #e3e6ee", padding: 30, fontSize: 36, color: "#9aa0ad" }}>
        Cuenta tu experiencia…
      </div>
      <div style={{ marginTop: 60, background: "#1f45c8", color: "white", fontSize: 44, fontWeight: 800, padding: "30px 120px", borderRadius: 60 }}>Publicar</div>
    </AbsoluteFill>
  );
};
