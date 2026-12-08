import { Audio } from "@remotion/media";
import { useWindowedAudioData, visualizeAudio } from "@remotion/media-utils";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { evolvePath } from "@remotion/paths";
import { Circle, CrossedOff, Highlight } from "@remotion/rough-notation";
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import timings from "../timings_rapido.json";
import { TITULAR } from "../mapa/comun";
import { DISPLAY, EMOJI, TEXTO } from "../pasos/comun";

/**
 * «7 SEÑALES» — cuenta atrás rápida en estilo neo-brutalista (bordes gruesos, sombras duras, colores planos).
 * Skills nuevas: audio-visualization (todo late con el bajo de la mezcla: zoom, barras de espectro),
 * motion-blur (<CameraMotionBlur> en los números que entran de golpe), text-highlights (@remotion/rough-notation:
 * subrayados, tachones y círculos dibujados a mano), @remotion/paths (evolvePath para la gráfica que cae)
 * y cortes secos al ritmo en vez de transiciones suaves.
 */

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const salida = Easing.bezier(0.16, 1, 0.3, 1);
const ip = (f: number, a: number[], b: number[], e: (t: number) => number = salida) => interpolate(f, a, b, { ...clamp, easing: e });
const esc = (id: string) => timings.escenas.find((e) => e.id === id)!;
const evf = (tipo: string, escena: string) => timings.eventos.filter((e) => e.tipo === tipo && e.escena === escena).map((e) => e.f - esc(escena).from);
const muelle = (frame: number, inicio: number, fps: number, damping = 10, stiffness = 260) => {
  const t = (frame - inicio) / fps;
  if (t <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};

const K = { negro: "#0A0A0A", blanco: "#FFFFFF", amarillo: "#FFE14D", azul: "#2B4BFF", rosa: "#FF2E88", verde: "#00D68F", naranja: "#FF6B1A", violeta: "#8B5CF6", cian: "#00C2FF", rojo: "#FF3B30" };
const FONDOS: Record<string, string> = { intro: K.amarillo, s7: K.azul, s6: K.rosa, s5: K.verde, s4: K.naranja, s3: K.violeta, s2: K.cian, s1: K.negro, toque: K.amarillo, cta: K.azul, like: K.rosa };
const caja = (bg: string, r = 28): React.CSSProperties => ({ background: bg, border: `8px solid ${K.negro}`, borderRadius: r, boxShadow: `14px 14px 0 ${K.negro}` });

const BajoCtx = React.createContext(0);

/** Aparece con muelle (escala + giro). */
const Pop: React.FC<{ en: number; style?: React.CSSProperties; rot?: number; children: React.ReactNode }> = ({ en, style, rot = 0, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < en) return null;
  const p = muelle(frame, en, fps);
  return <div style={{ position: "absolute", ...style, scale: String(Math.max(0, p)), rotate: `${rot * p + (1 - p) * -20}deg` }}>{children}</div>;
};

// ------------------------------------------------------------------ fondo con trama que se desplaza y late con el bajo
const Fondo: React.FC<{ color: string }> = ({ color }) => {
  const frame = useCurrentFrame();
  const bajo = React.useContext(BajoCtx);
  const oscuro = color === K.negro;
  return (
    <AbsoluteFill style={{ background: color, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(${oscuro ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.13)"} 5px, transparent 6px)`,
          backgroundSize: "44px 44px",
          backgroundPosition: `${frame * 3}px ${frame * 3}px`,
          scale: String(1 + bajo * 0.05),
        }}
      />
      <div style={{ position: "absolute", left: -300, right: -300, top: 1720, height: 60, background: oscuro ? K.amarillo : K.negro, rotate: "-4deg", opacity: 0.9, display: "flex", alignItems: "center", overflow: "hidden" }}>
        <div style={{ whiteSpace: "nowrap", translate: `${-((frame * 6) % 600)}px 0`, fontFamily: DISPLAY, fontWeight: 900, fontSize: 34, color: oscuro ? K.negro : color, letterSpacing: 4 }}>
          {"NFC MELILLA ★ RESEÑAS EN UN TOQUE ★ ".repeat(12)}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Número gigante que entra de golpe con desenfoque de movimiento real (CameraMotionBlur). */
type NumProps = { n: number; en?: number; color?: string; top?: number };
const NumeroInterior: React.FC<NumProps> = ({ n, en = 0, color = K.blanco, top = 150 }) => {
    const frame = useCurrentFrame();
    const p = ip(frame, [en, en + 9], [0, 1], Easing.bezier(0.2, 0.9, 0.2, 1));
    const rebote = Math.sin(Math.max(0, frame - en - 9) / 3) * Math.exp(-Math.max(0, frame - en - 9) / 6) * 0.08;
    if (frame < en) return null;
    return (
      <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", alignItems: "center", gap: 24, translate: `${(1 - p) * 1100}px 0`, rotate: `${(1 - p) * 14}deg`, scale: String(1 + rebote) }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 470, lineHeight: 0.8, color, WebkitTextStroke: `14px ${K.negro}`, textShadow: `18px 18px 0 ${K.negro}`, paddingTop: 30 }}>{n}</div>
        <div style={{ ...caja(K.negro, 20), boxShadow: "none", padding: "12px 22px 16px", rotate: "-90deg", fontFamily: DISPLAY, fontWeight: 900, fontSize: 52, color: K.amarillo, letterSpacing: 4 }}>SEÑAL</div>
      </div>
    );
};
const NumeroGrande: React.FC<NumProps> = (props) => (
  <CameraMotionBlur shutterAngle={300} samples={6}>
    <NumeroInterior {...props} />
  </CameraMotionBlur>
);

/** Barra de progreso de las 7 señales. */
const Progreso: React.FC<{ n: number }> = ({ n }) => (
  <div style={{ position: "absolute", top: 70, left: 90, right: 90, display: "flex", gap: 10 }}>
    {[7, 6, 5, 4, 3, 2, 1].map((k) => (
      <div key={k} style={{ flex: 1, height: 22, borderRadius: 11, border: `4px solid ${K.negro}`, background: k >= n ? K.negro : "rgba(255,255,255,0.6)" }} />
    ))}
  </div>
);

// ------------------------------------------------------------------ escenas
const EIntro: React.FC = () => {
  const frame = useCurrentFrame();
  const [perdiendo] = evf("perdiendo", "intro");
  const [duele] = evf("duele", "intro");
  const linea = evolvePath(ip(frame, [perdiendo, perdiendo + 24], [0, 1], Easing.inOut(Easing.cubic)), "M 40 60 L 200 110 L 300 90 L 450 210 L 560 190 L 700 330");
  return (
    <AbsoluteFill>
      <Fondo color={FONDOS.intro} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 130, textAlign: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 560, lineHeight: 0.8, color: K.rosa, WebkitTextStroke: `16px ${K.negro}`, textShadow: `20px 20px 0 ${K.negro}`, scale: String(ip(frame, [0, 8], [1.8, 1])), paddingTop: 30 }}>7</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", translate: `${ip(frame, [2, 12], [-1200, 0])}px 0` }}>
        <div style={{ ...caja(K.negro), padding: "14px 44px 22px", fontFamily: DISPLAY, fontWeight: 900, fontSize: 104, color: K.amarillo, letterSpacing: 2, rotate: "-3deg" }}>SEÑALES</div>
      </div>
      <Pop en={perdiendo - 4} style={{ left: 150, top: 850 }} rot={2}>
        <div style={{ ...caja(K.blanco), width: 780, height: 420, padding: 20, position: "relative" }}>
          <div style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 40, color: K.negro }}>Tus reseñas</div>
          <svg width={740} height={340} style={{ position: "absolute", left: 10, top: 60 }}>
            <path d="M 40 60 L 200 110 L 300 90 L 450 210 L 560 190 L 700 330" fill="none" stroke={K.rojo} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={linea.strokeDasharray} strokeDashoffset={linea.strokeDashoffset} />
          </svg>
          <div style={{ position: "absolute", right: 30, bottom: 20, fontFamily: EMOJI, fontSize: 90, opacity: ip(frame, [perdiendo + 22, perdiendo + 26], [0, 1]) }}>📉</div>
        </div>
      </Pop>
      <Pop en={duele - 2} style={{ left: 90, top: 1230 }} rot={-6}>
        <div style={{ ...caja(K.rosa, 999), padding: "18px 44px 24px", fontFamily: DISPLAY, fontWeight: 900, fontSize: 62, color: K.blanco }}>
          LA Nº1 DUELE <span style={{ fontFamily: EMOJI }}>😬</span>
        </div>
      </Pop>
    </AbsoluteFill>
  );
};

