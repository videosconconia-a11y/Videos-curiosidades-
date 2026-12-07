import { Audio } from "@remotion/media";
import React from "react";
import {
  AbsoluteFill,
  Img,
  Sequence,
  getStaticFiles,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import timings from "./timings_v2.json";
import { SplitText, gsap, useGsap } from "./useGsap";

const AZUL = "#1f45c8";
const AZUL_OSC = "#071649";
const ORO = "#ffc531";
const ROJO = "#ff4d5e";
const TURQ = "#2ee6d6";
const BLANCO = "#ffffff";
const FUENTE = "Inter, 'Noto Color Emoji', sans-serif";
const TELEFONO = "+34 603 11 45 26";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Fotos de Melilla (opcionales: si el archivo no está en public/fotos, se usa la ilustración)
const FOTOS = {
  vieja: "fotos/melilla-la-vieja.jpg",
  centro: "fotos/centro-modernista.jpg",
  plaza: "fotos/plaza-espana.jpg",
  puerto: "fotos/puerto.jpg",
  atardecer: "fotos/atardecer.jpg",
};
const existe = (f: string) => getStaticFiles().some((s) => s.name === f);

// ---------- capas de fondo ----------

const Foto: React.FC<{ src: string; zoom?: [number, number]; oscurecer?: number }> = ({
  src,
  zoom = [1.08, 1.22],
  oscurecer = 0.55,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!existe(src)) return null;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img
        src={staticFile(src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          scale: String(interpolate(frame, [0, durationInFrames], zoom, clamp)),
        }}
      />
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, rgba(7,22,73,${oscurecer}) 0%, rgba(7,22,73,${
            oscurecer * 0.5
          }) 35%, rgba(7,22,73,${Math.min(1, oscurecer + 0.35)}) 75%)`,
        }}
      />
    </AbsoluteFill>
  );
};

const Fondo: React.FC = () => {
  const frame = useCurrentFrame();
  const x = 50 + 30 * Math.sin(frame / 50);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at ${x}% 25%, #3460ff 0%, ${AZUL} 32%, ${AZUL_OSC} 100%)`,
      }}
    />
  );
};

// Silueta de Melilla la Vieja: murallas, faro, palmeras y mar (se dibuja con DrawSVG)
const olas = Array.from({ length: 13 })
  .map((_, i) => `${i === 0 ? "M" : "T"}${i * 90} 430`)
  .join(" ")
  .replace("M0 430", "M0 430 Q45 412 90 430");

const Skyline: React.FC<{ dibujar?: number; color?: string; style?: React.CSSProperties }> = ({
  dibujar = 1.6,
  color = BLANCO,
  style,
}) => {
  const ref = useGsap<HTMLDivElement>((tl) => {
    tl.from(".trazo", { drawSVG: 0, duration: dibujar, ease: "power2.inOut", stagger: 0.12 }, 0)
      .from(".haz", { opacity: 0, duration: 0.4 }, dibujar * 0.8)
      .to(".haz", { rotation: 40, svgOrigin: "615 112", duration: 3, ease: "sine.inOut", yoyo: true, repeat: 3 }, dibujar * 0.8)
      .from(".ola", { x: -90, duration: 3, ease: "none", repeat: 3 }, 0);
  });
  return (
    <div ref={ref} style={style}>
      <svg viewBox="0 0 1080 460" width={1080} height={460} fill="none">
        <path
          className="haz"
          d="M615 112 L1080 20 L1080 200 Z"
          fill={ORO}
          opacity={0.18}
        />
        <g stroke={color} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round">
          <path
            className="trazo"
            d="M0 390 C110 350 190 310 250 300 L260 250 L280 250 L280 228 L300 228 L300 250 L320 250 L320 228 L340 228 L340 250 L360 250 L360 228 L380 228 L380 250 L500 250 L500 205 L520 205 L520 185 L540 185 L540 205 L560 205 L560 250 L700 250 C770 270 830 320 900 350 L1080 372"
          />
          <path className="trazo" d="M598 250 L604 132 L626 132 L632 250 M596 132 L634 132 L634 114 L596 114 Z M604 114 L615 96 L626 114" />
          <path
            className="trazo"
            d="M840 352 C835 310 832 280 836 240 M836 240 C810 225 790 230 772 246 M836 240 C862 222 884 226 900 242 M836 240 C822 210 808 205 790 205 M836 240 C852 208 868 204 884 207"
          />
          <path
            className="trazo"
            d="M960 362 C957 330 955 305 958 275 M958 275 C940 263 925 266 912 278 M958 275 C976 262 992 265 1004 276 M958 275 C948 252 937 248 924 248"
          />
        </g>
        <path className="ola" d={olas} stroke={TURQ} strokeWidth={6} opacity={0.8} />
      </svg>
    </div>
  );
};

