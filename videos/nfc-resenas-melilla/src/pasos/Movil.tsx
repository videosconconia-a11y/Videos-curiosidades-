import React from "react";
import { interpolate } from "remotion";
import { EMOJI, P, TEXTO, clamp } from "./comun";

export const MOVIL_W = 540;
export const MOVIL_H = 900;

/** Móvil genérico plano (sin marca), con barra de estado. */
export const Movil: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; apagado?: number }> = ({ children, style, apagado = 0 }) => (
  <div
    style={{
      position: "absolute",
      width: MOVIL_W,
      height: MOVIL_H,
      borderRadius: 84,
      background: P.tinta,
      padding: 16,
      boxShadow: "0 30px 60px rgba(15,27,58,0.18)",
      ...style,
    }}
  >
    <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 68, background: P.blanco, overflow: "hidden", fontFamily: TEXTO }}>
      <div style={{ position: "absolute", top: 18, left: 0, right: 0, display: "flex", justifyContent: "space-between", padding: "0 46px", fontSize: 26, fontWeight: 700, color: P.tinta, zIndex: 5 }}>
        <span>9:41</span>
        <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <span style={{ width: 30, height: 16, borderRadius: 5, border: `3px solid ${P.tinta}`, display: "inline-block" }} />
        </span>
      </div>
      <div style={{ position: "absolute", top: 16, left: "50%", translate: "-50% 0", width: 150, height: 40, borderRadius: 20, background: P.tinta, zIndex: 6 }} />
      <div style={{ position: "absolute", inset: 0, paddingTop: 80 }}>{children}</div>
      {apagado > 0 ? <div style={{ position: "absolute", inset: 0, background: P.fondo, opacity: apagado * 0.6, zIndex: 10 }} /> : null}
    </div>
  </div>
);

/** Indicador de toque: círculo de tinta con onda al pulsar. */
export const Dedo: React.FC<{ x: number; y: number; toque: number; o?: number }> = ({ x, y, toque, o = 1 }) => (
  <>
    {toque > 0 && toque < 1 ? (
      <div
        style={{
          position: "absolute",
          left: x - 70,
          top: y - 70,
          width: 140,
          height: 140,
          borderRadius: 70,
          border: `5px solid ${P.azul}`,
          scale: String(0.4 + 1.1 * toque),
          opacity: (1 - toque) * o,
          zIndex: 20,
        }}
      />
    ) : null}
    <div
      style={{
        position: "absolute",
        left: x - 34,
        top: y - 34,
        width: 68,
        height: 68,
        borderRadius: 34,
        background: "rgba(15,27,58,0.28)",
        border: "3px solid rgba(255,255,255,0.9)",
        scale: String(toque > 0 && toque < 0.25 ? 0.82 : 1),
        opacity: o,
        zIndex: 20,
      }}
    />
  </>
);

export const toqueDe = (frame: number, en: number, fps: number) => interpolate(frame, [en, en + 0.4 * fps], [0, 1], clamp);

// ------------------------------------------------------------------ pantallas de cada paso
const ICONOS = ["#F4C7B8", "#BFD8C9", "#C9D3F2", "#F2E2B0", "#D8C8EE", "#B8DDE6", "#F0C9DA", "#CFE3B4", "#E6D3C2", "#C4CCDB", "#F5D6A8", "#BCC9E8", "#D9E4C8", "#EBC3C3", "#C8E0EA", "#E2D7F0"];

/** Paso 1: pantalla de inicio; se pulsa la app de mapas (icono genérico). */
export const PantallaInicio: React.FC<{ toque: number }> = ({ toque }) => (
  <div style={{ padding: "50px 44px", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "38px 30px" }}>
    {ICONOS.map((c, i) => {
      const mapa = i === 5;
      return (
        <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 88,
              height: 88,
              borderRadius: 24,
              background: mapa ? P.azul : c,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              scale: String(mapa && toque > 0 && toque < 0.3 ? 0.88 : 1),
            }}
          >
            {mapa ? (
              <svg width={50} height={50} viewBox="0 0 24 24">
                <path d="M12 22s7-7.2 7-12.5A7 7 0 0 0 5 9.5C5 14.8 12 22 12 22z" fill="white" />
                <circle cx={12} cy={9.5} r={2.6} fill={P.azul} />
              </svg>
            ) : null}
          </div>
          <div style={{ width: mapa ? 70 : 56, height: 10, borderRadius: 5, background: mapa ? P.tinta : P.grisClaro }} />
        </div>
      );
    })}
  </div>
);

