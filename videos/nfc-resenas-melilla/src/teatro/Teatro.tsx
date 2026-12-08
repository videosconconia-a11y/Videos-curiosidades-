import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { Decorado, EMOJI, esc, evf, F, Foco, Grano, ip, muelle, pf, Pop, Publico, T, TARJETA, Telones, Vineta, clamp } from "./comun";
import { staticFile } from "remotion";

/**
 * «LA OBRA» — una tragicomedia en cinco actos con entreacto.
 * Cada acto es un género con su propia luz, tipografía, música, perspectiva de cámara y transición:
 *   Telón (terciopelo y foco) → I Cine negro (blanco y negro, persianas, lluvia, plano holandés)
 *   → II Cine mudo (sepia, rótulos intercalados, parpadeo, cámara acelerada) → III Western (atardecer, duelo de miradas)
 *   → Entreacto (años 50, isométrico) → IV Ciencia ficción (synthwave, rejilla 3D, holograma)
 *   → V Musical (marquesina de bombillas, focos de colores) → Fin (telón y rosas) → Entradas «like» y «síguenos».
 */

const GOLD = "#F5C542";

// ------------------------------------------------------------------ TELÓN
const ETelon: React.FC = () => {
  const frame = useCurrentFrame();
  const [abre] = evf("abre", "telon");
  const [trag] = evf("tragedia", "telon");
  const apertura = ip(frame, [abre - 4, abre + 40], [0, 0.82], Easing.inOut(Easing.cubic));
  const focoX = interpolate(frame, [0, 60, 140], [250, 760, 540], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const cero = pf("l0", 11, "telon");
  return (
    <AbsoluteFill style={{ background: "#0A0406", scale: String(interpolate(frame, [0, 277], [1, 1.07])) }}>
      {/* decorado detrás del telón */}
      <Decorado filtro="saturate(1.2) brightness(1.05) sepia(0.25)" escala={1.05} />
      <AbsoluteFill style={{ background: "linear-gradient(transparent 55%, rgba(10,4,6,0.9))" }} />
      <Pop en={abre + 20} style={{ left: 0, right: 0, top: 360, textAlign: "center" }}>
        <div style={{ fontFamily: F.limelight, fontSize: 64, color: GOLD, textShadow: "0 6px 0 #5A0711, 0 0 40px rgba(0,0,0,0.9)", letterSpacing: 2, lineHeight: 1.1 }}>NFC MELILLA<br />PRESENTA</div>
      </Pop>
      <Telones apertura={apertura} />
      {/* foco sobre el telón */}
      <div style={{ position: "absolute", left: focoX - 380, top: 420, width: 760, height: 760, borderRadius: 380, background: "radial-gradient(circle, rgba(255,230,170,0.42), rgba(255,230,170,0.08) 60%, transparent 70%)", mixBlendMode: "screen", opacity: 1 - apertura }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 520, textAlign: "center", opacity: ip(frame, [trag - 4, trag + 8], [0, 1]) * (1 - apertura * 1.3) }}>
        <div style={{ fontFamily: F.fellI, fontSize: 62, color: "#F3E3C3" }}>la</div>
        <div style={{ fontFamily: F.playfair, fontStyle: "italic", fontWeight: 900, fontSize: 168, color: GOLD, lineHeight: 0.95, textShadow: "0 8px 0 #3A0309, 0 0 50px rgba(0,0,0,0.8)" }}>Tragedia</div>
        <div style={{ fontFamily: F.fellI, fontSize: 58, color: "#F3E3C3", marginTop: 10 }}>de un negocio perfecto</div>
      </div>
      <Pop en={cero - 4} hasta={abre} style={{ left: 0, right: 0, top: 930, display: "flex", justifyContent: "center" }} rot={-3}>
        <div style={{ fontFamily: F.abril, fontSize: 84, color: "#1A0306", background: GOLD, padding: "6px 40px 14px", borderRadius: 14, boxShadow: "0 10px 0 #8A6512" }}>☆ 0 reseñas ☆</div>
      </Pop>
      {/* candilejas */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1560, height: 40, display: "flex", justifyContent: "space-around" }}>
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} style={{ width: 40, height: 22, borderRadius: "20px 20px 4px 4px", background: "#FFE6A8", boxShadow: "0 -20px 60px 20px rgba(255,220,140,0.45)" }} />
        ))}
      </div>
      <Publico />
      <Vineta fuerza={0.75} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ ACTO I · CINE NEGRO
const Silueta: React.FC<{ style?: React.CSSProperties; color?: string }> = ({ style, color = "#000" }) => (
  <svg width={300} height={520} viewBox="0 0 300 520" style={style}>
    <path d="M70 120 Q150 90 230 120 L215 135 L85 135 Z" fill={color} />
    <rect x={105} y={60} width={90} height={70} rx={12} fill={color} />
    <ellipse cx={150} cy={170} rx={50} ry={55} fill={color} />
    <path d="M60 520 L75 260 Q90 215 150 210 Q210 215 225 260 L240 520 Z" fill={color} />
    <path d="M100 230 L150 330 L200 230" fill="none" stroke="#444" strokeWidth={5} />
  </svg>
);

