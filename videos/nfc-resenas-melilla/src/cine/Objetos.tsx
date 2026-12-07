import type { ThreeElements } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox, useTexture } from "@react-three/drei";
import React, { useMemo } from "react";
import * as THREE from "three";
import { staticFile } from "remotion";

export const ORO3D = "#ffbf2e";

/** Iluminación de estudio: key suave, contras de color (azul y oro) y reflejos con Lightformers (sin descargar HDRI). */
export const Estudio: React.FC<{ calido?: number }> = ({ calido = 1 }) => (
  <>
    <ambientLight intensity={0.15} />
    <spotLight position={[3, 5, 6]} angle={0.5} penumbra={1} intensity={60} color="#ffffff" />
    <pointLight position={[-4, 1.5, -2]} intensity={40} color="#3b6bff" />
    <pointLight position={[4, -1, -2]} intensity={30 * calido} color={ORO3D} />
    <Environment resolution={256} frames={1}>
      <Lightformer form="rect" intensity={3} position={[0, 4, 3]} scale={[8, 2, 1]} rotation={[Math.PI / 2.4, 0, 0]} />
      <Lightformer form="rect" intensity={2} color="#4f7bff" position={[-5, 0, 0]} scale={[1, 6, 1]} rotation={[0, Math.PI / 2, 0]} />
      <Lightformer form="rect" intensity={2.4 * calido} color={ORO3D} position={[5, 0, 0]} scale={[1, 6, 1]} rotation={[0, -Math.PI / 2, 0]} />
      <Lightformer form="circle" intensity={1.5} position={[0, 0, -6]} scale={3} />
    </Environment>
  </>
);

/** Tarjeta de metacrilato 10×10 cm (1 unidad = 10 cm) con la impresión real. */
export const Tarjeta3D: React.FC<ThreeElements["group"]> = (props) => {
  const tex = useTexture(staticFile("tarjeta.png"));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return (
    <group {...props}>
      {/* bloque de metacrilato */}
      <RoundedBox args={[2, 2, 0.12]} radius={0.06} smoothness={6}>
        <meshPhysicalMaterial color="#eef3ff" roughness={0.05} metalness={0} clearcoat={1} clearcoatRoughness={0.03} transmission={0.6} thickness={0.12} ior={1.49} />
      </RoundedBox>
      {/* impresión frontal */}
      <mesh position={[0, 0, 0.0605]}>
        <planeGeometry args={[1.94, 1.94]} />
        <meshPhysicalMaterial map={tex} roughness={0.18} clearcoat={1} clearcoatRoughness={0.05} />
      </mesh>
      {/* trasera */}
      <mesh position={[0, 0, -0.0605]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.94, 1.94]} />
        <meshStandardMaterial color="#1d3fb8" roughness={0.4} />
      </mesh>
    </group>
  );
};

/** Móvil genérico (sin marca) con pantalla texturizada. */
export const Movil3D: React.FC<ThreeElements["group"] & { pantalla: string; brillo?: number }> = ({
  pantalla,
  brillo = 1,
  ...props
}) => {
  const tex = useTexture(staticFile(pantalla));
  tex.colorSpace = THREE.SRGBColorSpace;
  return (
    <group {...props}>
      <RoundedBox args={[1.5, 3.1, 0.16]} radius={0.2} smoothness={8}>
        <meshPhysicalMaterial color="#14161c" metalness={0.8} roughness={0.25} clearcoat={1} />
      </RoundedBox>
      <mesh position={[0, 0, 0.081]}>
        <planeGeometry args={[1.38, 2.98]} />
        <meshBasicMaterial map={tex} toneMapped={false} color={new THREE.Color(brillo, brillo, brillo)} />
      </mesh>
      {/* isla de cámara */}
      <mesh position={[0, 1.36, 0.083]}>
        <planeGeometry args={[0.32, 0.09]} />
        <meshBasicMaterial color="#000" />
      </mesh>
    </group>
  );
};

/** Estrella dorada extruida con bisel. */
export const useEstrellaGeo = () =>
  useMemo(() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.5 : 0.21;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 4 });
    g.center();
    return g;
  }, []);

export const Estrella3D: React.FC<ThreeElements["mesh"] & { geo: THREE.BufferGeometry; glow?: number }> = ({
  geo,
  glow = 0.35,
  ...props
}) => (
  <mesh geometry={geo} {...props}>
    <meshStandardMaterial color={ORO3D} metalness={1} roughness={0.22} emissive={ORO3D} emissiveIntensity={glow} />
  </mesh>
);