/** Paso 2: búsqueda con teclado. */
export const PantallaBuscar: React.FC<{ texto: string; tecla: number }> = ({ texto, tecla }) => (
  <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
    <div style={{ margin: "30px 34px", height: 96, borderRadius: 48, background: P.grisClaro, display: "flex", alignItems: "center", padding: "0 34px", gap: 18 }}>
      <svg width={36} height={36} viewBox="0 0 24 24">
        <circle cx={10} cy={10} r={7} stroke={P.gris} strokeWidth={2.6} fill="none" />
        <path d="M15 15 L21 21" stroke={P.gris} strokeWidth={2.6} strokeLinecap="round" />
      </svg>
      <span style={{ fontSize: 38, fontWeight: 500, color: texto ? P.tinta : P.gris }}>
        {texto || "Buscar"}
        <span style={{ display: "inline-block", width: 3, height: 40, background: P.azul, marginLeft: 3, verticalAlign: "middle" }} />
      </span>
    </div>
    <div style={{ flex: 1 }} />
    <div style={{ background: "#E8EBF1", padding: "22px 12px 50px", display: "flex", flexDirection: "column", gap: 14 }}>
      {[10, 9, 7].map((n, r) => (
        <div key={r} style={{ display: "flex", justifyContent: "center", gap: 8 }}>
          {Array.from({ length: n }).map((_, c) => {
            const idx = r * 10 + c;
            return <div key={c} style={{ width: 42, height: 62, borderRadius: 10, background: idx === tecla ? P.azulClaro : P.blanco, boxShadow: "0 2px 0 rgba(15,27,58,0.12)" }} />;
          })}
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "center" }}>
        <div style={{ width: 300, height: 62, borderRadius: 10, background: P.blanco, boxShadow: "0 2px 0 rgba(15,27,58,0.12)" }} />
      </div>
    </div>
  </div>
);

const Fila: React.FC<{ nombre: string; detalle: string; marcado?: number }> = ({ nombre, detalle, marcado = 0 }) => (
  <div
    style={{
      margin: "0 30px",
      padding: "26px 28px",
      borderRadius: 30,
      border: `4px solid ${marcado > 0 ? P.azul : P.grisClaro}`,
      background: marcado > 0 ? P.azulClaro : P.blanco,
      display: "flex",
      gap: 22,
      alignItems: "center",
    }}
  >
    <div style={{ width: 84, height: 84, borderRadius: 22, background: "#E7D7C3", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 46, fontFamily: EMOJI }}>☕</div>
    <div>
      <div style={{ fontSize: 34, fontWeight: 700, color: P.tinta }}>{nombre}</div>
      <div style={{ fontSize: 26, color: P.gris, marginTop: 4 }}>{detalle}</div>
    </div>
  </div>
);

/** Paso 3: resultados; se elige el bueno. */
export const PantallaResultados: React.FC<{ marcado: number }> = ({ marcado }) => (
  <div style={{ paddingTop: 30, display: "flex", flexDirection: "column", gap: 22 }}>
    <div style={{ margin: "0 34px 8px", height: 80, borderRadius: 40, background: P.grisClaro, display: "flex", alignItems: "center", padding: "0 30px", fontSize: 32, color: P.tinta }}>Bar de Melilla</div>
    <Fila nombre="Bar Puerto" detalle="Bar · 1,2 km" />
    <Fila nombre="Tu Bar" detalle="Bar · 350 m" marcado={marcado} />
    <Fila nombre="Bar Plaza" detalle="Bar · 2,4 km" />
    <Fila nombre="Bar Avenida" detalle="Bar · 3,1 km" />
  </div>
);

/** Paso 4: ficha del local con desplazamiento largo hasta las reseñas. */
export const PantallaFicha: React.FC<{ scroll: number }> = ({ scroll }) => (
  <div style={{ translate: `0 ${-scroll}px` }}>
    <div style={{ height: 300, background: "#E7D7C3", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 150, fontFamily: EMOJI }}>☕</div>
    <div style={{ padding: "26px 36px" }}>
      <div style={{ fontSize: 46, fontWeight: 700, color: P.tinta }}>Tu Bar</div>
      <div style={{ fontSize: 28, color: P.gris, marginTop: 6 }}>Bar · Melilla</div>
      <div style={{ display: "flex", gap: 14, marginTop: 26 }}>
        {["Cómo llegar", "Llamar", "Guardar"].map((b) => (
          <div key={b} style={{ padding: "16px 22px", borderRadius: 30, border: `3px solid ${P.grisClaro}`, fontSize: 24, fontWeight: 700, color: P.azul }}>
            {b}
          </div>
        ))}
      </div>
      {["Horario", "Dirección", "Teléfono", "Sitio web", "Fotos", "Menú", "Horas punta", "Preguntas"].map((r) => (
        <div key={r} style={{ display: "flex", gap: 20, alignItems: "center", padding: "30px 0", borderBottom: `2px solid ${P.grisClaro}` }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: P.grisClaro }} />
          <div>
            <div style={{ fontSize: 30, fontWeight: 700, color: P.tinta }}>{r}</div>
            <div style={{ width: 220, height: 12, borderRadius: 6, background: P.grisClaro, marginTop: 10 }} />
          </div>
        </div>
      ))}
      <div style={{ padding: "34px 0", fontSize: 36, fontWeight: 700, color: P.tinta }}>Reseñas</div>
    </div>
  </div>
);