// ---------- piezas ----------

const Titulo: React.FC<{
  children: React.ReactNode;
  size?: number;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
}> = ({ children, size = 96, color = BLANCO, className, style }) => (
  <div
    className={className}
    style={{
      fontFamily: FUENTE,
      fontWeight: 900,
      fontSize: size,
      lineHeight: 1.04,
      color,
      textAlign: "center",
      letterSpacing: -1,
      textShadow: "0 8px 30px rgba(0,0,0,0.45)",
      ...style,
    }}
  >
    {children}
  </div>
);

const Tarjeta: React.FC<{ width: number; className?: string; style?: React.CSSProperties }> = ({
  width,
  className,
  style,
}) => (
  <Img
    className={className}
    src={staticFile("tarjeta.png")}
    style={{
      width,
      borderRadius: width * 0.04,
      boxShadow: "0 40px 90px rgba(0,0,0,0.6), 0 0 0 6px rgba(255,255,255,0.18)",
      ...style,
    }}
  />
);

const Zona: React.FC<{ children: React.ReactNode; gap?: number; refDiv?: React.Ref<HTMLDivElement> }> = ({
  children,
  gap = 40,
  refDiv,
}) => (
  <AbsoluteFill
    ref={refDiv}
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

const Gancho: React.FC = () => {
  const ref = useGsap((tl) => {
    const s = SplitText.create(".ciudad", { type: "chars" });
    tl.from(s.chars, { yPercent: -160, rotate: () => gsap.utils.random(-40, 40), opacity: 0, stagger: 0.04, ease: "back.out(2.5)", duration: 0.55 }, 0)
      .from(".pin", { y: -200, opacity: 0, ease: "bounce.out", duration: 0.7 }, 0.15)
      .from(".tu", { x: -900, ease: "expo.out", duration: 0.6 }, 0.4)
      .from(".ellos", { x: 900, ease: "expo.out", duration: 0.6 }, 1.1)
      .from(".num", { textContent: 0, snap: { textContent: 1 }, duration: 1.3, ease: "power2.out" }, 1.2)
      .from(".est", { scale: 0, rotate: -180, stagger: 0.08, ease: "back.out(3)", duration: 0.4 }, 1.9)
      .to(".tu", { x: -14, repeat: 7, yoyo: true, duration: 0.05, ease: "none" }, 2.7)
      .to(".tu .cifra", { color: ROJO, scale: 0.8, duration: 0.3 }, 2.7);
  });
  return (
    <AbsoluteFill>
      <Foto src={FOTOS.vieja} />
      <Zona gap={30} refDiv={ref}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <span className="pin" style={{ fontSize: 80, fontFamily: FUENTE }}>
            📍
          </span>
          <Titulo className="ciudad" size={120} color={ORO}>
            MELILLA
          </Titulo>
        </div>
        <div
          className="tu"
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "rgba(255,255,255,0.12)",
            border: `5px solid ${ROJO}`,
            borderRadius: 36,
            padding: "22px 40px",
            backdropFilter: "blur(6px)",
          }}
        >
          <Titulo size={50} style={{ textAlign: "left" }}>
            TU NEGOCIO
          </Titulo>
          <Titulo className="cifra" size={130}>
            5
          </Titulo>
        </div>
        <div
          className="ellos"
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            background: "rgba(255,197,49,0.16)",
            border: `5px solid ${ORO}`,
            borderRadius: 36,
            padding: "20px 40px",
          }}
        >
          <div style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Titulo size={50} style={{ textAlign: "left" }}>
              EL DE
              <br />
              ENFRENTE
            </Titulo>
            <Titulo className="num" size={150} color={ORO}>
              500
            </Titulo>
          </div>
          <div style={{ display: "flex", gap: 14 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="est" style={{ fontSize: 60, color: ORO, fontFamily: "DejaVu Sans" }}>
                ★
              </span>
            ))}
          </div>
        </div>
      </Zona>
    </AbsoluteFill>
  );
};