const ESenal: React.FC<{ n: number; id: string; children: React.ReactNode; numColor?: string }> = ({ n, id, children, numColor = K.blanco }) => (
  <AbsoluteFill>
    <Fondo color={FONDOS[id]} />
    <Progreso n={n} />
    <NumeroGrande n={n} color={numColor} />
    {children}
  </AbsoluteFill>
);

const E7: React.FC = () => {
  const frame = useCurrentFrame();
  const [clientes] = evf("clientes", "s7");
  const [vacia] = evf("vacia", "s7");
  const caras = ["😀", "😊", "🤩", "😄", "🥰", "😎", "😁", "🙂"];
  const sh = frame >= vacia && frame < vacia + 14 ? Math.sin((frame - vacia) * 2.4) * (14 - (frame - vacia)) * 1.6 : 0;
  return (
    <ESenal n={7} id="s7" numColor={K.amarillo}>
      <div style={{ position: "absolute", left: 90, top: 650, width: 900, display: "flex", flexWrap: "wrap", gap: 22, justifyContent: "center" }}>
        {caras.map((c, i) => (
          <div key={i} style={{ position: "relative", width: 190, height: 190 }}>
            <Pop en={clientes + i * 3} style={{ inset: 0 }} rot={(i % 2 ? 1 : -1) * 6}>
              <div style={{ ...caja(K.blanco, 95), width: 170, height: 170, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: EMOJI, fontSize: 100, boxShadow: `8px 8px 0 ${K.negro}` }}>{c}</div>
            </Pop>
          </div>
        ))}
      </div>
      <Pop en={vacia - 3} style={{ left: 120, top: 1080 }} rot={-3}>
        <div style={{ ...caja(K.blanco), width: 760, padding: "22px 30px 26px", translate: `${sh}px 0` }}>
          <div style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 44, color: K.negro }}>Tu ficha</div>
          <div style={{ fontFamily: "DejaVu Sans", fontSize: 64, color: "#BDBDBD", letterSpacing: 8 }}>☆☆☆☆☆</div>
          <div style={{ fontFamily: TEXTO, fontWeight: 700, fontSize: 34, color: "#8A8A8A" }}>Casi sin reseñas… 🦗</div>
        </div>
      </Pop>
    </ESenal>
  );
};

