import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { DISPLAY, EMOJI, P, SEMI, T, TELEFONO, TEXTO, clamp, escena, ev, ip, muelle, suave } from "./comun";
import {
  Dedo,
  MOVIL_H,
  MOVIL_W,
  Movil,
  Notificacion,
  PantallaBuscar,
  PantallaEscribir,
  PantallaFicha,
  PantallaInicio,
  PantallaPublicar,
  PantallaPuntuar,
  PantallaResultados,
  PantallaValorar,
  toqueDe,
} from "./Movil";

// ------------------------------------------------------------------ geometría del mundo
const W = 1080;
const H = 1920;
const RUTA_X = 150; // ruta del cliente (columna izquierda)
const Y = [1500, 2500, 3500, 4500, 5500, 6900, 7900]; // estaciones 1..7
const TARJETA = { x: 1830, y: 1500, lado: 560 }; // columna derecha
const RUTA2_X = 1080 + RUTA_X;
const MOVIL_X = 470; // borde izquierdo del móvil en cada estación

const fin = (id: string) => escena(id).from + escena(id).dur;
const ESC = ["p1", "p2", "p3", "p4", "p5"].map(escena);

// ------------------------------------------------------------------ cámara: un único plano continuo
type Key = [number, number, number, number]; // fotograma, foco x, foco y, zoom
const keys = (): Key[] => {
  const k: Key[] = [];
  const add = (f: number, x: number, y: number, z: number) => {
    const fr = Math.round(f);
    if (k.length && fr <= k[k.length - 1][0]) return;
    k.push([fr, x, y, z]);
  };
  add(0, 540, 640, 1.1);
  add(ESC[0].from - 16, 540, 700, 1.0);
  ESC.forEach((e, i) => {
    add(e.from - 14, i === 0 ? 540 : 540, i === 0 ? 700 : Y[i - 1], i === 0 ? 1.0 : 1.03);
    add(e.from + 24, 540, Y[i], 1.0);
  });
  const m = escena("mensaje");
  add(m.from, 540, Y[4], 1.03);
  add(fin("mensaje") - 4, 540, Y[4] + 40, 1.12);
  const l = escena("luego");
  add(l.from + 40, 540, Y[4] + 700, 0.56);
  add(fin("luego") - 6, 540, Y[4] + 760, 0.54);
  const [zoom] = ev("zoom");
  const [uno] = ev("uno");
  add(zoom + 50, 1080, 4430, 0.21);
  add(uno - 34, 1080, 4410, 0.213);
  add(uno + 6, 1620, 1620, 1.0);
  const t = escena("toque");
  const [nfc] = ev("nfc");
  add(t.from + 10, 1640, 1620, 1.0);
  add(nfc + 30, 1780, 1640, 1.06);
  add(fin("toque") - 4, 1800, 1660, 1.12);
  const c = escena("cta");
  add(c.from + 40, 1620, 1960, 0.94);
  add(T.total, 1620, 1980, 0.93);
  return k;
};
const KEYS = keys();
const camara = (frame: number) => {
  const fs = KEYS.map((k) => k[0]);
  const o = { ...clamp, easing: suave };
  return {
    x: interpolate(frame, fs, KEYS.map((k) => k[1]), o),
    y: interpolate(frame, fs, KEYS.map((k) => k[2]), o),
    z: Math.exp(interpolate(frame, fs, KEYS.map((k) => Math.log(k[3])), o)),
  };
};

// ------------------------------------------------------------------ piezas del mundo
const Puntos: React.FC = () => (
  <svg width={2400} height={9000} style={{ position: "absolute", left: -120, top: -100 }}>
    <defs>
      <pattern id="puntos" width={60} height={60} patternUnits="userSpaceOnUse">
        <circle cx={30} cy={30} r={3.4} fill={P.punto} />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#puntos)" />
  </svg>
);

const Numero: React.FC<{ n: number; x: number; y: number; color: string; o?: number; s?: number }> = ({ n, x, y, color, o = 1, s = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y - 470,
      fontFamily: DISPLAY,
      fontWeight: 900,
      fontSize: 300,
      lineHeight: 1,
      color,
      opacity: o,
      scale: String(s),
      transformOrigin: "0% 0%",
      fontVariantNumeric: "tabular-nums",
    }}
  >
    {n}
  </div>
);

