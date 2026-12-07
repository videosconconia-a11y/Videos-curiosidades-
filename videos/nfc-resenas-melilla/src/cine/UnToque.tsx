import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import timings from "../timings_cine.json";
import { PlanoCta, PlanoEscapan, PlanoHastaHoy, PlanoLema, PlanoMelilla, PlanoPresenta, PlanoPuerta, PlanoSin, PlanoToque } from "./Planos";
import { Bandas, Fundido, Grano, SubCine, Vineta } from "./Post";

const PLANOS: Record<string, { C: React.FC; entrada?: number; salida?: number }> = {
  escapan: { C: PlanoEscapan, entrada: 10 },
  puerta: { C: PlanoPuerta, entrada: 6 },
  hastahoy: { C: PlanoHastaHoy },
  presenta: { C: PlanoPresenta },
  toque: { C: PlanoToque },
  sin: { C: PlanoSin },
  melilla: { C: PlanoMelilla, entrada: 4 },
  lema: { C: PlanoLema },
  cta: { C: PlanoCta, entrada: 5 },
};

/** «UN TOQUE.» — película de producto (9:16). */
export const UnToque: React.FC = () => {
  const reveal = timings.cues.reveal;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {timings.escenas.map((e) => {
        const p = PLANOS[e.id];
        return (
          <Sequence key={e.id} name={e.id} from={e.from} durationInFrames={e.dur} premountFor={15}>
            <p.C />
            <Fundido entrada={p.entrada} salida={p.salida} />
          </Sequence>
        );
      })}
      <Vineta />
      {/* velo inferior para que los subtítulos se lean siempre */}
      <AbsoluteFill style={{ top: 1290, height: 420, bottom: "auto", background: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.55) 40%, rgba(0,0,0,0.55) 70%, rgba(0,0,0,0) 100%)" }} />
      <Grano />
      <Bandas abre={reveal} />
      {timings.subs.map((s, i) =>
        i === timings.subs.length - 1 ? null : (
        <Sequence key={i} name={`sub ${i + 1}`} from={s.from} durationInFrames={s.dur} layout="none">
          <SubCine texto={s.texto} dur={s.dur} />
        </Sequence>
        ),
      )}
      <Audio src={staticFile("mezcla_cine.wav")} />
    </AbsoluteFill>
  );
};