const MESES = ["DIC", "NOV", "OCT", "SEP", "AGO", "JUL", "JUN"];
const E6: React.FC = () => {
  const frame = useCurrentFrame();
  const [meses] = evf("meses", "s6");
  const [ojo] = evf("ojo", "s6");
  const idx = Math.min(MESES.length - 1, Math.floor(ip(frame, [10, meses + 4], [0, MESES.length - 0.01], (t) => t)));
  return (
    <ESenal n={6} id="s6" numColor={K.amarillo}>
      <div style={{ position: "absolute", left: 140, top: 660 }}>
        <div style={{ ...caja(K.blanco), width: 520, overflow: "hidden", rotate: "-3deg" }}>
          <div style={{ background: K.rojo, borderBottom: `8px solid ${K.negro}`, padding: "10px 0 14px", textAlign: "center", fontFamily: TITULAR, fontWeight: 800, fontSize: 40, color: K.blanco }}>ÚLTIMA RESEÑA</div>
          <div style={{ height: 300, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 190, color: K.negro, translate: `0 ${(frame % 6) < 3 && frame < meses ? -6 : 0}px` }}>{MESES[idx]}</div>
        </div>
      </div>
      <Pop en={meses} style={{ left: 600, top: 1000 }} rot={8}>
        <div style={{ ...caja(K.amarillo, 999), padding: "14px 36px 20px", fontFamily: DISPLAY, fontWeight: 900, fontSize: 54, color: K.negro }}>HACE MESES</div>
      </Pop>
      <Pop en={ojo - 2} style={{ left: 680, top: 620 }} rot={-10}>
        <div style={{ fontFamily: EMOJI, fontSize: 230 }}>👀</div>
      </Pop>
    </ESenal>
  );
};