const ActoTitulo: React.FC<{ n: string; genero: string; enGenero: number; estilo: "noir" | "mudo" | "oeste" | "futuro" | "musical" | "entreacto" }> = ({ n, genero, enGenero, estilo }) => {
  const frame = useCurrentFrame();
  const sale = ip(frame, [enGenero + 45, enGenero + 55], [1, 0], Easing.in(Easing.cubic));
  if (frame > enGenero + 56) return null;
  const comun: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: 230, textAlign: "center", opacity: sale };
  if (estilo === "noir") {
    const letras = Math.floor(ip(frame, [4, 24], [0, 8], (t) => t));
    return (
      <div style={comun}>
        <div style={{ fontFamily: F.elite, fontSize: 78, color: "#EEE", letterSpacing: 6 }}>{`ACTO ${n}`.slice(0, letras)}</div>
        <Pop en={enGenero} style={{ left: 0, right: 0, top: 110, display: "flex", justifyContent: "center" }} rot={-4}>
          <div style={{ fontFamily: F.elite, fontSize: 104, color: "#000", background: "#F2F2F2", padding: "4px 36px 10px", boxShadow: "12px 12px 0 #000" }}>CINE NEGRO</div>
        </Pop>
      </div>
    );
  }
  if (estilo === "oeste")
    return (
      <div style={comun}>
        <Pop en={4} style={{ left: 140, right: 140, top: 0 }} rot={-3}>
          <div style={{ background: "linear-gradient(#8B5A2B, #5C3A1A)", border: "10px solid #3A220E", borderRadius: 10, padding: "16px 20px 22px", boxShadow: "0 16px 30px rgba(0,0,0,0.5)" }}>
            <div style={{ fontFamily: F.rye, fontSize: 50, color: "#F7D9A0" }}>ACTO {n}</div>
            <div style={{ fontFamily: F.rye, fontSize: 92, color: "#FFE8C2", lineHeight: 1.05, opacity: ip(frame, [enGenero - 2, enGenero + 6], [0, 1]) }}>{genero}</div>
          </div>
        </Pop>
      </div>
    );
  if (estilo === "futuro") {
    const parpadeo = frame < enGenero + 12 ? (Math.floor(frame / 3) % 2 ? 0.3 : 1) : 1;
    return (
      <div style={comun}>
        <div style={{ fontFamily: F.orbitron, fontSize: 60, color: "#7DF9FF", letterSpacing: 18, textShadow: "0 0 20px #00E5FF", opacity: ip(frame, [4, 14], [0, 1]) }}>ACTO {n}</div>
        <div style={{ fontFamily: F.monoton, fontSize: 104, color: "#FFD1F5", textShadow: "0 0 12px #FF2BD6, 0 0 40px #FF2BD6, 0 0 80px #B5179E", opacity: frame >= enGenero ? parpadeo : 0, marginTop: 10, lineHeight: 1.1 }}>{genero}</div>
      </div>
    );
  }
  if (estilo === "musical")
    return (
      <div style={comun}>
        <div style={{ fontFamily: F.limelight, fontSize: 64, color: GOLD, letterSpacing: 10, opacity: ip(frame, [4, 12], [0, 1]) }}>ACTO {n}</div>
      </div>
    );
  return null;
};

const ENoir: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [genero] = evf("genero", "noir");
  const [cliente] = evf("cliente", "noir");
  const [des] = evf("desaparece", "noir");
  const se = ip(frame, [des, des + 30], [0, 1], Easing.in(Easing.quad));
  const pc = muelle(frame, cliente - 6, fps, 14, 160);
  return (
    <AbsoluteFill style={{ background: "#000", rotate: "-5deg", scale: String(1.12 + frame * 0.0004) }}>
      <AbsoluteFill style={{ perspective: 1400 }}>
        <AbsoluteFill style={{ transform: "rotateX(10deg)", transformOrigin: "50% 100%" }}>
          <Decorado filtro="grayscale(1) contrast(1.7) brightness(0.55)" x={-300 + frame * 0.6} escala={1.1} />
        </AbsoluteFill>
      </AbsoluteFill>
      {/* sombras de persiana */}
      <AbsoluteFill style={{ background: "repeating-linear-gradient(-28deg, rgba(0,0,0,0.85) 0 46px, transparent 46px 92px)", translate: `${Math.sin(frame / 40) * 20}px 0`, mixBlendMode: "multiply" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 70% 40%, rgba(255,255,255,0.28), transparent 55%)", mixBlendMode: "screen" }} />
      {/* lluvia */}
      {Array.from({ length: 70 }).map((_, i) => {
        const x = random(`x${i}`) * 1300 - 100;
        const v = 40 + random(`v${i}`) * 30;
        const y = ((frame * v + random(`y${i}`) * 2200) % 2300) - 200;
        return <div key={i} style={{ position: "absolute", left: x + y * 0.2, top: y, width: 3, height: 70, background: "rgba(220,220,220,0.35)", rotate: "-12deg" }} />;
      })}
      {/* mesa y cliente */}
      {frame >= cliente - 6 ? (
        <div style={{ position: "absolute", left: 240, top: 860, opacity: Math.min(1, pc * 2) * (1 - se), filter: `blur(${se * 18}px)`, translate: `${se * 120}px ${-se * 60}px` }}>
          <Silueta />
        </div>
      ) : null}
      {frame >= cliente - 6 ? (
        <div style={{ position: "absolute", left: 160, top: 1260, width: 560, height: 40, background: "#111", borderTop: "6px solid #DDD", opacity: Math.min(1, pc * 2) }}>
          <div style={{ position: "absolute", left: 200, top: -66, width: 160, height: 60, borderRadius: "0 0 80px 80px", background: "#EEE" }} />
          {[0, 1, 2].map((k) => (
            <div key={k} style={{ position: "absolute", left: 230 + k * 40, top: -130 - ((frame + k * 10) % 40) * 1.5, width: 12, height: 50, borderRadius: 6, background: "rgba(255,255,255,0.35)", filter: "blur(4px)", opacity: 1 - ((frame + k * 10) % 40) / 40 }} />
          ))}
        </div>
      ) : null}
      <Pop en={des + 10} style={{ left: 520, top: 1040 }} rot={6}>
        <div style={{ fontFamily: F.elite, fontSize: 52, color: "#000", background: "#F0EDE4", padding: "16px 26px", boxShadow: "10px 10px 0 rgba(0,0,0,0.8)", lineHeight: 1.1 }}>
          …sin dejar
          <br />
          rastro.
        </div>
      </Pop>
      <ActoTitulo n="I" genero="CINE NEGRO" enGenero={genero} estilo="noir" />
      <Grano fuerza={0.16} />
      <Vineta fuerza={0.9} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ ACTO II · CINE MUDO
const Rotulo: React.FC<{ children: React.ReactNode; tam?: number }> = ({ children, tam = 92 }) => (
  <AbsoluteFill style={{ background: "#0B0906", alignItems: "center", justifyContent: "center" }}>
    <div style={{ position: "absolute", inset: 120, border: "6px solid #E9DFC8", outline: "2px solid #E9DFC8", outlineOffset: -24, borderRadius: 30 }} />
    {["❦", "❦"].map((c, i) => (
      <div key={i} style={{ position: "absolute", top: i ? 1620 : 170, fontFamily: F.fell, fontSize: 90, color: "#E9DFC8", rotate: i ? "180deg" : "0deg" }}>{c}</div>
    ))}
    <div style={{ fontFamily: F.fellI, fontSize: tam, color: "#F3EAD6", textAlign: "center", padding: "0 180px", lineHeight: 1.15 }}>{children}</div>
  </AbsoluteFill>
);

const Persona: React.FC<{ color?: string; sombrero?: boolean; style?: React.CSSProperties; paso?: number }> = ({ color = "#1E1810", sombrero = false, style, paso = 0 }) => (
  <svg width={160} height={420} viewBox="0 0 160 420" style={style}>
    {sombrero ? <rect x={45} y={0} width={70} height={45} fill={color} /> : null}
    {sombrero ? <rect x={25} y={40} width={110} height={10} fill={color} /> : null}
    <circle cx={80} cy={80} r={36} fill={color} />
    <rect x={40} y={120} width={80} height={160} rx={20} fill={color} />
    <rect x={45} y={270} width={26} height={140} rx={10} fill={color} style={{ transformOrigin: "58px 275px", rotate: `${Math.sin(paso) * 25}deg` }} />
    <rect x={89} y={270} width={26} height={140} rx={10} fill={color} style={{ transformOrigin: "102px 275px", rotate: `${-Math.sin(paso) * 25}deg` }} />
  </svg>
);

const EMudo: React.FC = () => {
  const frame = useCurrentFrame();
  const [genero] = evf("genero", "mudo");
  const [sup] = evf("suplica", "mudo");
  const [nadie] = evf("nadie", "mudo");
  const fc = Math.floor(frame / 4) * 4; // cámara acelerada: la acción avanza a 15 imágenes por segundo
  const brillo = 0.85 + random(`b${Math.floor(frame / 2)}`) * 0.25;
  const vaiven = (random(`w${Math.floor(frame / 2)}`) - 0.5) * 8;
  const rotulo = frame < genero + 50 ? "genero" : frame >= sup - 4 && frame < sup + 52 ? "suplica" : null;
  const pasa = ip(fc, [nadie - 30, nadie + 70], [-200, 1300], (t) => t);
  return (
    <AbsoluteFill style={{ background: "#000", translate: `${vaiven}px ${vaiven * 0.6}px` }}>
      {rotulo === "genero" ? (
        <Rotulo>
          <div style={{ fontFamily: F.fell, fontSize: 64, letterSpacing: 8 }}>ACTO II</div>
          <div style={{ fontSize: 120, opacity: frame >= genero ? 1 : 0 }}>Cine mudo</div>
        </Rotulo>
      ) : rotulo === "suplica" ? (
        <Rotulo tam={104}>«¡Una reseña, por favor!»</Rotulo>
      ) : (
        <AbsoluteFill style={{ filter: `sepia(1) contrast(1.25) brightness(${brillo})` }}>
          <Decorado filtro="grayscale(0.4)" escala={1.25} y={-120} x={160} />
          <AbsoluteFill style={{ background: "linear-gradient(transparent 60%, rgba(40,25,10,0.8))" }} />
          {/* dueño de rodillas, suplicando */}
          <div style={{ position: "absolute", left: 160, top: 980, translate: `0 ${Math.abs(Math.sin(fc / 6)) * -16}px` }}>
            <Persona sombrero={false} style={{ height: 330 }} />
            <div style={{ position: "absolute", left: 120, top: -40, fontFamily: F.fellI, fontSize: 60, color: "#2A1E10" }}>🙏</div>
          </div>
          {/* clientes que pasan sin mirar */}
          {[0, 1, 2].map((k) => (
            <div key={k} style={{ position: "absolute", left: pasa - k * 220, top: 900 }}>
              <Persona sombrero paso={fc / 3 + k} />
            </div>
          ))}
        </AbsoluteFill>
      )}
      {/* película: rayas, polvo y marco con perforaciones */}
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: random(`r${i}${Math.floor(frame / 3)}`) * 1080, top: 0, bottom: 0, width: 2, background: "rgba(255,245,220,0.35)" }} />
      ))}
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: random(`d${i}${frame}`) * 1080, top: random(`e${i}${frame}`) * 1920, width: 6 + random(`s${i}`) * 10, height: 6 + random(`t${i}`) * 10, borderRadius: 8, background: "rgba(20,10,0,0.6)" }} />
      ))}
      {[0, 1].map((lado) => (
        <div key={lado} style={{ position: "absolute", top: 0, bottom: 0, [lado ? "right" : "left"]: 0, width: 70, background: "#000", overflow: "hidden" }}>
          {Array.from({ length: 22 }).map((_, i) => (
            <div key={i} style={{ position: "absolute", left: 18, top: ((i * 96 + frame * 12) % 2112) - 96, width: 34, height: 50, borderRadius: 8, background: "#CFC3A6" }} />
          ))}
        </div>
      ))}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 50%, #000 85%)" }} />
      <Grano fuerza={0.22} cada={2} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ ACTO III · WESTERN