const Nodo: React.FC<{ x: number; y: number; lleno: number; color?: string }> = ({ x, y, lleno, color = P.tinta }) => (
  <div
    style={{
      position: "absolute",
      left: x - 34,
      top: y - 34,
      width: 68,
      height: 68,
      borderRadius: 34,
      background: P.blanco,
      border: `8px solid ${lleno > 0 ? color : P.gris}`,
      boxSizing: "border-box",
    }}
  >
    <div style={{ position: "absolute", inset: 8, borderRadius: 30, background: color, scale: String(lleno) }} />
  </div>
);

/** Subtítulos limpios: tinta sobre blanco, por grupos cortos. */
const Subtitulo: React.FC<{ texto: string; desde: number; dur: number }> = ({ texto, desde, dur }) => {
  const frame = useCurrentFrame() - desde;
  const { fps } = useVideoConfig();
  if (frame < 0 || frame > dur) return null;
  const palabras = texto.split(" ");
  const grupos: string[][] = [];
  const corto = texto.length <= 30;
  for (let i = 0; i < palabras.length; ) {
    const n = corto ? palabras.length : palabras[i].length <= 3 || (palabras[i + 1] ?? "").length <= 3 ? 4 : 3;
    grupos.push(palabras.slice(i, i + n));
    i += n;
  }
  let acc = 0;
  const tramos = grupos.map((g) => {
    const ini = (acc / texto.length) * (dur - 0.15 * fps);
    acc += g.join(" ").length + 1;
    return { g, ini };
  });
  const actual = [...tramos].reverse().find((t) => frame >= t.ini) ?? tramos[0];
  const p = ip(frame - actual.ini, [0, 0.14 * fps], [0, 1]);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1560, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          background: P.blanco,
          color: P.tinta,
          fontFamily: TEXTO,
          fontWeight: 700,
          fontSize: 54,
          lineHeight: 1.15,
          padding: "18px 34px",
          borderRadius: 26,
          maxWidth: 900,
          textAlign: "center",
          boxShadow: "0 12px 30px rgba(15,27,58,0.14)",
          opacity: Math.min(1, p * 2),
          translate: `0 ${(1 - p) * 18}px`,
        }}
      >
        {actual.g.join(" ")}
      </div>
    </div>
  );
};