const Peor: React.FC = () => {
  const ref = useGsap((tl) => {
    tl.from(".pre", { y: 60, opacity: 0, duration: 0.35 }, 0)
      .from(".peor", { scale: 3, opacity: 0, ease: "expo.out", duration: 0.4 }, 0.1)
      .from(".tacha", { drawSVG: 0, duration: 0.3, ease: "power2.in" }, 0.6)
      .to(".peor", { scrambleText: { text: "¡NO!", chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ★", speed: 0.6 }, color: ORO, duration: 0.6 }, 0.95)
      .to(".tacha", { opacity: 0, duration: 0.15 }, 0.95);
  });
  return (
    <Zona refDiv={ref} gap={20}>
      <Titulo className="pre" size={84}>
        ¿LO HACES…
      </Titulo>
      <div style={{ position: "relative" }}>
        <Titulo className="peor" size={240} color={ROJO}>
          PEOR?
        </Titulo>
        <svg width={760} height={300} viewBox="0 0 760 300" style={{ position: "absolute", left: -40, top: 0 }}>
          <path className="tacha" d="M20 190 L740 110" stroke={BLANCO} strokeWidth={26} strokeLinecap="round" />
        </svg>
      </div>
    </Zona>
  );
};

const Olvido: React.FC = () => {
  const ref = useGsap((tl) => {
    const a = SplitText.create(".contentos", { type: "words" });
    const b = SplitText.create(".olvidan", { type: "chars,words" });
    tl.from(".cara", { scale: 0, rotate: -90, ease: "back.out(2)", duration: 0.5 }, 0)
      .from(a.words, { y: 80, opacity: 0, stagger: 0.12, ease: "back.out(2)" }, 0.15)
      .from(".nube", { drawSVG: 0, duration: 0.6, ease: "power1.inOut" }, 0.4)
      .from(".estrella", { scale: 0, ease: "back.out(3)", duration: 0.4 }, 0.8)
      .from(b.chars, { opacity: 0, y: -40, stagger: 0.015, duration: 0.3 }, 1.45)
      // la reseña "se evapora"
      .to(".estrella", { y: -90, opacity: 0, scale: 0.4, rotate: 90, duration: 0.7, ease: "power2.in" }, 1.8)
      .to(".nube", { drawSVG: "100% 100%", duration: 0.6, ease: "power2.in" }, 1.9)
      .to(b.chars, { y: () => gsap.utils.random(10, 40), rotate: () => gsap.utils.random(-14, 14), duration: 0.6, ease: "bounce.out", stagger: 0.01 }, 2.4);
  });
  return (
    <AbsoluteFill>
      <Foto src={FOTOS.plaza} oscurecer={0.7} />
      <Zona refDiv={ref} gap={40}>
        <div style={{ position: "relative", width: 420, height: 300 }}>
          <span className="cara" style={{ position: "absolute", left: 0, bottom: 0, fontSize: 190, fontFamily: FUENTE }}>
            😊
          </span>
          <svg width={260} height={190} viewBox="0 0 260 190" style={{ position: "absolute", right: 0, top: 0 }}>
            <path
              className="nube"
              d="M60 140 C20 140 10 95 45 85 C40 40 95 25 115 55 C135 15 205 25 200 70 C245 75 245 140 200 140 Z M70 160 a12 12 0 1 0 0.1 0 M40 180 a7 7 0 1 0 0.1 0"
              stroke={BLANCO}
              strokeWidth={8}
              fill="rgba(255,255,255,0.12)"
            />
            <text className="estrella" x={92} y={122} fontSize={70} fill={ORO} fontFamily="DejaVu Sans" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
              ★
            </text>
          </svg>
        </div>
        <Titulo className="contentos" size={96}>
          SALEN ENCANTADOS…
        </Titulo>
        <Titulo className="olvidan" size={88} color={ORO}>
          …Y SE OLVIDAN DE LA RESEÑA
        </Titulo>
      </Zona>
    </AbsoluteFill>
  );
};

const Solucion: React.FC = () => {
  const ref = useGsap((tl) => {
    const s = SplitText.create(".frase", { type: "words" });
    tl.from(s.words, { y: 50, opacity: 0, stagger: 0.07, ease: "back.out(2)" }, 0)
      .from(".giro", { rotationY: 540, scale: 0.2, duration: 1.1, ease: "power3.out" }, 0.15)
      .from(".aro", { drawSVG: "50% 50%", duration: 0.8, ease: "power2.out" }, 0.9)
      .fromTo(".brillo", { xPercent: -250 }, { xPercent: 350, duration: 0.7, ease: "power1.inOut" }, 1.1)
      .to(".giro", { y: -14, rotation: -3, duration: 0.6, yoyo: true, repeat: 2, ease: "sine.inOut" }, 1.25);
  });
  return (
    <Zona refDiv={ref} gap={50}>
      <Titulo className="frase" size={84} color={ORO}>
        CABE EN LA PALMA DE TU MANO
      </Titulo>
      <div style={{ position: "relative", perspective: 1400 }}>
        <svg width={860} height={860} viewBox="0 0 860 860" style={{ position: "absolute", left: -90, top: -90 }}>
          <circle className="aro" cx={430} cy={430} r={410} stroke={TURQ} strokeWidth={8} fill="none" />
        </svg>
        <div className="giro" style={{ position: "relative", overflow: "hidden", borderRadius: 28, transformStyle: "preserve-3d" }}>
          <Tarjeta width={680} />
          <div
            className="brillo"
            style={{
              position: "absolute",
              top: -100,
              bottom: -100,
              left: 0,
              width: "30%",
              background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)",
              rotate: "18deg",
            }}
          />
        </div>
      </div>
    </Zona>
  );
};

const Toque: React.FC = () => {
  const ref = useGsap((tl) => {
    tl.set(".chispa", { opacity: 0 }, 0)
      .set(".chispa", { opacity: 1 }, 1.25)
      .from(".movil", { y: -620, rotation: -18, duration: 1.25, ease: "power3.inOut" }, 0)
      .addLabel("contacto", 1.25)
      .from(".onda", { drawSVG: 0, opacity: 0, stagger: 0.1, duration: 0.35, ease: "power1.out" }, "contacto")
      .to(".onda", { opacity: 0, scale: 1.4, svgOrigin: "200 200", stagger: 0.1, duration: 0.5 }, "contacto+=0.4")
      .to(".chispa", {
        x: (i: number) => Math.cos((i / 14) * Math.PI * 2) * gsap.utils.random(260, 420),
        y: (i: number) => Math.sin((i / 14) * Math.PI * 2) * gsap.utils.random(260, 420),
        rotate: () => gsap.utils.random(-200, 200),
        opacity: 0,
        duration: 1.1,
        ease: "power3.out",
      }, "contacto")
      .to(".movil", { y: -110, rotation: 0, duration: 0.5, ease: "back.out(2)" }, "contacto+=0.15")
      .from(".pantalla", { opacity: 0, duration: 0.2 }, "contacto+=0.1")
      .from(".pantalla > *", { y: 30, opacity: 0, stagger: 0.08, duration: 0.3 }, "contacto+=0.25")
      .from(".zas", { scale: 0, rotation: -40, ease: "back.out(3)", duration: 0.4 }, "contacto+=0.3")
      .to(".boton", { scale: 0.9, duration: 0.12, yoyo: true, repeat: 1 }, "contacto+=1.6");
  });
  return (
    <AbsoluteFill ref={ref}>
      <AbsoluteFill style={{ top: 600, bottom: 640, height: "auto", alignItems: "center", justifyContent: "center" }}>
        <Tarjeta width={540} />
      </AbsoluteFill>
      <svg width={400} height={400} viewBox="0 0 400 400" style={{ position: "absolute", left: 340, top: 640 }}>
        {[90, 140, 190].map((r) => (
          <path
            key={r}
            className="onda"
            d={`M${200 - r * 0.7} ${200 - r * 0.7} A${r} ${r} 0 0 1 ${200 + r * 0.7} ${200 - r * 0.7}`}
            stroke={ORO}
            strokeWidth={14}
            strokeLinecap="round"
            fill="none"
          />
        ))}
      </svg>
      {Array.from({ length: 14 }).map((_, i) => (
        <span
          key={i}
          className="chispa"
          style={{
            position: "absolute",
            left: 515,
            top: 790,
            fontSize: 54,
            color: i % 2 ? ORO : BLANCO,
            fontFamily: "DejaVu Sans",
          }}
        >
          ★
        </span>
      ))}
      <AbsoluteFill className="movil" style={{ top: 180, bottom: "auto", height: "auto", alignItems: "center" }}>
        <div style={{ width: 340, height: 660, borderRadius: 58, background: "#0d0d10", padding: 16, boxShadow: "0 30px 80px rgba(0,0,0,0.6)" }}>
          <div style={{ width: "100%", height: "100%", borderRadius: 44, background: "#1c2030", overflow: "hidden", position: "relative" }}>
            <div
              className="pantalla"
              style={{
                position: "absolute",
                inset: 0,
                background: BLANCO,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 22,
                padding: 22,
              }}
            >
              <div style={{ fontFamily: FUENTE, fontWeight: 800, fontSize: 34, color: "#222" }}>Tu negocio</div>
              <div style={{ fontFamily: FUENTE, fontSize: 22, color: "#777" }}>📍 Melilla</div>
              <div style={{ fontSize: 48, color: ORO, fontFamily: "DejaVu Sans", letterSpacing: 2 }}>★★★★★</div>
              <div style={{ fontFamily: FUENTE, fontSize: 24, color: "#555" }}>Valora tu experiencia</div>
              <div
                className="boton"
                style={{ background: AZUL, color: BLANCO, fontFamily: FUENTE, fontWeight: 800, fontSize: 26, padding: "14px 26px", borderRadius: 40 }}
              >
                Escribir reseña
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
      <div
        className="zas"
        style={{
          position: "absolute",
          top: 190,
          left: 700,
          rotate: "10deg",
          background: ORO,
          color: AZUL_OSC,
          fontFamily: FUENTE,
          fontWeight: 900,
          fontSize: 58,
          padding: "14px 28px",
          borderRadius: 26,
          boxShadow: "0 14px 40px rgba(0,0,0,0.4)",
        }}
      >
        ¡ZAS!
      </div>
    </AbsoluteFill>
  );
};

const Sin: React.FC = () => {
  const ref = useGsap((tl) => {
    const golpe = { scale: 3.2, opacity: 0, rotation: () => gsap.utils.random(-25, 25), ease: "expo.out", duration: 0.45 };
    tl.from(".g1", golpe, 0)
      .fromTo(".x1", { drawSVG: 0 }, { drawSVG: "100%", duration: 0.25 }, 0.4)
      .from(".g2", golpe, 0.85)
      .fromTo(".x2", { drawSVG: 0 }, { drawSVG: "100%", duration: 0.25 }, 1.25)
      .from(".g3", golpe, 1.75)
      .from(".reloj", { drawSVG: 0, duration: 0.7, ease: "power2.inOut" }, 1.75)
      .fromTo(".aguja", { rotation: 0 }, { rotation: 360, svgOrigin: "100 100", duration: 0.7, ease: "power2.inOut" }, 1.75);
  });
  const Tachado: React.FC<{ cls: string }> = ({ cls }) => (
    <svg width={760} height={120} viewBox="0 0 760 120" style={{ position: "absolute", left: -30, top: 10 }}>
      <path className={cls} d="M10 70 L750 50" stroke={ROJO} strokeWidth={18} strokeLinecap="round" />
    </svg>
  );
  return (
    <Zona refDiv={ref} gap={50}>
      <div className="g1" style={{ position: "relative" }}>
        <Titulo size={120}>SIN APPS</Titulo>
        <Tachado cls="x1" />
      </div>
      <div className="g2" style={{ position: "relative" }}>
        <Titulo size={120}>SIN BUSCARTE</Titulo>
        <Tachado cls="x2" />
      </div>
      <div className="g3" style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <svg width={130} height={130} viewBox="0 0 200 200">
          <circle className="reloj" cx={100} cy={100} r={80} stroke={ORO} strokeWidth={18} fill="none" />
          <line className="aguja" x1={100} y1={100} x2={100} y2={42} stroke={ORO} strokeWidth={14} strokeLinecap="round" />
        </svg>
        <Titulo size={120} color={ORO}>
          AL INSTANTE
        </Titulo>
      </div>
    </Zona>
  );
};

const Polaroid: React.FC<{ src: string; texto: string; className: string; emoji: string }> = ({ src, texto, className, emoji }) => (
  <div
    className={className}
    style={{
      background: BLANCO,
      padding: "18px 18px 0",
      width: 400,
      boxShadow: "0 25px 60px rgba(0,0,0,0.5)",
      position: "absolute",
    }}
  >
    <div style={{ width: 364, height: 330, overflow: "hidden", background: `linear-gradient(135deg, ${AZUL}, ${TURQ})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {existe(src) ? (
        <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      ) : (
        <span style={{ fontSize: 150, fontFamily: FUENTE }}>{emoji}</span>
      )}
    </div>
    <div style={{ fontFamily: FUENTE, fontWeight: 800, fontSize: 36, color: AZUL_OSC, textAlign: "center", padding: "16px 0 20px" }}>{texto}</div>
  </div>
);

const MelillaEscena: React.FC = () => {
  const ref = useGsap((tl) => {
    const s = SplitText.create(".lema", { type: "words" });
    tl.from(".p1", { x: -900, rotation: -60, duration: 0.7, ease: "power3.out" }, 0)
      .from(".p2", { x: 900, rotation: 50, duration: 0.7, ease: "power3.out" }, 0.75)
      .from(".p3", { y: 900, rotation: -40, duration: 0.7, ease: "power3.out" }, 1.5)
      .from(".sello", { scale: 4, opacity: 0, rotation: -30, duration: 0.4, ease: "expo.out" }, 2.4)
      .from(s.words, { y: 40, opacity: 0, stagger: 0.06, ease: "back.out(2)" }, 2.6);
  });
  return (
    <AbsoluteFill>
      <Foto src={FOTOS.centro} oscurecer={0.75} />
      <AbsoluteFill ref={ref}>
        <div style={{ position: "absolute", top: 180, left: 0, right: 0, height: 760 }}>
          <div style={{ position: "absolute", left: 60, top: 20 }}>
            <Polaroid className="p1" src={FOTOS.centro} texto="Centro modernista" emoji="🏛️" />
          </div>
          <div style={{ position: "absolute", left: 600, top: 80, rotate: "6deg" }}>
            <Polaroid className="p2" src={FOTOS.puerto} texto="El puerto" emoji="⚓" />
          </div>
          <div style={{ position: "absolute", left: 320, top: 400, rotate: "-4deg" }}>
            <Polaroid className="p3" src={FOTOS.vieja} texto="Melilla la Vieja" emoji="🏰" />
          </div>
        </div>
        <div
          className="sello"
          style={{
            position: "absolute",
            left: 90,
            top: 1040,
            right: 90,
            textAlign: "center",
          }}
        >
          <Titulo className="lema" size={64} color={ORO}>
            FUNCIONA EN CUALQUIER NEGOCIO DE MELILLA
          </Titulo>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Mas: React.FC = () => {
  const ref = useGsap((tl) => {
    tl.from(".fila", { x: (i: number) => (i % 2 ? 900 : -900), stagger: 1.2, duration: 0.55, ease: "expo.out" }, 0)
      .from(".flecha", { drawSVG: 0, stagger: 1.2, duration: 0.5 }, 0.35)
      .fromTo(
        ".lluvia",
        { y: () => gsap.utils.random(-400, -100), x: () => gsap.utils.random(0, 1000), rotation: 0 },
        { y: 1500, rotation: () => gsap.utils.random(-360, 360), duration: () => gsap.utils.random(2, 3.2), stagger: 0.12, ease: "none" },
        0.3,
      );
  });
  const filas: [string, string][] = [
    ["+ RESEÑAS", ORO],
    ["+ CONFIANZA", BLANCO],
    ["+ CLIENTES", TURQ],
  ];
  return (
    <AbsoluteFill ref={ref}>
      {Array.from({ length: 20 }).map((_, i) => (
        <span key={i} className="lluvia" style={{ position: "absolute", top: 0, left: 0, fontSize: 40 + (i % 4) * 12, color: ORO, opacity: 0.5, fontFamily: "DejaVu Sans" }}>
          ★
        </span>
      ))}
      <Zona gap={40}>
        {filas.map(([t, c]) => (
          <div
            key={t}
            className="fila"
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "rgba(255,255,255,0.12)",
              borderRadius: 34,
              padding: "26px 40px",
            }}
          >
            <Titulo size={84} color={c} style={{ textAlign: "left" }}>
              {t}
            </Titulo>
            <svg width={110} height={110} viewBox="0 0 110 110">
              <path className="flecha" d="M15 95 L95 15 M45 15 L95 15 L95 65" stroke={c} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          </div>
        ))}
      </Zona>
    </AbsoluteFill>
  );
};

const Cta: React.FC = () => {
  const ref = useGsap((tl) => {
    const s = SplitText.create(".quieres", { type: "words,chars" });
    tl.from(s.chars, { y: 120, opacity: 0, rotationX: -90, stagger: 0.03, ease: "back.out(2)", duration: 0.5 }, 0)
      .from(".tarj", { y: 500, rotation: 25, duration: 0.8, ease: "back.out(1.4)" }, 0.2)
      .from(".pastilla", { scaleX: 0, duration: 0.45, ease: "expo.out" }, 0.9)
      .from(".tel", { scrambleText: { text: "+00 000 00 00 00", chars: "0123456789", speed: 0.4 }, duration: 0.01 }, 0.9)
      .to(".tel", { scrambleText: { text: TELEFONO, chars: "0123456789", revealDelay: 0.3, speed: 0.5 }, duration: 1.6 }, 0.95)
      .to(".pastilla", { scale: 1.05, duration: 0.35, yoyo: true, repeat: 7, ease: "sine.inOut" }, 2.6)
      .to(".tarj", { y: -16, duration: 0.8, yoyo: true, repeat: 5, ease: "sine.inOut" }, 1.0)
      .from(".marca", { opacity: 0, y: 30 }, 1.8)
      .from(".coment", { opacity: 0, scale: 0.6, ease: "back.out(2)" }, 3.2);
  });
  return (
    <AbsoluteFill>
      <Foto src={FOTOS.atardecer} oscurecer={0.6} zoom={[1.2, 1.05]} />
      {!existe(FOTOS.atardecer) ? <Skyline style={{ position: "absolute", top: 1470, left: 0, opacity: 0.35 }} dibujar={2} /> : null}
      <Zona refDiv={ref} gap={36}>
        <Titulo className="quieres" size={100} style={{ perspective: 600 }}>
          ¿QUIERES LA TUYA?
        </Titulo>
        <Tarjeta className="tarj" width={400} style={{ rotate: "-5deg" }} />
        <div className="pastilla" style={{ background: ORO, borderRadius: 40, padding: "24px 36px", boxShadow: "0 20px 60px rgba(255,197,49,0.45)" }}>
          <Titulo size={86} color={AZUL_OSC} style={{ textShadow: "none", whiteSpace: "nowrap" }}>
            📞 <span className="tel">{TELEFONO}</span>
          </Titulo>
        </div>
        <Titulo className="marca" size={44}>
          Tarjetas NFC de reseñas · Melilla
        </Titulo>
        <Titulo className="coment" size={42} color={ORO}>
          💬 ¿Cuántas reseñas tiene tu negocio? Comenta 👇
        </Titulo>
      </Zona>
    </AbsoluteFill>
  );
};

// ---------- subtítulos palabra a palabra ----------

const Subtitulo: React.FC<{ texto: string; dur: number }> = ({ texto, dur }) => {
  const frame = useCurrentFrame();
  const palabras = texto.split(" ");
  const total = texto.length;
  let acc = 0;
  return (
    <AbsoluteFill style={{ top: 1310, bottom: "auto", height: "auto", left: 90, right: 90, width: "auto", alignItems: "center", opacity: interpolate(frame, [0, 5], [0, 1], clamp) }}>
      <div style={{ background: "rgba(0,0,0,0.62)", borderRadius: 26, padding: "18px 28px", textAlign: "center", fontFamily: FUENTE, fontWeight: 800, fontSize: 50, lineHeight: 1.25, color: BLANCO }}>
        {palabras.map((p, i) => {
          const ini = (acc / total) * (dur - 6);
          acc += p.length + 1;
          const activa = frame >= ini;
          const reciente = activa && frame < ini + 6;
          return (
            <span key={i} style={{ color: reciente ? ORO : activa ? BLANCO : "rgba(255,255,255,0.45)" }}>
              {p}{" "}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// Fondo del gancho cuando no hay foto: la silueta de Melilla la Vieja dibujándose
const FondoGancho: React.FC = () =>
  existe(FOTOS.vieja) ? null : <Skyline style={{ position: "absolute", top: 1470, left: 0, opacity: 0.4 }} />;

const ESCENAS: Record<string, React.FC> = {
  gancho: Gancho,
  peor: Peor,
  olvido: Olvido,
  solucion: Solucion,
  toque: Toque,
  sin: Sin,
  melilla: MelillaEscena,
  mas: Mas,
  cta: Cta,
};

export const AnuncioV2: React.FC = () => {
  const g = timings.escenas[0];
  return (
    <AbsoluteFill style={{ background: AZUL_OSC }}>
      <Fondo />
      <Sequence name="silueta Melilla" from={g.from} durationInFrames={g.dur}>
        <FondoGancho />
      </Sequence>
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
      <Audio src={staticFile("mezcla_v2.wav")} />
    </AbsoluteFill>
  );
};