/** Paso 5: sección de reseñas con el botón para escribir una. */
export const PantallaEscribir: React.FC<{ pulsando: number }> = ({ pulsando }) => (
  <div style={{ padding: "40px 36px" }}>
    <div style={{ fontSize: 44, fontWeight: 700, color: P.tinta }}>Reseñas</div>
    {[5, 4, 3, 2, 1].map((n, i) => (
      <div key={n} style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 16 }}>
        <span style={{ width: 20, fontSize: 26, color: P.gris }}>{n}</span>
        <div style={{ flex: 1, height: 14, borderRadius: 7, background: P.grisClaro }}>
          <div style={{ width: `${[38, 22, 12, 6, 4][i]}%`, height: "100%", borderRadius: 7, background: P.gris }} />
        </div>
      </div>
    ))}
    <div style={{ display: "flex", justifyContent: "center", marginTop: 60 }}>
      <div
        style={{
          padding: "28px 50px",
          borderRadius: 50,
          border: `4px solid ${P.azul}`,
          color: P.azul,
          fontSize: 34,
          fontWeight: 700,
          scale: String(1 + 0.04 * pulsando),
        }}
      >
        Escribir una reseña
      </div>
    </div>
    {[0, 1].map((i) => (
      <div key={i} style={{ display: "flex", gap: 18, marginTop: 50 }}>
        <div style={{ width: 64, height: 64, borderRadius: 32, background: P.grisClaro }} />
        <div style={{ flex: 1 }}>
          <div style={{ width: 180, height: 16, borderRadius: 8, background: P.grisClaro }} />
          <div style={{ width: "90%", height: 12, borderRadius: 6, background: P.grisClaro, marginTop: 14 }} />
          <div style={{ width: "70%", height: 12, borderRadius: 6, background: P.grisClaro, marginTop: 10 }} />
        </div>
      </div>
    ))}
  </div>
);