const E5: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [enc] = evf("encantados", "s5");
  const [nadie] = evf("nadie", "s5");
  return (
    <ESenal n={5} id="s5" numColor={K.amarillo}>
      {frame >= enc
        ? Array.from({ length: 14 }).map((_, i) => {
            const t = (frame - enc - i * 2) / (1.1 * fps);
            if (t < 0 || t > 1) return null;
            return <div key={i} style={{ position: "absolute", left: 100 + ((i * 137) % 820), top: 1250 - t * 650, fontFamily: EMOJI, fontSize: 90 + (i % 3) * 30, opacity: 1 - t * t, rotate: `${Math.sin(i + t * 6) * 20}deg` }}>{["😍", "🥰", "🤩"][i % 3]}</div>;
          })
        : null}
      <Pop en={nadie - 3} style={{ left: 110, top: 780 }} rot={-2}>
        <div style={{ ...caja(K.blanco), width: 820, padding: "26px 32px 30px" }}>
          <div style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 40, color: K.negro }}>Escribe tu reseña</div>
          <div style={{ marginTop: 16, height: 170, border: `5px dashed #BBB`, borderRadius: 18, padding: 20, fontFamily: TEXTO, fontSize: 40, color: "#999" }}>
            <span style={{ opacity: Math.floor(frame / 15) % 2 ? 1 : 0, color: K.negro }}>|</span>
          </div>
        </div>
      </Pop>
      <Pop en={nadie + 8} style={{ left: 560, top: 1060 }} rot={-12}>
        <div style={{ border: `10px solid ${K.rojo}`, borderRadius: 20, padding: "6px 30px 12px", fontFamily: DISPLAY, fontWeight: 900, fontSize: 96, color: K.rojo, background: "rgba(255,255,255,0.85)" }}>NADA</div>
      </Pop>
    </ESenal>
  );
};

const E4: React.FC = () => {
  const frame = useCurrentFrame();
  const [luego] = evf("luego", "s4");
  const [spo] = evf("espoiler", "s4");
  return (
    <ESenal n={4} id="s4" numColor={K.amarillo}>
      <Pop en={8} style={{ left: 110, top: 670 }} rot={-2}>
        <div style={{ ...caja(K.blanco, 36), padding: "22px 34px 26px", fontFamily: TITULAR, fontWeight: 700, fontSize: 50, color: K.negro, maxWidth: 700 }}>
          ¿Nos dejas una reseña? <span style={{ fontFamily: EMOJI }}>🙏</span>
        </div>
      </Pop>
      <Pop en={luego - 3} style={{ right: 110, top: 880 }} rot={2}>
        <div style={{ ...caja(K.verde, 36), padding: "22px 34px 26px", fontFamily: TITULAR, fontWeight: 800, fontSize: 58, color: K.negro }}>
          <CrossedOff color={K.rojo} strokeWidth={9} progress={ip(frame, [spo + 4, spo + 20], [0, 1], (t) => t)}>
            <span>
              ¡Luego lo hago! <span style={{ fontFamily: EMOJI }}>👍</span>
            </span>
          </CrossedOff>
        </div>
      </Pop>
      <Pop en={spo} style={{ left: 120, top: 1100 }} rot={-5}>
        <div style={{ ...caja(K.negro), padding: "16px 40px 22px", fontFamily: DISPLAY, fontWeight: 900, fontSize: 62, color: K.amarillo }}>
          ESPÓILER: NO <span style={{ fontFamily: EMOJI }}>🙃</span>
        </div>
      </Pop>
    </ESenal>
  );
};

const Estrellas: React.FC<{ llenas: number; tam?: number }> = ({ llenas, tam = 70 }) => (
  <div style={{ display: "flex", gap: 6 }}>
    {[0, 1, 2, 3, 4].map((i) => {
      const v = Math.max(0, Math.min(1, llenas - i));
      return (
        <div key={i} style={{ position: "relative", fontFamily: "DejaVu Sans", fontSize: tam, lineHeight: 1, color: "#D6D6D6" }}>
          ★
          <div style={{ position: "absolute", inset: 0, color: "#FFB800", clipPath: `inset(0 ${(1 - v) * 100}% 0 0)`, WebkitTextStroke: `3px ${K.negro}` }}>★</div>
        </div>
      );
    })}
  </div>
);