const Ojos: React.FC<{ etiqueta: string; estrella?: boolean; color: string }> = ({ etiqueta, estrella, color }) => {
  const frame = useCurrentFrame();
  const entorno = Math.sin(frame / 10) * 6;
  return (
    <div style={{ position: "relative", width: 1080, height: 300, background: color, overflow: "hidden", borderTop: "8px solid #1A0A02", borderBottom: "8px solid #1A0A02" }}>
      {[330, 750].map((x) => (
        <div key={x} style={{ position: "absolute", left: x - 130, top: 110, width: 260, height: 80, borderRadius: "50%", background: "#F4E6CF", overflow: "hidden", boxShadow: "inset 0 18px 0 rgba(60,25,5,0.6)" }}>
          <div style={{ position: "absolute", left: 95 + entorno, top: 10, width: 70, height: 70, borderRadius: 35, background: "#3A2412" }} />
        </div>
      ))}
      <div style={{ position: "absolute", left: 140, right: 140, top: 60, height: 30, background: "#2A1608", borderRadius: 20, rotate: "-3deg" }} />
      <div style={{ position: "absolute", left: 110, top: 226, fontFamily: F.rye, fontSize: 44, color: "#FFE8C2", textShadow: "3px 3px 0 #1A0A02" }}>{etiqueta}</div>
      {estrella ? <div style={{ position: "absolute", right: 110, top: 20, fontFamily: EMOJI, fontSize: 80 }}>⭐</div> : null}
    </div>
  );
};