/** Notificación genérica de mensaje que tapa la pantalla. */
export const Notificacion: React.FC<{ p: number }> = ({ p }) => (
  <div
    style={{
      position: "absolute",
      left: 20,
      right: 20,
      top: 70,
      translate: `0 ${(1 - p) * -260}px`,
      background: "rgba(255,255,255,0.97)",
      borderRadius: 34,
      padding: "24px 26px",
      display: "flex",
      gap: 20,
      alignItems: "center",
      boxShadow: "0 18px 40px rgba(15,27,58,0.22)",
      zIndex: 8,
      fontFamily: TEXTO,
    }}
  >
    <div style={{ width: 76, height: 76, borderRadius: 38, background: "#7BC59A", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, fontWeight: 700 }}>M</div>
    <div style={{ flex: 1 }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontSize: 30, fontWeight: 700, color: P.tinta }}>Mamá</span>
        <span style={{ fontSize: 24, color: P.gris }}>ahora</span>
      </div>
      <div style={{ fontSize: 28, color: P.tinta, marginTop: 4 }}>
        ¿A qué hora venís a comer? <span style={{ fontFamily: EMOJI }}>🍲</span>
      </div>
    </div>
  </div>
);

/** Pasos 6 y 7, que ya no llegan: puntuar y publicar en gris. */
export const PantallaPuntuar: React.FC = () => (
  <div style={{ padding: "60px 36px", display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
    <div style={{ fontSize: 38, fontWeight: 700, color: P.gris }}>Tu Bar</div>
    <div style={{ display: "flex", gap: 14 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} style={{ fontFamily: "DejaVu Sans", fontSize: 76, color: P.grisClaro }}>
          ★
        </span>
      ))}
    </div>
    <div style={{ width: "100%", height: 220, borderRadius: 28, border: `3px solid ${P.grisClaro}` }} />
  </div>
);
export const PantallaPublicar: React.FC = () => (
  <div style={{ padding: "60px 36px", display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
    <div style={{ width: "100%", height: 300, borderRadius: 28, border: `3px solid ${P.grisClaro}` }} />
    <div style={{ padding: "26px 110px", borderRadius: 50, background: P.grisClaro, color: P.gris, fontSize: 36, fontWeight: 700 }}>Publicar</div>
  </div>
);

/** Pantalla de valoración tras el toque NFC (interfaz genérica). */
export const PantallaValorar: React.FC<{ llenas: number[]; publicar: number; hecho: number }> = ({ llenas, publicar, hecho }) => (
  <div style={{ padding: "50px 36px", display: "flex", flexDirection: "column", alignItems: "center" }}>
    <div style={{ width: 130, height: 130, borderRadius: 34, background: "#E7D7C3", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 76, fontFamily: EMOJI }}>☕</div>
    <div style={{ fontSize: 42, fontWeight: 700, color: P.tinta, marginTop: 20 }}>Tu Bar</div>
    <div style={{ fontSize: 26, color: P.gris, marginTop: 4 }}>¿Qué tal tu experiencia?</div>
    <div style={{ display: "flex", gap: 8, marginTop: 40 }}>
      {llenas.map((p, i) => (
        <span
          key={i}
          style={{
            fontFamily: "DejaVu Sans",
            fontSize: 84,
            lineHeight: 1,
            color: p > 0 ? P.oro : P.grisClaro,
            display: "inline-block",
            scale: String(p > 0 ? 0.7 + 0.3 * p + 0.2 * Math.sin(Math.min(1, p) * Math.PI) : 1),
          }}
        >
          ★
        </span>
      ))}
    </div>
    <div style={{ width: "100%", height: 150, borderRadius: 26, border: `3px solid ${P.grisClaro}`, marginTop: 40, padding: 22, fontSize: 28, color: P.gris }}>Cuenta tu experiencia (opcional)</div>
    <div
      style={{
        marginTop: 36,
        padding: "26px 0",
        width: "100%",
        textAlign: "center",
        borderRadius: 50,
        background: hecho > 0.5 ? "#18A16B" : P.azul,
        color: P.blanco,
        fontSize: 36,
        fontWeight: 700,
        scale: String(publicar),
      }}
    >
      {hecho > 0.5 ? "✓ Publicada" : "Publicar"}
    </div>
  </div>
);
