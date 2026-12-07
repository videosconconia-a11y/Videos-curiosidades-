import { Environment, Lightformer, PerspectiveCamera } from "@react-three/drei";
import { ThreeCanvas } from "@remotion/three";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useVideoConfig } from "remotion";
import * as THREE from "three";

export type V3 = [number, number, number];
export type Cam = { pos: V3; mira: V3; fov: number };

export const rnd = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const costa = (z: number) => 3.6 + 0.5 * Math.sin(z * 0.45) + 1.6 * Math.exp(-((z + 2.6) ** 2) / 1.2);

export const POS_TU: V3 = [-1.35, 0, -0.6];
export const POS_OTRO: V3 = [1.25, 0, -3.1];

/** Proyecta un punto 3D a píxeles de pantalla con la misma cámara que usa la escena. */
export const proyectar = (cam: Cam, p: V3, w = 1080, h = 1920) => {
  const c = new THREE.PerspectiveCamera(cam.fov, w / h, 0.05, 200);
  c.position.set(...cam.pos);
  c.lookAt(...cam.mira);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(c);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, visible: v.z < 1 };
};

const Camara: React.FC<{ cam: Cam }> = ({ cam }) => {
  const ref = useRef<THREE.PerspectiveCamera>(null);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.position.set(...cam.pos);
    c.lookAt(...cam.mira);
    c.fov = cam.fov;
    c.updateProjectionMatrix();
  });
  return <PerspectiveCamera ref={ref} makeDefault position={cam.pos} fov={cam.fov} near={0.05} far={200} />;
};

const useVentanas = () =>
  useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 64;
    cv.height = 128;
    const g = cv.getContext("2d")!;
    g.fillStyle = "#0d1426";
    g.fillRect(0, 0, 64, 128);
    const r = rnd(5);
    for (let y = 4; y < 128; y += 12)
      for (let x = 4; x < 64; x += 12) {
        const on = r();
        g.fillStyle = on > 0.72 ? "#ffcf86" : on > 0.62 ? "#9fd0ff" : "#141d33";
        g.fillRect(x, y, 6, 7);
      }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    return t;
  }, []);

const Edificios: React.FC = () => {
  const tex = useVentanas();
  const ref = useRef<THREE.InstancedMesh>(null);
  const datos = useMemo(() => {
    const r = rnd(42);
    const out: { x: number; z: number; w: number; d: number; h: number }[] = [];
    for (let gx = -11; gx < 7; gx++)
      for (let gz = -14; gz < 7; gz++) {
        const x = gx * 0.95 + 0.2;
        const z = gz * 0.95;
        if (x + 0.45 > costa(z)) continue;
        for (const [ox, oz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
          if (r() < 0.25) continue;
          const cerca = Math.exp(-((x + 1) ** 2 + (z + 2) ** 2) / 30);
          out.push({ x: x + ox, z: z + oz, w: 0.28 + r() * 0.08, d: 0.28 + r() * 0.08, h: 0.12 + r() * (0.25 + 0.9 * cerca) });
        }
      }
    return out;
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    datos.forEach((b, i) => {
      m.compose(new THREE.Vector3(b.x, b.h / 2, b.z), new THREE.Quaternion(), new THREE.Vector3(b.w, b.h, b.d));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [datos]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, datos.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.9} roughness={0.7} metalness={0.1} />
    </instancedMesh>
  );
};

const Calles: React.FC = () => {
  const lineas = useMemo(() => {
    const out: { p: V3; s: V3 }[] = [];
    for (let gx = -11; gx < 7; gx++) {
      const x = gx * 0.95 + 0.2 + 0.475;
      out.push({ p: [x, 0.005, -4], s: [0.035, 0.01, 22] });
    }
    for (let gz = -14; gz < 7; gz++) {
      const z = gz * 0.95 + 0.475;
      const fin = costa(z);
      out.push({ p: [(fin - 11) / 2, 0.005, z], s: [fin + 11, 0.01, 0.035] });
    }
    return out;
  }, []);
  return (
    <>
      {lineas.map((l, i) => (
        <mesh key={i} position={l.p} scale={l.s}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color="#ff9f43" toneMapped={false} transparent opacity={0.55} />
        </mesh>
      ))}
    </>
  );
};

const Tierra: React.FC = () => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-14, -16);
    for (let z = -16; z <= 8; z += 0.25) s.lineTo(costa(z), z);
    s.lineTo(-14, 8);
    s.closePath();
    const g = new THREE.ShapeGeometry(s, 64);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  return (
    <mesh geometry={geo} position={[0, 0, 0]}>
      <meshStandardMaterial color="#0b1222" roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** Columna de luz: su altura es el número de reseñas. */
export const Columna: React.FC<{ pos: V3; altura: number; color: string; brillo?: number }> = ({ pos, altura, color, brillo = 1 }) => (
  <group position={pos}>
    <mesh position={[0, altura / 2, 0]}>
      <cylinderGeometry args={[0.16, 0.16, Math.max(altura, 0.001), 40]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4 * brillo} toneMapped={false} />
    </mesh>
    <mesh position={[0, altura / 2, 0]}>
      <cylinderGeometry args={[0.34, 0.34, Math.max(altura, 0.001), 40, 1, true]} />
      <meshBasicMaterial color={color} transparent opacity={0.16 * brillo} side={THREE.DoubleSide} toneMapped={false} depthWrite={false} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
      <circleGeometry args={[0.6, 48]} />
      <meshBasicMaterial color={color} transparent opacity={0.35 * brillo} toneMapped={false} depthWrite={false} />
    </mesh>
    <mesh position={[0, altura + 0.06, 0]}>
      <sphereGeometry args={[0.2, 32, 32]} />
      <meshBasicMaterial color="#ffffff" toneMapped={false} />
    </mesh>
  </group>
);

export const Ciudad3D: React.FC<{ cam: Cam; alturaTu: number; alturaOtro: number; brilloTu?: number; children?: React.ReactNode }> = ({
  cam,
  alturaTu,
  alturaOtro,
  brilloTu = 1,
  children,
}) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} gl={{ antialias: true, alpha: false }} style={{ position: "absolute", inset: 0 }}>
      <color attach="background" args={["#040815"]} />
      <fog attach="fog" args={["#040815", 9, 26]} />
      <Camara cam={cam} />
      <ambientLight intensity={0.25} color="#8fa8ff" />
      <directionalLight position={[6, 8, 4]} intensity={0.8} color="#bcd0ff" />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2} color="#4f7bff" position={[0, 6, -10]} scale={[20, 4, 1]} />
        <Lightformer form="circle" intensity={4} color="#fff2d0" position={[8, 5, -12]} scale={2} />
      </Environment>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10, -0.02, -4]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#071a36" metalness={0.7} roughness={0.22} />
      </mesh>
      <Tierra />
      <Calles />
      <Edificios />
      <Columna pos={POS_OTRO} altura={alturaOtro} color="#ffc531" />
      <Columna pos={POS_TU} altura={alturaTu} color="#2ee6c6" brillo={brilloTu} />
      {children}
    </ThreeCanvas>
  );
};