const E3: React.FC = () => {
  const frame = useCurrentFrame();
  const [est] = evf("estrellas", "s3");
  const mejor = evf("mejor", "s3")[0] - 55;
  return (
    <ESenal n={3} id="s3" numColor={K.amarillo}>
      <Pop en={6} style={{ left: 100, top: 680 }}>
        <div style={{ ...caja(K.blanco), width: 860, padding: "26px 34px 30px", display: "flex", flexDirection: "column", gap: 26 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 44, color: K.negro }}>La competencia</div>
            <Estrellas llenas={ip(frame, [est - 4, est + 14], [0, 5], (t) => t)} />
          </div>
          <div style={{ height: 6, background: K.negro, borderRadius: 3 }} />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 44, color: K.negro, paddingLeft: 10 }}>
              <Circle color={K.rosa} strokeWidth={8} progress={ip(frame, [mejor - 2, mejor + 16], [0, 1], (t) => t)}>
                <span>Tú</span>
              </Circle>
            </div>
            <Estrellas llenas={ip(frame, [est - 4, est + 10], [0, 3], (t) => t)} />
          </div>
        </div>
      </Pop>
      <Pop en={mejor} style={{ left: 150, top: 1090 }} rot={-4}>
        <div style={{ ...caja(K.amarillo, 999), padding: "16px 40px 22px", fontFamily: DISPLAY, fontWeight: 900, fontSize: 56, color: K.negro }}>
          …Y TÚ LO HACES MEJOR <span style={{ fontFamily: EMOJI }}>💪</span>
        </div>
      </Pop>
    </ESenal>
  );
};

const PASOS = ["Abre Google", "Escribe el nombre", "Baja… sigue bajando", "Toca «Reseñas»", "¿Dónde era? 🤯"];
const E2: React.FC = () => {
  const frame = useCurrentFrame();
  const [buscar] = evf("buscar", "s2");
  const [cafe] = evf("cafe", "s2");
  return (
    <ESenal n={2} id="s2" numColor={K.amarillo}>
      <div style={{ position: "absolute", left: 100, top: 660, width: 640 }}>
        {PASOS.map((p, i) => (
          <div key={p} style={{ position: "relative", height: 104 }}>
            <Pop en={buscar + i * 12} style={{ left: 0, top: 0 }} rot={i % 2 ? 1.5 : -1.5}>
              <div style={{ ...caja(K.blanco, 20), boxShadow: `8px 8px 0 ${K.negro}`, padding: "10px 24px 14px", fontFamily: TITULAR, fontWeight: 800, fontSize: 42, color: K.negro, whiteSpace: "nowrap" }}>
                <span style={{ color: K.azul }}>{i + 1}.</span> {p.replace(" 🤯", "")}
                {p.includes("🤯") ? <span style={{ fontFamily: EMOJI }}> 🤯</span> : null}
              </div>
            </Pop>
          </div>
        ))}
      </div>
      <Pop en={cafe - 4} style={{ left: 700, top: 900 }} rot={10}>
        <div style={{ ...caja(K.amarillo, 999), width: 280, height: 280, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontFamily: EMOJI, fontSize: 120, lineHeight: 1 }}>☕</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 36, color: K.negro }}>¡LISTO!</div>
        </div>
      </Pop>
      <div style={{ position: "absolute", left: 120, top: 1220, fontFamily: TITULAR, fontWeight: 700, fontSize: 36, color: K.negro, opacity: frame >= buscar ? 1 : 0 }}>
        buscando{".".repeat(1 + (Math.floor(frame / 8) % 3))}
      </div>
    </ESenal>
  );
};

const E1: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [num] = evf("numero", "s1");
  const [tarjeta] = evf("tarjeta", "s1");
  const antes = frame < tarjeta;
  const estrobo = antes && Math.floor(frame / 3) % 2 === 0;
  const crece = ip(frame, [0, num + 6], [0.35, 1], Easing.in(Easing.quad));
  const tiembla = antes ? (frame / tarjeta) * 10 : Math.max(0, 14 - (frame - tarjeta)) * 1.4;
  const sx = Math.sin(frame * 3.1) * tiembla;
  const sy = Math.cos(frame * 2.3) * tiembla;
  const pc = muelle(frame, tarjeta, fps, 9, 300);
  const flash = interpolate(frame, [tarjeta, tarjeta + 2, tarjeta + 10], [0, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ translate: `${sx}px ${sy}px` }}>
      <Fondo color={antes ? (estrobo ? "#1A1A1A" : K.negro) : K.amarillo} />
      <Progreso n={1} />
      <div style={{ position: "absolute", left: 0, right: 0, top: antes ? 260 : 130, textAlign: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: antes ? 900 : 380, lineHeight: 0.8, color: antes ? K.amarillo : K.rosa, WebkitTextStroke: `16px ${antes ? K.amarillo : K.negro}`, textShadow: antes ? `0 0 ${60 + 40 * crece}px ${K.amarillo}` : `18px 18px 0 ${K.negro}`, scale: String(antes ? crece : 1), paddingTop: 30 }}>1</div>
      {!antes ? (
        <>
          <div style={{ position: "absolute", left: 140, top: 520, width: 520, height: 520, rotate: `${-8 + (1 - pc) * 30}deg`, scale: String(0.3 + 0.7 * pc), ...caja(K.blanco, 40), overflow: "hidden", padding: 0 }}>
            <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
          <Pop en={tarjeta + 10} style={{ left: 560, top: 960 }} rot={8}>
            <div style={{ ...caja(K.negro, 999), padding: "16px 40px 22px", fontFamily: DISPLAY, fontWeight: 900, fontSize: 60, color: K.amarillo }}>¿AÚN SIN ELLA?</div>
          </Pop>
        </>
      ) : null}
      <AbsoluteFill style={{ background: K.blanco, opacity: flash }} />
    </AbsoluteFill>
  );
};