/** Barra de progreso tipo historias: un segmento por paso. */
const Progreso: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pasos = ev("paso");
  const [rotura] = ev("rotura");
  const [uno] = ev("uno");
  const cta = escena("cta").from;
  const entra = ip(frame, [pasos[0] - 10, pasos[0] + 10], [0, 1]);
  const sale = ip(frame, [cta - 10, cta + 10], [1, 0]);
  const cambio = ip(frame, [uno - 8, uno + 8], [0, 1]);
  const roto = ip(frame, [rotura, rotura + 0.2 * fps], [0, 1]);
  const seg = (lleno: number, color: string, i: number, n: number) => (
    <div key={`${n}-${i}`} style={{ flex: 1, height: 14, borderRadius: 7, background: P.grisClaro, overflow: "hidden" }}>
      <div style={{ width: `${lleno * 100}%`, height: "100%", background: color, borderRadius: 7 }} />
    </div>
  );
  return (
    <div style={{ position: "absolute", top: 70, left: 60, right: 60, opacity: entra * sale }}>
      <div style={{ display: "flex", gap: 10, opacity: 1 - cambio }}>
        {Array.from({ length: 7 }).map((_, i) => {
          if (i < 5) return seg(ip(frame, [pasos[i], pasos[i] + 0.3 * fps], [0, 1]), P.tinta, i, 7);
          return seg(roto, P.rojo, i, 7);
        })}
      </div>
      <div style={{ display: "flex", marginTop: -14, opacity: cambio }}>{seg(cambio, P.azul, 0, 1)}</div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, fontFamily: TEXTO, fontWeight: 700, fontSize: 32, color: P.tinta }}>
        <span style={{ opacity: 1 - cambio }}>
          Paso {Math.max(1, pasos.filter((p) => frame >= p).length)} de 7
        </span>
        <span style={{ opacity: cambio, color: P.azul, position: "absolute", left: 0 }}>1 toque y listo</span>
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ composición
export const Pasos: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = camara(frame);

  const pasos = ev("paso");
  const [teclear] = ev("teclear");
  const [tap] = ev("tap");
  const [mensaje] = ev("mensaje");
  const [rotura] = ev("rotura");
  const [zoom] = ev("zoom");
  const [uno] = ev("uno");
  const [nfc] = ev("nfc");
  const estrellas = ev("estrella");
  const [publicar] = ev("publicar");
  const golpes = ev("golpe");
  const gancho = escena("gancho");
  const luego = escena("luego");
  const cta = escena("cta");

  // cliente: punto que recorre la ruta
  const yCliente = interpolate(frame, [pasos[0] - 14, ...pasos.flatMap((p, i) => (i === 0 ? [p + 20] : [p - 12, p + 20]))], [Y[0] - 380, ...Y.slice(0, 5).flatMap((y, i) => (i === 0 ? [y] : [y, y]))], { ...clamp, easing: suave });
  const xCliente = RUTA_X + ip(frame, [rotura - 0.4 * fps, rotura + 0.4 * fps], [0, -260]);
  const oCliente = ip(frame, [pasos[0] - 14, pasos[0] + 6], [0, 1]) * ip(frame, [rotura, rotura + 0.4 * fps], [1, 0]);
  const progresoRuta = yCliente; // la línea sólida llega hasta el cliente

  // gancho: titular por palabras
  const lineas = ["¿Por qué tus", "clientes no te", "dejan reseñas?"];
  const palabras = lineas.join(" ").split(" ");
  const durVoz = gancho.dur - 30;
  const golpeG = muelle(frame, golpes[0], fps, 12, 240);

  // estación 2: tecleo
  const textoBuscar = "Bar de Melilla";
  const nTeclas = Math.max(0, Math.min(textoBuscar.length, Math.floor((frame - teclear) / (T.tecla * fps)) + 1));
  // estación 4: desplazamiento
  const scroll = ip(frame, [pasos[3] + 10, escena("p5").from + 10], [0, 760], suave);
  // estación 5 y abandono
  const notif = muelle(frame, mensaje, fps, 16, 200);
  const apartar = ip(frame, [luego.from + 10, luego.from + 50], [0, 1], suave);
  const roto = ip(frame, [rotura, rotura + 0.3 * fps], [0, 1]);

  // toque NFC
  const t0 = escena("toque").from;
  const subeMovil = ip(frame, [t0 - 10, nfc], [0, 1], suave);
  const movilX = TARJETA.x - MOVIL_W / 2 + interpolate(subeMovil, [0, 1], [260, -40]);
  const movilY = TARJETA.y - MOVIL_H / 2 + interpolate(subeMovil, [0, 1], [1400, 120]);
  const ondas = interpolate(frame, [nfc, nfc + 0.6 * fps], [0, 1], clamp);
  const abierta = ip(frame, [nfc + 4, nfc + 16], [0, 1]);
  const llenas = estrellas.map((e) => muelle(frame, e, fps, 9, 260));
  const pulsar = interpolate(frame, [publicar, publicar + 6, publicar + 14], [1, 0.93, 1], clamp);
  const hecho = frame >= publicar + 10 ? 1 : 0;
  const quitaMovil = ip(frame, [cta.from, cta.from + 30], [0, 1], suave);
  // CTA: la tarjeta pasa al centro
  const centrar = ip(frame, [cta.from, cta.from + 40], [0, 1], suave);
  const tx = interpolate(centrar, [0, 1], [TARJETA.x, 1620]);
  const ty = interpolate(centrar, [0, 1], [TARJETA.y, 1560]);
  const etiquetas = ip(frame, [zoom + 20, zoom + 40], [0, 1]) * ip(frame, [cta.from - 10, cta.from + 10], [1, 0]);
  const unoPop = muelle(frame, uno, fps, 11, 220);
  const ctaIn = (d: number) => muelle(frame, cta.from + d * fps, fps, 15, 170);

  // dedo en cada estación
  const dedo = (() => {
    if (frame < pasos[0] - 10 || frame > luego.from + 20) return null;
    const enP1 = pasos[0] + 0.55 * fps;
    if (frame < pasos[1] - 14) return { x: MOVIL_X + 16 + 44 + 2 * (88 + 30) - 72, y: Y[0] - 450 + 16 + 80 + 50 + 44 + 138, t: toqueDe(frame, enP1, fps) };
    if (frame < pasos[2] - 14) return null;
    if (frame < pasos[3] - 14) return { x: MOVIL_X + 300, y: Y[2] - 450 + 16 + 80 + 30 + 88 + 22 + 140 + 70, t: toqueDe(frame, tap, fps) };
    if (frame < pasos[4] - 14) return { x: MOVIL_X + 440, y: Y[3] + 120 + Math.sin(frame / 6) * 60, t: 0 };
    const acerca = ip(frame, [pasos[4] + 10, mensaje - 4], [0, 1], suave);
    return { x: MOVIL_X + 270 + (1 - acerca) * 160, y: Y[4] - 450 + 16 + 80 + 40 + 60 + 5 * 30 + 60 + 50 + (1 - acerca) * 260, t: 0, o: 1 - apartar };
  })();

  const mundo = (
    <div style={{ position: "absolute", left: 0, top: 0, width: 2160, height: 8800 }}>
      <Puntos />

      {/* ---------------- gancho */}
      <div style={{ position: "absolute", left: 80, top: 180, width: 940 }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 104, lineHeight: 1.0, color: P.tinta, letterSpacing: -2 }}>
          {lineas.map((l, li) => (
            <div key={li}>
              {l.split(" ").map((w, wi) => {
                const idx = lineas.slice(0, li).join(" ").split(" ").filter(Boolean).length + wi;
                const at = 6 + (idx / palabras.length) * durVoz * 0.62;
                const p = muelle(frame, at, fps, 15, 260);
                return (
                  <span key={wi} style={{ display: "inline-block", marginRight: 26, opacity: Math.min(1, p * 2), translate: `0 ${(1 - p) * 40}px` }}>
                    {w}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
        <div
          style={{
            marginTop: 40,
            display: "inline-block",
            fontFamily: DISPLAY,
            fontWeight: 900,
            fontSize: 124,
            color: P.blanco,
            background: P.azul,
            padding: "6px 30px 14px",
            borderRadius: 24,
            letterSpacing: -2,
            scale: String(golpeG > 0 ? 1.5 - 0.5 * golpeG : 0),
            transformOrigin: "0% 50%",
          }}
        >
          Cuenta los pasos.
        </div>
      </div>

      {/* ---------------- ruta del cliente */}
      <svg width={300} height={8800} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={RUTA_X} y1={Y[0] - 380} x2={RUTA_X} y2={Y[6]} stroke={P.gris} strokeWidth={8} strokeDasharray="4 22" strokeLinecap="round" />
        <line x1={RUTA_X} y1={Y[0] - 380} x2={RUTA_X} y2={Math.max(Y[0] - 380, progresoRuta)} stroke={P.tinta} strokeWidth={10} strokeLinecap="round" opacity={ip(frame, [pasos[0] - 14, pasos[0]], [0, 1])} />
        <line x1={RUTA_X} y1={Y[4] + 40} x2={RUTA_X} y2={Y[4] + 40 + 520 * roto} stroke={P.rojo} strokeWidth={10} strokeDasharray="4 22" strokeLinecap="round" />
      </svg>
      {roto > 0 ? (
        <div style={{ position: "absolute", left: RUTA_X - 46, top: Y[4] + 560 - 46, width: 92, height: 92, borderRadius: 46, background: P.rojo, color: P.blanco, fontFamily: DISPLAY, fontSize: 60, display: "flex", alignItems: "center", justifyContent: "center", scale: String(muelle(frame, rotura + 0.25 * fps, fps, 10, 260)) }}>
          ×
        </div>
      ) : null}

      {/* ---------------- estaciones */}
      {Y.map((y, i) => {
        const alcanzado = i < 5 ? muelle(frame, pasos[i], fps, 14, 240) : 0;
        const perdido = i >= 5;
        return (
          <React.Fragment key={i}>
            <Nodo x={RUTA_X} y={y} lleno={alcanzado} />
            <Numero n={i + 1} x={200} y={y} color={perdido ? P.gris : P.tinta} o={perdido ? 0.6 : 0.25 + 0.75 * Math.min(1, alcanzado)} />
            <Movil style={{ left: MOVIL_X, top: y - MOVIL_H / 2, opacity: perdido ? 0.5 : 1, rotate: i === 4 ? `${apartar * 6}deg` : undefined }} apagado={i === 4 ? apartar : 0}>
              {i === 0 ? <PantallaInicio toque={toqueDe(frame, pasos[0] + 0.55 * fps, fps)} /> : null}
              {i === 1 ? <PantallaBuscar texto={frame >= teclear ? textoBuscar.slice(0, nTeclas) : ""} tecla={frame >= teclear && nTeclas < textoBuscar.length ? (nTeclas * 7) % 27 : -1} /> : null}
              {i === 2 ? <PantallaResultados marcado={muelle(frame, tap, fps, 16, 220)} /> : null}
              {i === 3 ? <PantallaFicha scroll={scroll} /> : null}
              {i === 4 ? (
                <>
                  <PantallaEscribir pulsando={0} />
                  {frame >= mensaje ? <Notificacion p={notif} /> : null}
                </>
              ) : null}
              {i === 5 ? <PantallaPuntuar /> : null}
              {i === 6 ? <PantallaPublicar /> : null}
            </Movil>
          </React.Fragment>
        );
      })}
      {dedo ? <Dedo x={dedo.x} y={dedo.y} toque={dedo.t} o={dedo.o ?? 1} /> : null}
      {/* cliente */}
      <div style={{ position: "absolute", left: xCliente - 30, top: yCliente - 30, width: 60, height: 60, borderRadius: 30, background: P.azul, border: `8px solid ${P.blanco}`, boxShadow: "0 6px 16px rgba(15,27,58,0.3)", opacity: oCliente, boxSizing: "border-box" }} />

      {/* «Luego lo hago.» */}
      <div style={{ position: "absolute", left: 220, top: Y[4] + 500, width: 900, fontFamily: DISPLAY, fontWeight: 900, letterSpacing: -2 }}>
        <div style={{ fontSize: 110, lineHeight: 1, color: P.tinta, whiteSpace: "nowrap", opacity: ip(frame, [luego.from + 4, luego.from + 20], [0, 1]), translate: `0 ${ip(frame, [luego.from + 4, luego.from + 24], [40, 0])}px` }}>«Luego lo hago.»</div>
        <div style={{ fontSize: 84, lineHeight: 1, color: P.rojo, marginTop: 30, whiteSpace: "nowrap", opacity: ip(frame, [rotura - 0.35 * fps, rotura - 0.15 * fps], [0, 1]) }}>Y nunca lo hace.</div>
      </div>

      {/* etiquetas de la vista general */}
      <div style={{ position: "absolute", left: 230, top: 8430, fontFamily: DISPLAY, fontWeight: 900, fontSize: 280, color: P.rojo, opacity: etiquetas, letterSpacing: -6, lineHeight: 1 }}>7 pasos.</div>

      {/* ---------------- columna derecha: la tarjeta */}
      <svg width={300} height={2400} style={{ position: "absolute", left: 1080, top: 0, opacity: 1 - centrar }}>
        <line x1={RUTA_X} y1={Y[0] - 380} x2={RUTA_X} y2={Y[0]} stroke={P.azul} strokeWidth={10} strokeLinecap="round" opacity={ip(frame, [zoom, zoom + 20], [0, 1])} />
      </svg>
      <div style={{ opacity: 1 - centrar }}>
        <Nodo x={RUTA2_X} y={Y[0]} lleno={unoPop} color={P.azul} />
        <Numero n={1} x={1280} y={Y[0]} color={P.azul} o={ip(frame, [zoom, zoom + 20], [0.15, 1])} />
      </div>
      <div style={{ position: "absolute", left: tx - TARJETA.lado / 2, top: ty - TARJETA.lado / 2, width: TARJETA.lado, height: TARJETA.lado, borderRadius: 40, overflow: "hidden", boxShadow: "0 30px 60px rgba(15,27,58,0.2)", rotate: `${-3 + 3 * centrar}deg`, scale: String(1 + 0.1 * centrar) }}>
        <Img src={staticFile("tarjeta.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
      {ondas > 0 && ondas < 1
        ? [0, 0.2, 0.4].map((d) => (
            <div
              key={d}
              style={{
                position: "absolute",
                left: TARJETA.x - 380,
                top: TARJETA.y - 380,
                width: 760,
                height: 760,
                borderRadius: 380,
                border: `10px solid ${P.azul}`,
                scale: String(interpolate(ondas, [d, 1], [0.5, 1.5], clamp)),
                opacity: interpolate(ondas, [d, d + 0.1, 1], [0, 0.9, 0], clamp),
              }}
            />
          ))
        : null}
      <div style={{ position: "absolute", left: 1250, top: 1900, fontFamily: DISPLAY, fontWeight: 900, fontSize: 250, color: P.azul, opacity: etiquetas * ip(frame, [uno + 10, uno + 30], [1, 0]), letterSpacing: -6, lineHeight: 1 }}>Un toque.</div>

      {/* móvil del cliente con la tarjeta */}
      {frame >= t0 - 12 ? (
        <Movil style={{ left: movilX + quitaMovil * 1400, top: movilY + quitaMovil * 1200, rotate: `${-6 + 6 * subeMovil}deg` }}>
          {abierta < 1 ? (
            <div style={{ position: "absolute", inset: 0, background: P.tinta, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 140, color: P.blanco, fontFamily: TEXTO, opacity: 1 - abierta }}>
              <div style={{ fontSize: 28 }}>martes, 8 de diciembre</div>
              <div style={{ fontSize: 130, fontWeight: 700, marginTop: 6 }}>21:47</div>
            </div>
          ) : null}
          <div style={{ opacity: abierta }}>
            <PantallaValorar llenas={llenas} publicar={pulsar} hecho={hecho} />
          </div>
          {frame >= nfc && frame < nfc + 1.1 * fps ? (
            <div style={{ position: "absolute", left: 20, right: 20, top: 60, padding: "20px 24px", borderRadius: 30, background: "rgba(255,255,255,0.97)", boxShadow: "0 14px 30px rgba(15,27,58,0.2)", display: "flex", gap: 16, alignItems: "center", fontSize: 26, color: P.tinta, translate: `0 ${(1 - muelle(frame, nfc, fps, 16, 220)) * -200}px`, zIndex: 9 }}>
              <span style={{ fontFamily: EMOJI, fontSize: 40 }}>📶</span>
              <span>
                <b>Etiqueta NFC</b> · Abrir ficha del local
              </span>
            </div>
          ) : null}
        </Movil>
      ) : null}
      {frame >= estrellas[0] - 0.2 * fps && frame < publicar + 0.4 * fps ? (
        (() => {
          const idx = estrellas.filter((e) => frame >= e - 0.06 * fps).length;
          const base = { x: movilX + 16 + 36 + 96 / 2, y: movilY + 16 + 80 + 50 + 130 + 20 + 50 + 4 + 30 + 40 + 42 };
          const objetivo = frame < publicar - 0.15 * fps ? { x: base.x + Math.min(4, Math.max(0, idx - 1)) * 92 + 50, y: base.y } : { x: movilX + MOVIL_W / 2, y: movilY + 16 + 80 + 50 + 130 + 20 + 50 + 4 + 30 + 40 + 84 + 40 + 150 + 36 + 46 };
          const ult = [...estrellas, publicar].filter((e) => frame >= e).pop();
          return <Dedo x={objetivo.x} y={objetivo.y} toque={ult === undefined ? 0 : toqueDe(frame, ult, fps)} />;
        })()
      ) : null}

      {/* ---------------- llamada a la acción */}
      <div style={{ position: "absolute", left: 1080, width: 1080, top: 1920, display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, scale: String(ctaIn(0.35)), opacity: Math.min(1, ctaIn(0.35) * 2) }}>
          <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 92, color: P.blanco, background: P.azul, padding: "0 24px 8px", borderRadius: 22, lineHeight: 1.05 }}>NFC</span>
          <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 92, color: P.tinta, letterSpacing: -2 }}>Melilla</span>
        </div>
        <div style={{ fontFamily: TEXTO, fontWeight: 500, fontSize: 40, color: P.tinta, opacity: ctaIn(0.6) }}>Tarjetas NFC de reseñas para tu negocio</div>
        <div style={{ background: P.tinta, color: P.blanco, fontFamily: SEMI, fontWeight: 800, fontSize: 78, padding: "20px 46px", borderRadius: 999, scale: String(ctaIn(1.0)), whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{TELEFONO}</div>
        <div style={{ fontFamily: TEXTO, fontWeight: 700, fontSize: 40, whiteSpace: "nowrap", color: P.azul, opacity: ctaIn(3.4), translate: `0 ${(1 - ctaIn(3.4)) * 30}px` }}>
          Etiqueta a un negocio de Melilla que la necesite <span style={{ fontFamily: EMOJI }}>👇</span>
        </div>
      </div>
    </div>
  );

  const subs = T.subs.filter((s) => !["gancho", "luego", "cta"].includes(s.id));
  return (
    <AbsoluteFill style={{ background: P.fondo, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${W / 2 - cam.x * cam.z}px, ${H / 2 - cam.y * cam.z}px) scale(${cam.z})` }}>{mundo}</div>
      <Progreso />
      {subs.map((s) => (
        <Subtitulo key={s.id} texto={s.texto} desde={s.from} dur={s.dur} />
      ))}
      <Audio src={staticFile("mezcla_pasos.wav")} />
    </AbsoluteFill>
  );
};
