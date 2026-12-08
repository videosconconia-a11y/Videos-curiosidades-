import { Serie, type Guion, type Tiempos } from "./serie/Serie";
import g_antes_despues from "../audio/serie/antes_despues.json";
import t_antes_despues from "./serie/timings_antes_despues.json";
import g_mitos from "../audio/serie/mitos.json";
import t_mitos from "./serie/timings_mitos.json";
import g_receta from "../audio/serie/receta.json";
import t_receta from "./serie/timings_receta.json";
import g_arcade from "../audio/serie/arcade.json";
import t_arcade from "./serie/timings_arcade.json";
import g_faq from "../audio/serie/faq.json";
import t_faq from "./serie/timings_faq.json";
import g_donde from "../audio/serie/donde.json";
import t_donde from "./serie/timings_donde.json";
import g_pov from "../audio/serie/pov.json";
import t_pov from "./serie/timings_pov.json";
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
      <Composition id="AntesDespues" component={Serie} defaultProps={{ g: g_antes_despues as unknown as Guion, T: t_antes_despues as Tiempos, audio: "mezcla_antes_despues.wav" }} durationInFrames={t_antes_despues.total} fps={t_antes_despues.fps} width={1080} height={1920} />
      <Composition id="TresMitos" component={Serie} defaultProps={{ g: g_mitos as unknown as Guion, T: t_mitos as Tiempos, audio: "mezcla_mitos.wav" }} durationInFrames={t_mitos.total} fps={t_mitos.fps} width={1080} height={1920} />
      <Composition id="LaReceta" component={Serie} defaultProps={{ g: g_receta as unknown as Guion, T: t_receta as Tiempos, audio: "mezcla_receta.wav" }} durationInFrames={t_receta.total} fps={t_receta.fps} width={1080} height={1920} />
      <Composition id="NivelDesbloqueado" component={Serie} defaultProps={{ g: g_arcade as unknown as Guion, T: t_arcade as Tiempos, audio: "mezcla_arcade.wav" }} durationInFrames={t_arcade.total} fps={t_arcade.fps} width={1080} height={1920} />
      <Composition id="PreguntasFrecuentes" component={Serie} defaultProps={{ g: g_faq as unknown as Guion, T: t_faq as Tiempos, audio: "mezcla_faq.wav" }} durationInFrames={t_faq.total} fps={t_faq.fps} width={1080} height={1920} />
      <Composition id="DondeLaPongo" component={Serie} defaultProps={{ g: g_donde as unknown as Guion, T: t_donde as Tiempos, audio: "mezcla_donde.wav" }} durationInFrames={t_donde.total} fps={t_donde.fps} width={1080} height={1920} />
      <Composition id="PovCliente" component={Serie} defaultProps={{ g: g_pov as unknown as Guion, T: t_pov as Tiempos, audio: "mezcla_pov.wav" }} durationInFrames={t_pov.total} fps={t_pov.fps} width={1080} height={1920} />
    </>
  );
};