const EToque: React.FC = () => {
  const frame = useCurrentFrame();
  const [toque] = evf("toque", "toque");
  const estrellas = evf("estrella", "toque");
  const chips = evf("chip", "toque");
  const llega = ip(frame, [toque - 14, toque], [0, 1], Easing.bezier(0.5, 0, 0.2, 1));
  const n = estrellas.filter((e) => frame >= e).length;
  const ondas = frame >= toque ? ((frame - toque) % 30) / 30 : -1;
  const CHIPS = [
    ["🔋", "Sin pilas", K.verde],
    ["📲", "Sin apps", K.cian],
    ["🍏", "iPhone", K.blanco],
    ["🤖", "Android", K.rosa],
  ];
  return (
    <AbsoluteFill>
      <Fondo color={FONDOS.toque} />
      <div style={{ position: "absolute", left: 120, top: 260, width: 420, height: 420, ...caja(K.blanco, 36), overflow: "hidden", padding: 0, rotate: "-5deg" }}>
        <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
      {ondas >= 0
        ? [0, 0.5].map((d) => {
            const q = (ondas + d) % 1;
            return <div key={d} style={{ position: "absolute", left: 330 - 260, top: 470 - 260, width: 520, height: 520, borderRadius: 260, border: `10px solid ${K.negro}`, scale: String(0.7 + q * 0.8), opacity: 1 - q }} />;
          })
        : null}
      {/* móvil */}
      <div style={{ position: "absolute", left: interpolate(llega, [0, 1], [1100, 470]), top: interpolate(llega, [0, 1], [380, 220]), width: 380, height: 720, rotate: `${interpolate(llega, [0, 1], [25, 12])}deg`, ...caja(K.negro, 60), padding: 18 }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 40, background: K.blanco, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, padding: 20 }}>
          <div style={{ fontFamily: TITULAR, fontWeight: 800, fontSize: 36, color: K.negro, textAlign: "center", opacity: frame >= toque ? 1 : 0 }}>Valora tu visita</div>
          <div style={{ opacity: frame >= toque ? 1 : 0 }}>
            <Estrellas llenas={n} tam={52} />
          </div>
          {n >= 5 ? <div style={{ fontFamily: EMOJI, fontSize: 70 }}>🎉</div> : null}
        </div>
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, top: 1050, display: "flex", flexWrap: "wrap", gap: 26, justifyContent: "center" }}>
        {CHIPS.map(([e, t, c], i) => (
          <div key={t} style={{ position: "relative", width: 420, height: 120 }}>
            <Pop en={(chips[i] ?? 9999) - 2} style={{ inset: 0 }} rot={i % 2 ? 3 : -3}>
              <div style={{ ...caja(c, 999), boxShadow: `8px 8px 0 ${K.negro}`, height: 104, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, fontFamily: DISPLAY, fontWeight: 900, fontSize: 46, color: K.negro }}>
                <span style={{ fontFamily: EMOJI, fontSize: 52 }}>{e}</span>
                {t}
              </div>
            </Pop>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const ECta: React.FC = () => {
  const [marca] = evf("marca", "cta");
  const [tel] = evf("telefono", "cta");
  return (
    <AbsoluteFill>
      <Fondo color={FONDOS.cta} />
      <Pop en={0} style={{ left: 300, top: 180 }} rot={-6}>
        <div style={{ width: 480, height: 480, ...caja(K.blanco, 40), overflow: "hidden", padding: 0 }}>
          <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
      </Pop>
      <Pop en={marca - 4} style={{ left: 110, top: 760 }} rot={-3}>
        <div style={{ ...caja(K.amarillo), padding: "18px 48px 26px", width: 860, textAlign: "center" }}>
          <div style={{ fontFamily: TEXTO, fontWeight: 700, fontSize: 38, color: K.negro }}>Pídela en</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 120, color: K.negro, lineHeight: 1 }}>NFC MELILLA</div>
        </div>
      </Pop>
      <Pop en={tel - 3} style={{ left: 100, top: 1080 }} rot={2}>
        <div style={{ ...caja(K.blanco, 999), padding: "16px 36px 22px", fontFamily: DISPLAY, fontWeight: 900, fontSize: 56, color: K.negro, whiteSpace: "nowrap" }}>
          <span style={{ fontFamily: EMOJI, fontSize: 60 }}>📞 </span>+34 603 11 45 26
        </div>
      </Pop>
    </AbsoluteFill>
  );
};

const ELike: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [like] = evf("like", "like");
  const [sigue] = evf("sigue", "like");
  const golpe = (en: number) => 1 + 0.3 * Math.sin(Math.min(1, Math.max(0, (frame - en) / 10)) * Math.PI);
  return (
    <AbsoluteFill>
      <Fondo color={FONDOS.like} />
      <Pop en={0} style={{ left: 90, right: 90, top: 220 }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 104, color: K.blanco, WebkitTextStroke: `10px ${K.negro}`, paintOrder: "stroke fill", textShadow: `10px 10px 0 ${K.negro}`, textAlign: "center", lineHeight: 1 }}>¿TE HA GUSTADO?</div>
      </Pop>
      <Pop en={6} style={{ left: 390, top: 520 }}>
        <div style={{ width: 300, height: 300, borderRadius: 150, overflow: "hidden", border: `10px solid ${K.negro}`, boxShadow: `12px 12px 0 ${K.negro}` }}>
          <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
      </Pop>
      <div style={{ position: "absolute", left: 0, right: 0, top: 860, textAlign: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 60, color: K.negro }}>nfc Melilla</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 990, display: "flex", justifyContent: "center", gap: 36 }}>
        <div style={{ ...caja(frame >= like ? K.rojo : K.blanco, 999), width: 360, height: 150, display: "flex", alignItems: "center", justifyContent: "center", gap: 16, fontFamily: DISPLAY, fontWeight: 900, fontSize: 56, color: frame >= like ? K.blanco : K.negro, scale: String(golpe(like)) }}>
          <span style={{ fontFamily: EMOJI, fontSize: 64 }}>{frame >= like ? "❤️" : "🤍"}</span>LIKE
        </div>
        <div style={{ ...caja(frame >= sigue ? K.negro : K.amarillo, 999), width: 440, height: 150, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 42, color: frame >= sigue ? K.amarillo : K.negro, scale: String(golpe(sigue)) }}>
          {frame >= sigue ? "SIGUIENDO ✓" : "+ SEGUIR"}
        </div>
      </div>
      {frame >= like
        ? Array.from({ length: 16 }).map((_, i) => {
            const t = (frame - like - i * 3) / (1.3 * fps);
            if (t < 0 || t > 1) return null;
            return <div key={i} style={{ position: "absolute", left: 200 + ((i * 173) % 700), top: 1000 - t * 700, fontFamily: EMOJI, fontSize: 70 + (i % 3) * 20, opacity: 1 - t, scale: String(0.5 + t) }}>{["❤️", "💖", "🔥"][i % 3]}</div>;
          })
        : null}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ subtítulos cinéticos con marcas dibujadas a mano
