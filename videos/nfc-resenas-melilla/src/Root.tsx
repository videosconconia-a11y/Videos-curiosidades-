import { Composition, Still } from "remotion";
import { Anuncio } from "./Anuncio";
import { AnuncioV2 } from "./AnuncioV2";
import timings from "./timings.json";
import timingsV2 from "./timings_v2.json";
import { UnToque } from "./cine/UnToque";
import timingsCine from "./timings_cine.json";
import { Pantalla } from "./cine/Pantallas";
import { Eligen } from "./mapa/Eligen";
import timingsMapa from "./timings_mapa.json";
import { Pasos } from "./pasos/Pasos";
import timingsPasos from "./timings_pasos.json";
import { Jardin } from "./jardin/Jardin";
import { Bar } from "./bar/Bar";
import { Quiz } from "./quiz/Quiz";
import { Rapido } from "./rapido/Rapido";
import { Teatro } from "./teatro/Teatro";
import { Dafne } from "./dafne/Dafne";
import timingsDafne from "./timings_dafne.json";
import timingsTeatro from "./timings_teatro.json";
import timingsRapido from "./timings_rapido.json";
import timingsQuiz from "./timings_quiz.json";
import timingsBar from "./timings_bar.json";
import { Melilla } from "./melilla/Melilla";
import timingsMelilla from "./timings_melilla.json";
import { Ranking } from "./ranking/Ranking";
import timingsRanking from "./timings_ranking.json";
import timingsJardin from "./timings_jardin.json";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="AnuncioNFC"
        component={Anuncio}
        durationInFrames={timings.total}
        fps={timings.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="AnuncioNFCv2"
        component={AnuncioV2}
        durationInFrames={timingsV2.total}
        fps={timingsV2.fps}
        width={1080}
        height={1920}
      />
      <Still id="PantallaBloqueo" component={Pantalla} width={690} height={1490} defaultProps={{ variante: "bloqueo" as const }} />
      <Still id="PantallaResena" component={Pantalla} width={690} height={1490} defaultProps={{ variante: "resena" as const }} />
      <Composition id="UnToque" component={UnToque} durationInFrames={timingsCine.total} fps={timingsCine.fps} width={1080} height={1920} />
      <Composition id="AQuienEligen" component={Eligen} durationInFrames={timingsMapa.total} fps={timingsMapa.fps} width={1080} height={1920} />
      <Composition id="CuentaLosPasos" component={Pasos} durationInFrames={timingsPasos.total} fps={timingsPasos.fps} width={1080} height={1920} />
      <Composition id="JardinResenas" component={Jardin} durationInFrames={timingsJardin.total} fps={timingsJardin.fps} width={1080} height={1920} />
      <Composition id="TresFormas" component={Ranking} durationInFrames={timingsRanking.total} fps={timingsRanking.fps} width={1080} height={1920} />
      <Composition id="TresCosasMelilla" component={Melilla} durationInFrames={timingsMelilla.total} fps={timingsMelilla.fps} width={1080} height={1920} />
      <Composition id="UnDiaEnUnBar" component={Bar} durationInFrames={timingsBar.total} fps={timingsBar.fps} width={1080} height={1920} />
      <Composition id="VerdaderoOFalso" component={Quiz} durationInFrames={timingsQuiz.total} fps={timingsQuiz.fps} width={1080} height={1920} />
      <Composition id="SieteSenales" component={Rapido} durationInFrames={timingsRapido.total} fps={timingsRapido.fps} width={1080} height={1920} />
      <Composition id="LaObra" component={Teatro} durationInFrames={timingsTeatro.total} fps={timingsTeatro.fps} width={1080} height={1920} />
      <Composition id="ApoloYDafne" component={Dafne} durationInFrames={timingsDafne.total} fps={timingsDafne.fps} width={1920} height={1080} />
    </>
  );
};