const EOeste: React.FC = () => {
  const frame = useCurrentFrame();
  const [genero] = evf("genero", "oeste");
  const [rival] = evf("rival", "oeste");
  const comp = pf("l3", 7, "oeste");
  const zoom = frame >= genero ? 1 + 0.12 * ip(frame, [genero, genero + 6], [0, 1], Easing.out(Easing.cubic)) : 1;
  const bola = (frame * 7) % 1500;
  return (
    <AbsoluteFill style={{ background: "#000", scale: String(zoom) }}>
      <AbsoluteFill style={{ background: "linear-gradient(#3B0F3A 0%, #C2381E 45%, #F7A23B 70%, #FFD58A 100%)" }} />
      <div style={{ position: "absolute", left: 540 - 260, top: 820, width: 520, height: 520, borderRadius: 260, background: "radial-gradient(circle, #FFF3C4, #FFB347 70%)", boxShadow: "0 0 160px 60px rgba(255,170,60,0.6)" }} />
      <AbsoluteFill style={{ mixBlendMode: "multiply", opacity: 0.95, top: 640 }}>
        <Decorado filtro="grayscale(1) brightness(0.35) contrast(2.2)" escala={1.0} y={0} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(transparent 80%, #2A0F05)" }} />
      {/* rodadora */}
      <div style={{ position: "absolute", left: bola - 200, top: 1500 - Math.abs(Math.sin(frame / 8)) * 50, width: 150, height: 150, borderRadius: 75, border: "8px dashed #6B4320", rotate: `${frame * 9}deg`, opacity: 0.9 }} />
      {/* duelo de miradas: dos franjas horizontales tipo «spaghetti western» */}
      <div style={{ position: "absolute", left: 0, top: 640, translate: `${ip(frame, [rival - 8, rival + 4], [-1100, 0])}px 0` }}>
        <Ojos etiqueta="TÚ" color="#B8682E" />
      </div>
      <div style={{ position: "absolute", left: 0, top: 960, translate: `${ip(frame, [rival + 2, rival + 14], [1100, 0])}px 0` }}>
        <Ojos etiqueta="LA COMPETENCIA" estrella color="#8E3E1C" />
      </div>
      <Pop en={comp + 18} style={{ left: 300, top: 1240 }} rot={-5}>
        <div style={{ width: 480, background: "#F1DDB0", border: "6px solid #5C3A1A", padding: "18px 20px 22px", textAlign: "center", boxShadow: "0 16px 30px rgba(0,0,0,0.5)" }}>
          <div style={{ fontFamily: F.rye, fontSize: 64, color: "#3A220E" }}>WANTED</div>
          <div style={{ fontFamily: "DejaVu Sans", fontSize: 70, color: "#C0392B", letterSpacing: 4 }}>★★★★★</div>
          <div style={{ fontFamily: F.rye, fontSize: 30, color: "#3A220E" }}>CARGADA DE ESTRELLAS</div>
        </div>
      </Pop>
      <ActoTitulo n="III" genero="DUELO AL SOL" enGenero={genero} estilo="oeste" />
      <AbsoluteFill style={{ background: "rgba(255,140,40,0.12)", mixBlendMode: "overlay" }} />
      <Grano fuerza={0.1} />
      <Vineta fuerza={0.7} color="40,10,0" />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ ENTREACTO · AÑOS 50, ISOMÉTRICO
const EEntreacto: React.FC = () => {
  const frame = useCurrentFrame();
  const [idea] = evf("idea", "entreacto");
  const [pagar] = evf("pagar", "entreacto");
  const llega = ip(frame, [pagar - 24, pagar], [0, 1], Easing.bezier(0.5, 0, 0.2, 1));
  const ok = frame >= pagar;
  return (
    <AbsoluteFill style={{ background: "#F3E6C8" }}>
      {/* estrellas atómicas */}
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: random(`ax${i}`) * 1000, top: random(`ay${i}`) * 1800, fontFamily: F.abril, fontSize: 60 + random(`as${i}`) * 50, color: ["#E85D75", "#2BB3A8", "#F2A93B"][i % 3], rotate: `${frame * (i % 2 ? 2 : -2)}deg` }}>✦</div>
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center" }}>
        <div style={{ display: "inline-block", background: "#2BB3A8", border: "8px solid #1C2B39", borderRadius: 999, padding: "14px 60px 22px", rotate: "-4deg", boxShadow: "12px 12px 0 #1C2B39" }}>
          <span style={{ fontFamily: F.playfair, fontStyle: "italic", fontWeight: 900, fontSize: 110, color: "#FFF6E0" }}>Entreacto</span>
        </div>
        <div style={{ fontFamily: EMOJI, fontSize: 90, marginTop: 30 }}>
          <span style={{ display: "inline-block", translate: `0 ${Math.sin(frame / 6) * 14}px` }}>🍿</span> <span style={{ display: "inline-block", translate: `0 ${Math.cos(frame / 6) * 14}px` }}>🥤</span>
        </div>
      </div>
      {/* escena isométrica: dueño, idea y datáfono */}
      <div style={{ position: "absolute", left: 540, top: 1020, width: 0, height: 0 }}>
        <div style={{ position: "absolute", left: -360, top: -360, width: 720, height: 720, transform: "rotateX(55deg) rotateZ(45deg)", background: "#E85D75", border: "10px solid #1C2B39", borderRadius: 40, boxShadow: "30px 30px 0 #1C2B39", backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.15) 0 60px, transparent 60px 120px)" }} />
        {/* datáfono */}
        <div style={{ position: "absolute", left: 40, top: -240, width: 220, height: 320, background: "#1C2B39", borderRadius: 30, rotate: "-8deg", boxShadow: "16px 16px 0 rgba(0,0,0,0.25)" }}>
          <div style={{ margin: 20, height: 120, borderRadius: 14, background: ok ? "#2BD67B" : "#9FD8D2", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.abril, fontSize: 40, color: "#1C2B39" }}>{ok ? "✓ Pagado" : "))) "}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, margin: "0 30px" }}>
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} style={{ height: 28, borderRadius: 8, background: "#3E5568" }} />
            ))}
          </div>
        </div>
        {/* móvil que paga */}
        <div style={{ position: "absolute", left: 90 + (1 - llega) * 500, top: -420 - (1 - llega) * 200, width: 160, height: 290, background: "#FFF6E0", border: "10px solid #1C2B39", borderRadius: 30, rotate: `${-20 + llega * 10}deg` }} />
        {/* dueño */}
        <div style={{ position: "absolute", left: -330, top: -420 }}>
          <svg width={220} height={420} viewBox="0 0 220 420">
            <circle cx={110} cy={80} r={56} fill="#F2C9A0" stroke="#1C2B39" strokeWidth={8} />
            <path d="M60 60 Q110 0 160 60" fill="#1C2B39" />
            <circle cx={92} cy={82} r={7} fill="#1C2B39" />
            <circle cx={130} cy={82} r={7} fill="#1C2B39" />
            <path d="M90 108 Q110 122 132 108" fill="none" stroke="#1C2B39" strokeWidth={6} strokeLinecap="round" />
            <rect x={50} y={140} width={120} height={180} rx={30} fill="#F2A93B" stroke="#1C2B39" strokeWidth={8} />
            <rect x={65} y={140} width={90} height={150} rx={20} fill="#FFF6E0" stroke="#1C2B39" strokeWidth={6} />
          </svg>
          <Pop en={idea - 2} style={{ left: 190, top: -40 }} rot={10}>
            <div style={{ fontFamily: EMOJI, fontSize: 130 }}>💡</div>
          </Pop>
        </div>
      </div>
      {ok ? (
        <Pop en={pagar + 2} style={{ left: 120, top: 1300 }} rot={-3}>
          <div style={{ background: "#FFF6E0", border: "8px solid #1C2B39", borderRadius: 30, padding: "14px 36px 20px", fontFamily: F.abril, fontSize: 56, color: "#1C2B39", boxShadow: "10px 10px 0 #1C2B39" }}>
            …¿y si las reseñas fueran así?
          </div>
        </Pop>
      ) : null}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ ACTO IV · CIENCIA FICCIÓN