type Pal = { w: string; from: number; to: number; linea: string };
const CLAVE = new Set(["perdiendo", "duele", "vacía", "meses", "encantados", "nadie", "luego", "espóiler", "estrellas", "mejor", "café", "nfc", "toque", "reseña", "pilas", "aplicaciones", "melilla", "like", "síguenos"]);
const limpia = (w: string) => w.replace(/[.,:!?¡¿…]/g, "");
const paginas = (() => {
  const out: Pal[][] = [];
  let actual: Pal[] = [];
  for (const p of timings.palabras as Pal[]) {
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
  if (frame > pg[pg.length - 1].to + 16) return null;
  const escena = timings.escenas.find((e) => frame >= e.from && frame < e.from + e.dur)?.id ?? "";
  const oscuro = escena === "s1" && frame < esc("s1").from + evf("tarjeta", "s1")[0];
  const top = escena === "toque" || escena === "cta" ? 1340 : escena === "like" ? 1300 : 1380;
  return (
    <div style={{ position: "absolute", top, left: 50, right: 130, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "4px 36px" }}>
      {pg.map((p, i) => {
        if (frame < p.from - 2) return null;
        const s = muelle(frame, p.from - 2, fps, 9, 420);
        const w = limpia(p.w);
        const clave = CLAVE.has(w.toLowerCase());
        const texto = (
          <span style={{ display: "inline-block", fontFamily: DISPLAY, fontWeight: 900, fontSize: clave ? 92 : 80, lineHeight: 1.1, color: oscuro ? K.blanco : K.negro, textTransform: "uppercase", letterSpacing: -1 }}>{w}</span>
        );
        return (
          <span key={i} style={{ display: "inline-block", scale: String(interpolate(s, [0, 1], [1.7, 1])), rotate: `${(1 - s) * (i % 2 ? 10 : -10)}deg`, opacity: Math.min(1, s * 3) }}>
            {clave ? (
              <Highlight color={oscuro ? "rgba(255,46,136,0.9)" : "rgba(255,255,255,0.95)"} iterations={1} progress={ip(frame, [p.from, p.from + 10], [0, 1], (t) => t)}>
                {texto}
              </Highlight>
            ) : (
              texto
            )}
          </span>
        );
      })}
    </div>
  );
};

// ------------------------------------------------------------------ barras de espectro y zoom con el bajo (skill audio-visualization)
const MEZCLA = staticFile("mezcla_rapido.wav");
const Espectro: React.FC<{ valores: number[] }> = ({ valores }) => (
  <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 150, display: "flex", alignItems: "flex-end", gap: 6, padding: "0 6px", opacity: 0.35 }}>
    {valores.map((v, i) => (
      <div key={i} style={{ flex: 1, height: `${Math.min(100, 8 + v * 140)}%`, background: K.negro, borderRadius: "8px 8px 0 0" }} />
    ))}
  </div>
);

