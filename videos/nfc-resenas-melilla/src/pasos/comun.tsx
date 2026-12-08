import { Easing, continueRender, delayRender, interpolate, staticFile } from "remotion";
import timings from "../timings_pasos.json";

// Una sola familia (Archivo, licencia OFL) en tres cortes, incluidos en public/fuentes.
export const DISPLAY = "Archivo Display NFC"; // 900 expandida: números y titulares
export const SEMI = "Archivo Semi NFC"; // 800 semiexpandida
export const TEXTO = "Archivo Texto NFC"; // 500 / 700 normal: interfaz y subtítulos
export const EMOJI = "'Noto Color Emoji'";

if (typeof document !== "undefined") {
  const h = delayRender("fuentes Archivo");
  const caras = [
    new FontFace(DISPLAY, `url(${staticFile("fuentes/archivo-900-expanded.ttf")})`, { weight: "900" }),
    new FontFace(SEMI, `url(${staticFile("fuentes/archivo-800-semi-expanded.ttf")})`, { weight: "800" }),
    new FontFace(TEXTO, `url(${staticFile("fuentes/archivo-500-normal.ttf")})`, { weight: "500" }),
    new FontFace(TEXTO, `url(${staticFile("fuentes/archivo-700-normal.ttf")})`, { weight: "700" }),
  ];
  Promise.all(caras.map((c) => c.load().then((f) => document.fonts.add(f))))
    .then(() => continueRender(h))
    .catch((e) => {
      console.error(e);
      continueRender(h);
    });
}

/** Paleta: luz del día, tinta azul marino y el azul real de la tarjeta. Colores planos, sin brillos. */
export const P = {
  fondo: "#F1F4F8",
  punto: "#D6DCE7",
  tinta: "#0F1B3A",
  azul: "#1E4FD0",
  azulClaro: "#DCE6FB",
  oro: "#F2A91F",
  rojo: "#E0453F",
  gris: "#9BA5B8",
  grisClaro: "#E3E7EE",
  blanco: "#FFFFFF",
};
export const TELEFONO = "+34 603 11 45 26";
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const suave = Easing.inOut(Easing.cubic);
export const salida = Easing.bezier(0.16, 1, 0.3, 1);

export const T = timings;
export const escena = (id: string) => timings.escenas.find((e) => e.id === id)!;
/** Fotogramas absolutos de los eventos de un tipo (opcionalmente de una escena). */
export const ev = (tipo: string, id?: string) => timings.eventos.filter((e) => e.tipo === tipo && (!id || e.escena === id)).map((e) => e.f);

export const muelle = (frame: number, inicio: number, fps: number, damping = 14, stiffness = 180) => {
  const t = (frame - inicio) / fps;
  if (t <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  if (z < 1) {
    const wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
  }
  return 1 - Math.exp(-w * t) * (1 + w * t);
};

export const ip = (f: number, a: number[], b: number[], e: (t: number) => number = salida) => interpolate(f, a, b, { ...clamp, easing: e });
