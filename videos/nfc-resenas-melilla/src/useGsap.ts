import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { SplitText } from "gsap/SplitText";
import { useLayoutEffect, useRef } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";

gsap.registerPlugin(SplitText, DrawSVGPlugin, ScrambleTextPlugin);

export { gsap, SplitText };

/**
 * Puente GSAP ⇄ Remotion.
 * Construye una línea de tiempo GSAP en pausa (dentro de gsap.context, con el
 * contenedor como scope) y, en cada fotograma, la coloca exactamente en
 * frame / fps. Así el render es determinista: cada fotograma se puede pintar
 * en cualquier orden y en varias pestañas a la vez.
 */
export const useGsap = <T extends HTMLElement = HTMLDivElement>(
  build: (tl: gsap.core.Timeline, root: T) => void,
) => {
  const ref = useRef<T>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out", duration: 0.5 } });
      build(tl, ref.current!);
      tlRef.current = tl;
    }, ref);
    return () => {
      tlRef.current = null;
      ctx.revert();
    };
    // la línea de tiempo se construye una vez por montaje de la escena
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    tlRef.current?.seek(frame / fps, true);
  }, [frame, fps]);

  return ref;
};