const ESCENAS: Record<string, React.FC> = { intro: EIntro, s7: E7, s6: E6, s5: E5, s4: E4, s3: E3, s2: E2, s1: E1, toque: EToque, cta: ECta, like: ELike };
const IMPACTOS = timings.eventos.filter((e) => ["golpe", "numero", "tarjeta", "duele"].includes(e.tipo)).map((e) => e.f);

export const Rapido: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { audioData, dataOffsetInSeconds } = useWindowedAudioData({ src: MEZCLA, frame, fps, windowInSeconds: 10 });
  const espectro = audioData ? visualizeAudio({ fps, frame, audioData, numberOfSamples: 64, optimizeFor: "speed", dataOffsetInSeconds }) : new Array(64).fill(0);
  const bajo = Math.min(1, (espectro[0] + espectro[1] + espectro[2]) / 1.2);
  // zoom de corte: cada escena entra 14 % más grande y se asienta en 8 fotogramas
  const actual = timings.escenas.find((e) => frame >= e.from && frame < e.from + e.dur) ?? timings.escenas[0];
  const entrada = ip(frame - actual.from, [0, 8], [1.14, 1], Easing.out(Easing.cubic));
  const ult = IMPACTOS.filter((f) => f <= frame).pop() ?? -999;
  const d = frame - ult;
  const sh = d >= 0 && d < 12 ? (12 - d) * 1.3 : 0;
  return (
    <AbsoluteFill style={{ background: K.negro }}>
      <BajoCtx.Provider value={bajo}>
        <AbsoluteFill style={{ scale: String(entrada * (1 + bajo * 0.012)), translate: `${Math.sin(frame * 2.7) * sh}px ${Math.cos(frame * 2.1) * sh}px` }}>
          {timings.escenas.map((e) => {
            const Esc = ESCENAS[e.id];
            return (
              <Sequence key={e.id} from={e.from} durationInFrames={e.dur} name={e.id}>
                <Esc />
              </Sequence>
            );
          })}
          <Espectro valores={espectro.slice(0, 32)} />
          <Subtitulos />
        </AbsoluteFill>
      </BajoCtx.Provider>
      {/* destello blanco de 3 fotogramas en cada corte */}
      <AbsoluteFill style={{ background: K.blanco, opacity: interpolate(frame - actual.from, [0, 3], [actual.from === 0 ? 0 : 0.7, 0], clamp), pointerEvents: "none" }} />
      <Audio src={MEZCLA} />
    </AbsoluteFill>
  );
};
