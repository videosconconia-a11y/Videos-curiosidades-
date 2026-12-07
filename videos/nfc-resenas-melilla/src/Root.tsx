import { Composition } from "remotion";
import { Anuncio } from "./Anuncio";
import { AnuncioV2 } from "./AnuncioV2";
import timings from "./timings.json";
import timingsV2 from "./timings_v2.json";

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
    </>
  );
};
