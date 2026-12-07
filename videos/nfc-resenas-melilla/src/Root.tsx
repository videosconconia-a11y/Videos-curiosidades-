import { Composition } from "remotion";
import { Anuncio } from "./Anuncio";
import timings from "./timings.json";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="AnuncioNFC"
      component={Anuncio}
      durationInFrames={timings.total}
      fps={timings.fps}
      width={1080}
      height={1920}
    />
  );
};
