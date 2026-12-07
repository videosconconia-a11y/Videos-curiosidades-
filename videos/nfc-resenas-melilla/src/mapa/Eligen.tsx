import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import timings from "../timings_mapa.json";
import { Grano, SubTikTok, Vineta, Whip } from "./comun";
import { EBusca, ECrece, ECta, EElige, EGana, EIgual, EOlvido, ESolucion, EToque } from "./Escenas";

const ESCENAS: Record<string, React.FC> = {
  busca: EBusca,
  elige: EElige,
  gana: EGana,
  igual: EIgual,
  olvido: EOlvido,
  solucion: ESolucion,
  toque: EToque,
  crece: ECrece,
  cta: ECta,
};

/** «¿A QUIÉN ELIGEN?»: anuncio TikTok de tarjetas NFC de reseñas en Melilla (60 fps). */
export const Eligen: React.FC = () => (
  <AbsoluteFill style={{ background: "#050a1a" }}>
    {timings.escenas.map((e, i) => {
      const Escena = ESCENAS[e.id];
      const ultima = i === timings.escenas.length - 1;
      return (
        <Sequence key={e.id} from={e.from} durationInFrames={e.dur} name={e.id}>
          <Whip id={e.id} entrada={i > 0} salida={!ultima}>
            <Escena />
          </Whip>
        </Sequence>
      );
    })}
    {timings.subs
      .filter((s) => s.id !== "cta")
      .map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={`sub-${s.id}`}>
          <SubTikTok texto={s.texto} dur={s.dur} />
        </Sequence>
      ))}
    <Grano />
    <Vineta />
    <Audio src={staticFile("mezcla_mapa.wav")} />
  </AbsoluteFill>
);