const Estrellas5: React.FC<{ llenas: number; tam?: number; color?: string }> = ({ llenas, tam = 60, color = "#FFD23F" }) => (
  <div style={{ display: "flex", gap: 6 }}>
    {[0, 1, 2, 3, 4].map((i) => (
      <div key={i} style={{ fontFamily: "DejaVu Sans", fontSize: tam, lineHeight: 1, color: i < llenas ? color : "rgba(255,255,255,0.25)", textShadow: i < llenas ? `0 0 16px ${color}` : "none" }}>★</div>
    ))}
  </div>
);

const EFuturo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [genero] = evf("genero", "futuro");
  const [tarjeta] = evf("tarjeta", "futuro");
  const chips = evf("chip", "futuro");
  const [toque] = evf("toque", "futuro");
  const [resena] = evf("resena", "futuro");
  const baja = muelle(frame, tarjeta - 30, fps, 14, 90);
  const giro = frame < toque ? (frame - tarjeta) * 3 : interpolate(frame, [toque - 20, toque], [(toque - 20 - tarjeta) * 3, Math.ceil(((toque - tarjeta) * 3) / 360) * 360], clamp);
  const llega = ip(frame, [toque - 16, toque], [0, 1], Easing.bezier(0.5, 0, 0.2, 1));
  const llenas = frame < resena - 20 ? 0 : Math.min(5, Math.floor((frame - resena + 20) / 5));
  const orbita = Math.sin(frame / 70) * 8;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#090018 0%, #2B0A4A 45%, #5B0F6E 58%, #090018 60%)", perspective: 1200 }}>
      <AbsoluteFill style={{ transform: `rotateY(${orbita}deg)`, transformStyle: "preserve-3d" }}>
        {/* sol de rayas */}
        <div style={{ position: "absolute", left: 540 - 300, top: 560, width: 600, height: 600, borderRadius: 300, background: "linear-gradient(#FFE66D, #FF5E9C 60%, #B5179E)", maskImage: "repeating-linear-gradient(transparent 0 6px, #000 6px 40px)", WebkitMaskImage: "linear-gradient(#000 45%, transparent 45%), repeating-linear-gradient(#000 0 30px, transparent 30px 42px)", boxShadow: "0 0 120px #FF5E9C" }} />
        {/* skyline: la foto de Melilla en duotono neón */}
        <AbsoluteFill style={{ top: 560, height: 600, overflow: "hidden", mixBlendMode: "screen", opacity: 0.55 }}>
          <Decorado filtro="grayscale(1) contrast(2) brightness(0.8) sepia(1) hue-rotate(250deg) saturate(4)" escala={0.8} y={-560} />
        </AbsoluteFill>
        {/* suelo de rejilla en perspectiva */}
        <div style={{ position: "absolute", left: -800, right: -800, top: 1150, height: 1400, transform: "rotateX(72deg)", transformOrigin: "50% 0%", backgroundImage: "linear-gradient(#FF2BD6 3px, transparent 3px), linear-gradient(90deg, #00E5FF 3px, transparent 3px)", backgroundSize: "120px 120px", backgroundPosition: `0 ${(frame * 8) % 120}px`, filter: "drop-shadow(0 0 8px #FF2BD6)" }} />
      </AbsoluteFill>
      {/* haz de luz y tarjeta que llega del futuro */}
      {frame >= tarjeta - 30 ? (
        <>
          <div style={{ position: "absolute", left: 540 - 220, top: 0, width: 440, height: 1150, background: "linear-gradient(rgba(125,249,255,0.0), rgba(125,249,255,0.35))", clipPath: "polygon(40% 0, 60% 0, 100% 100%, 0 100%)", opacity: ip(frame, [tarjeta - 30, tarjeta], [0, 1]) * (1 - llega * 0.7), mixBlendMode: "screen" }} />
          <div style={{ position: "absolute", left: 540 - 210, top: interpolate(baja, [0, 1], [-500, 520]), width: 420, height: 420, perspective: 900 }}>
            <div style={{ width: "100%", height: "100%", transform: `rotateY(${giro}deg) rotateX(8deg)`, borderRadius: 36, overflow: "hidden", boxShadow: "0 0 40px #00E5FF, 0 0 100px #FF2BD6" }}>
              <Img src={TARJETA} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          </div>
        </>
      ) : null}
      {/* paneles holográficos */}
      {["SIN PILAS", "SIN APPS"].map((t, i) => (
        <Pop key={t} en={chips[i] - 2} hasta={toque - 20} style={{ left: i ? 600 : 80, top: 1010 }} rot={i ? 4 : -4}>
          <div style={{ width: 400, padding: "18px 0 22px", textAlign: "center", fontFamily: F.orbitron, fontSize: 48, color: "#E8FDFF", border: "4px solid #00E5FF", background: "rgba(0,229,255,0.12)", boxShadow: "0 0 30px #00E5FF, inset 0 0 30px rgba(0,229,255,0.4)", backgroundImage: "repeating-linear-gradient(transparent 0 4px, rgba(0,229,255,0.15) 4px 6px)" }}>{t}</div>
        </Pop>
      ))}
      {/* móvil que toca y abre la reseña */}
      {frame >= toque - 16 ? (
        <div style={{ position: "absolute", left: interpolate(llega, [0, 1], [1200, 560]), top: interpolate(llega, [0, 1], [1100, 760]), width: 360, height: 680, rotate: `${interpolate(llega, [0, 1], [30, 10])}deg`, background: "#0B0B18", border: "6px solid #00E5FF", borderRadius: 54, padding: 18, boxShadow: "0 0 40px #00E5FF" }}>
          <div style={{ width: "100%", height: "100%", borderRadius: 38, background: "linear-gradient(#1B0B3A, #3A0E5E)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 }}>
            <div style={{ fontFamily: F.orbitron, fontSize: 30, color: "#7DF9FF", textAlign: "center" }}>RESEÑA
              <br />
              ABIERTA</div>
            <Estrellas5 llenas={llenas} tam={50} />
            {llenas >= 5 ? <div style={{ fontFamily: F.orbitron, fontSize: 30, color: "#2BD67B", textShadow: "0 0 14px #2BD67B" }}>✓ ENVIADA</div> : null}
          </div>
        </div>
      ) : null}
      {frame >= toque
        ? [0, 0.5].map((d) => {
            const q = (((frame - toque) / 30 + d) % 1);
            return <div key={d} style={{ position: "absolute", left: 540 - 300, top: 730 - 300, width: 600, height: 600, borderRadius: 300, border: "8px solid #7DF9FF", boxShadow: "0 0 30px #00E5FF", scale: String(0.6 + q * 0.9), opacity: 1 - q }} />;
          })
        : null}
      <ActoTitulo n="IV" genero="CIENCIA FICCIÓN" enGenero={genero} estilo="futuro" />
      <AbsoluteFill style={{ background: "repeating-linear-gradient(transparent 0 3px, rgba(0,0,0,0.18) 3px 4px)", pointerEvents: "none" }} />
      <Vineta fuerza={0.7} color="9,0,24" />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ ACTO V · MUSICAL
const Marquesina: React.FC<{ texto: string }> = ({ texto }) => {
  const frame = useCurrentFrame();
  const n = 26;
  return (
    <div style={{ position: "relative", width: 940, height: 300, background: "linear-gradient(#7A0A1C, #3D0510)", border: "10px solid #D4A537", borderRadius: 30, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 80px rgba(245,197,66,0.5)" }}>
      {Array.from({ length: n }).map((_, i) => {
        const per = 2 * (940 + 300);
        const d = (i / n) * per;
        const [x, y] = d < 940 ? [d, 0] : d < 1240 ? [940, d - 940] : d < 2180 ? [940 - (d - 1240), 300] : [0, 300 - (d - 2180)];
        const on = (Math.floor(frame / 4) + i) % 3 !== 0;
        return <div key={i} style={{ position: "absolute", left: x - 16, top: y - 16, width: 32, height: 32, borderRadius: 16, background: on ? "#FFF1B8" : "#7A6420", boxShadow: on ? "0 0 22px 8px rgba(255,220,120,0.8)" : "none" }} />;
      })}
      <div style={{ fontFamily: F.limelight, fontSize: 104, color: GOLD, textAlign: "center", lineHeight: 1, whiteSpace: "pre-line", textShadow: "0 6px 0 #3D0510, 0 0 30px rgba(245,197,66,0.6)" }}>{texto}</div>
    </div>
  );
};

const EMusical: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [genero] = evf("genero", "musical");
  const estrellas = evf("estrella", "musical");
  const brilla = pf("l6", 10, "musical");
  const grua = ip(frame, [0, 60], [160, 0], Easing.out(Easing.cubic));
  return (
    <AbsoluteFill style={{ background: "#12020A", translate: `0 ${grua}px` }}>
      <AbsoluteFill style={{ top: 700 }}>
        <Decorado filtro="sepia(0.8) saturate(2.2) brightness(0.75) hue-rotate(-10deg)" escala={1} y={-700} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(#12020A 30%, rgba(18,2,10,0.3) 60%, rgba(18,2,10,0.9))" }} />
      <Foco x={160} angulo={Math.sin(frame / 20) * 25 - 10} color="rgba(255,60,120,0.7)" />
      <Foco x={920} angulo={Math.sin(frame / 18 + 2) * 25 + 10} color="rgba(60,180,255,0.7)" />
      <Foco x={540} angulo={Math.sin(frame / 25 + 4) * 20} color="rgba(255,220,120,0.8)" />
      <div style={{ position: "absolute", left: 70, top: 330, scale: String(muelle(frame, genero - 4, fps, 10, 200)) }}>
        <Marquesina texto={"EL GRAN\nMUSICAL"} />
      </div>
      {estrellas.map((e, i) => {
        const p = muelle(frame, e, fps, 9, 260);
        if (frame < e) return null;
        return (
          <div key={i} style={{ position: "absolute", left: 80 + i * 186, top: interpolate(p, [0, 1], [-300, 800]), fontFamily: "DejaVu Sans", fontSize: 170, color: GOLD, rotate: `${(1 - p) * 360}deg`, textShadow: "0 0 30px rgba(255,210,80,0.9), 0 8px 0 #8A6512" }}>★</div>
        );
      })}
      <Pop en={brilla} style={{ left: 0, right: 0, top: 1060, textAlign: "center" }} rot={-4}>
        <div style={{ fontFamily: F.playfair, fontStyle: "italic", fontWeight: 900, fontSize: 170, color: "#FFF6D8", textShadow: "0 0 30px #FFD23F, 0 0 80px #FFB300, 0 10px 0 #8A6512" }}>¡brilla!</div>
      </Pop>
      {frame >= estrellas[4]
        ? Array.from({ length: 50 }).map((_, i) => {
            const t = (frame - estrellas[4]) / fps;
            const x = random(`cx${i}`) * 1080 + Math.sin(t * 3 + i) * 40;
            const y = -50 + ((t * (300 + random(`cv${i}`) * 300) + random(`cy${i}`) * 400) % 2000);
            return <div key={i} style={{ position: "absolute", left: x, top: y, width: 16, height: 26, background: ["#FFD23F", "#FF3E8A", "#3EC1FF", "#FFFFFF"][i % 4], rotate: `${t * 400 + i * 30}deg` }} />;
          })
        : null}
      <ActoTitulo n="V" genero="" enGenero={genero} estilo="musical" />
      <Vineta fuerza={0.6} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ FIN
const EFin: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [marca] = evf("marca", "fin");
  const [tel] = evf("telefono", "fin");
  const apertura = ip(frame, [0, 22], [0.85, 0], Easing.inOut(Easing.cubic));
  const fin = muelle(frame, 10, fps, 12, 140);
  return (
    <AbsoluteFill style={{ background: "#0A0406" }}>
      <Decorado filtro="sepia(0.5) brightness(0.6)" />
      <Telones apertura={apertura} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 220, textAlign: "center", fontFamily: F.fraktur, fontSize: 260, color: GOLD, textShadow: "0 10px 0 #3A0309, 0 0 60px rgba(0,0,0,0.9)", scale: String(fin), opacity: Math.min(1, fin * 2) }}>Fin</div>
      <Pop en={marca - 6} style={{ left: 110, top: 590 }} rot={-2}>
        <div style={{ width: 860, background: "linear-gradient(#F7DC8B, #C9962B)", border: "8px solid #6B4A10", borderRadius: 30, padding: "26px 30px", display: "flex", alignItems: "center", gap: 26, boxShadow: "0 20px 40px rgba(0,0,0,0.6)" }}>
          <div style={{ width: 230, height: 230, borderRadius: 24, overflow: "hidden", flexShrink: 0, border: "6px solid #6B4A10" }}>
            <Img src={TARJETA} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
          <div>
            <div style={{ fontFamily: F.fellI, fontSize: 42, color: "#3A2606" }}>Pide tu tarjeta en</div>
            <div style={{ fontFamily: F.abril, fontSize: 100, color: "#3A0309", lineHeight: 0.95 }}>NFC</div>
            <div style={{ fontFamily: F.abril, fontSize: 100, color: "#3A0309", lineHeight: 0.95 }}>Melilla</div>
          </div>
        </div>
      </Pop>
      <Pop en={tel - 4} style={{ left: 120, top: 960 }} rot={2}>
        <div style={{ background: "#FFF6E0", border: "8px solid #3A0309", borderRadius: 999, padding: "16px 40px 22px", fontFamily: F.abril, fontSize: 74, color: "#3A0309", whiteSpace: "nowrap", boxShadow: "0 14px 0 #3A0309" }}>
          <span style={{ fontFamily: EMOJI, fontSize: 60 }}>📞 </span>+34 603 11 45 26
        </div>
      </Pop>
      {/* rosas lanzadas al escenario */}
      {Array.from({ length: 6 }).map((_, i) => {
        const en = 30 + i * 14;
        const t = (frame - en) / 40;
        if (t < 0) return null;
        const tt = Math.min(1, t);
        const x = 100 + i * 170 + tt * 60;
        const y = 1900 - tt * 700 + tt * tt * 560;
        return <div key={i} style={{ position: "absolute", left: x, top: y, fontFamily: EMOJI, fontSize: 80, rotate: `${tt * 300 + i * 40}deg` }}>🌹</div>;
      })}
      <Publico />
      <Vineta fuerza={0.6} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ ENTRADAS: LIKE Y SÍGUENOS
const Entrada: React.FC<{ titulo: string; icono: string; sellado: boolean; selloEn: number; color: string; rot: number }> = ({ titulo, icono, sellado, selloEn, color, rot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = muelle(frame, selloEn, fps, 9, 380);
  return (
    <div style={{ position: "relative", width: 880, height: 300, rotate: `${rot}deg` }}>
      <div style={{ position: "absolute", inset: 0, background: color, borderRadius: 20, maskImage: "radial-gradient(circle at 0 50%, transparent 40px, #000 41px), radial-gradient(circle at 100% 50%, transparent 40px, #000 41px)", WebkitMaskImage: "radial-gradient(circle at 0 50%, transparent 40px, #000 41px)", boxShadow: "0 16px 40px rgba(0,0,0,0.5)" }} />
      <div style={{ position: "absolute", left: 620, top: 20, bottom: 20, borderLeft: "6px dashed rgba(0,0,0,0.35)" }} />
      <div style={{ position: "absolute", left: 80, top: 34, fontFamily: F.fell, fontSize: 36, color: "rgba(0,0,0,0.6)", letterSpacing: 6 }}>ENTRADA · FILA 1</div>
      <div style={{ position: "absolute", left: 80, top: 90, fontFamily: F.abril, fontSize: 112, color: "#1A0306", lineHeight: 1 }}>{titulo}</div>
      <div style={{ position: "absolute", left: 660, top: 70, fontFamily: EMOJI, fontSize: 140 }}>{icono}</div>
      {sellado ? (
        <div style={{ position: "absolute", left: 500, top: 150, border: "10px solid #C0122A", borderRadius: 20, padding: "4px 22px 10px", fontFamily: F.abril, fontSize: 70, color: "#C0122A", rotate: "-14deg", scale: String(interpolate(s, [0, 1], [2.4, 1])), opacity: Math.min(1, s * 3), background: "rgba(255,255,255,0.35)" }}>¡HECHO!</div>
      ) : null}
    </div>
  );
};

const ELike: React.FC = () => {
  const frame = useCurrentFrame();
  const [like] = evf("like", "like");
  const [sigue] = evf("sigue", "like");
  const [apl] = evf("aplausos", "like");
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 30%, #5A0711, #12020A 70%)" }}>
      <Foco x={540} angulo={0} color="rgba(255,230,170,0.5)" ancho={1000} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center" }}>
        <div style={{ fontFamily: F.fellI, fontSize: 56, color: "#F3E3C3" }}>¿Te ha gustado la función?</div>
        <div style={{ fontFamily: F.limelight, fontSize: 92, color: GOLD, marginTop: 10 }}>nfc Melilla</div>
      </div>
      <Pop en={4} style={{ left: 100, top: 470 }}>
        <Entrada titulo="Dale like" icono="❤️" sellado={frame >= like} selloEn={like} color="#F7DC8B" rot={-3} />
      </Pop>
      <Pop en={14} style={{ left: 100, top: 830 }}>
        <Entrada titulo="Síguenos" icono="➕" sellado={frame >= sigue} selloEn={sigue} color="#F3E6C8" rot={2} />
      </Pop>
      <Publico aplaude={ip(frame, [apl - 30, apl], [0, 1])} color="#0A0204" />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 300, textAlign: "center", fontFamily: F.fell, fontSize: 24, color: "rgba(243,227,195,0.7)" }}>Decorado: foto de Melilla la Vieja por MONUMENTA, CC BY-SA 4.0 (Wikimedia Commons)</div>
      <Vineta fuerza={0.6} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ SUBTÍTULOS: la tipografía cambia con cada acto
type Pal = { w: string; from: number; to: number; linea: string };
const ESTILO: Record<string, React.CSSProperties> = {
  telon: { fontFamily: F.playfair, fontStyle: "italic", fontWeight: 900, color: GOLD, textShadow: "0 5px 0 #3A0309, 0 0 20px rgba(0,0,0,0.9)" },
  noir: { fontFamily: F.elite, color: "#000", background: "#EDEDED", padding: "0 14px 6px" },
  mudo: { fontFamily: F.fellI, color: "#F3EAD6", textShadow: "0 3px 0 #000, 0 0 16px #000" },
  oeste: { fontFamily: F.rye, color: "#FFE8C2", textShadow: "4px 4px 0 #3A1A05" },
  entreacto: { fontFamily: F.abril, color: "#1C2B39", textShadow: "4px 4px 0 #E85D75" },
  futuro: { fontFamily: F.orbitron, color: "#E8FDFF", textShadow: "0 0 12px #00E5FF, 0 0 30px #FF2BD6" },
  musical: { fontFamily: F.limelight, color: GOLD, textShadow: "0 5px 0 #5A0711, 0 0 20px rgba(0,0,0,0.8)" },
  fin: { fontFamily: F.abril, color: "#FFF6E0", textShadow: "0 5px 0 #3A0309, 0 0 20px rgba(0,0,0,0.9)" },
  like: { fontFamily: F.abril, color: "#FFF6E0", textShadow: "0 5px 0 #3A0309" },
};
const TAM: Record<string, number> = { telon: 78, noir: 62, mudo: 76, oeste: 62, entreacto: 70, futuro: 56, musical: 70, fin: 68, like: 68 };
const paginas = (() => {
  const out: Pal[][] = [];
  let actual: Pal[] = [];
  for (const p of T.palabras as Pal[]) {
    if (actual.length >= 3 || (actual.length && actual[0].linea !== p.linea)) {
      out.push(actual);
      actual = [];
    }
    actual.push(p);
    if (/[.,:!?…]$/.test(p.w)) {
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
  if (frame > pg[pg.length - 1].to + 18) return null;
  const escena = T.escenas.find((e) => frame >= e.from && frame < e.from + e.dur)?.id ?? "telon";
  // en el cine mudo, durante los rótulos, no hay subtítulos (el rótulo ya lo dice)
  const m = esc("mudo");
  const [sup] = evf("suplica", "mudo");
  const [gm] = evf("genero", "mudo");
  if (escena === "mudo" && ((frame - m.from >= sup - 4 && frame - m.from < sup + 52) || frame - m.from < gm + 50)) return null;
  const top = escena === "like" ? 1240 : escena === "fin" ? 1190 : escena === "oeste" ? 1580 : 1440;
  return (
    <div style={{ position: "absolute", top, left: 60, right: 130, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "6px 22px" }}>
      {pg.map((p, i) => {
        if (frame < p.from - 2) return null;
        const s = muelle(frame, p.from - 2, fps, 11, 360);
        return (
          <span key={i} style={{ display: "inline-block", fontSize: TAM[escena], lineHeight: 1.15, ...ESTILO[escena], scale: String(interpolate(s, [0, 1], [0.5, 1])), opacity: Math.min(1, s * 3), rotate: `${(1 - s) * (i % 2 ? 8 : -8)}deg` }}>
            {p.w.replace(/[.,:]$/, "")}
          </span>
        );
      })}
    </div>
  );
};

// ------------------------------------------------------------------ transiciones de dirección (cada cambio de acto, una distinta)
type Tipo = "fundido" | "iris" | "quemado" | "telon" | "apagado" | "destello" | "ninguna";
const TRANS: Record<string, Tipo> = { noir: "fundido", mudo: "iris", oeste: "quemado", entreacto: "telon", futuro: "apagado", musical: "destello", fin: "ninguna", like: "telon" };
const Transiciones: React.FC = () => {
  const frame = useCurrentFrame();
  const capas: React.ReactNode[] = [];
  T.escenas.forEach((e) => {
    const tipo = TRANS[e.id];
    if (!tipo || tipo === "ninguna") return;
    const d = frame - e.from; // negativo antes del corte
    const W = 14;
    if (d < -W || d > W) return;
    const c = 1 - Math.abs(d) / W; // 1 en el corte
    const ce = Easing.inOut(Easing.cubic)(c);
    if (tipo === "fundido") capas.push(<AbsoluteFill key={e.id} style={{ background: "#000", opacity: ce }} />);
    if (tipo === "iris") {
      const r = (1 - ce) * 1200;
      capas.push(<AbsoluteFill key={e.id} style={{ background: `radial-gradient(circle at 50% 45%, transparent ${r}px, #000 ${r + 2}px)` }} />);
    }
    if (tipo === "quemado") capas.push(<AbsoluteFill key={e.id} style={{ background: "radial-gradient(circle at 40% 55%, #FFFBE8, #FFB347 35%, #C2381E 70%, #2A0700)", opacity: ce, mixBlendMode: c > 0.6 ? "normal" : "screen" }} />);
    if (tipo === "telon") capas.push(<Telones key={e.id} apertura={1 - ce} conBambalina={false} />);
    if (tipo === "apagado") {
      const h = ce * 960;
      capas.push(
        <AbsoluteFill key={e.id}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: h, background: "#000" }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: h, background: "#000" }} />
          {c > 0.8 ? <div style={{ position: "absolute", left: 540 - (1 - c) * 2500, right: 540 - (1 - c) * 2500, top: 955, height: 10, background: "#E8FDFF", boxShadow: "0 0 30px #00E5FF" }} /> : null}
        </AbsoluteFill>,
      );
    }
    if (tipo === "destello") capas.push(<AbsoluteFill key={e.id} style={{ background: "radial-gradient(circle at 50% 40%, #FFF6D8, #FFD23F 50%, rgba(255,160,0,0) 90%)", opacity: ce, mixBlendMode: "screen" }} />);
  });
  return <AbsoluteFill style={{ pointerEvents: "none" }}>{capas}</AbsoluteFill>;
};

const ESCENAS: Record<string, React.FC> = { telon: ETelon, noir: ENoir, mudo: EMudo, oeste: EOeste, entreacto: EEntreacto, futuro: EFuturo, musical: EMusical, fin: EFin, like: ELike };

export const Teatro: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    {T.escenas.map((e) => {
      const Esc = ESCENAS[e.id];
      return (
        <Sequence key={e.id} from={e.from} durationInFrames={e.dur} name={e.id}>
          <Esc />
        </Sequence>
      );
    })}
    <Subtitulos />
    <Transiciones />
    <Audio src={staticFile("mezcla_teatro.wav")} />
  </AbsoluteFill>
);
