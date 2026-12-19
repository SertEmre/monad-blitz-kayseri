import React, { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { C } from "../theme";

// Ortam yansıması: ağ erişimi olmadan RoomEnvironment -> PMREM. Deterministik.
const Env: React.FC = () => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = tex;
    return () => { tex.dispose(); pm.dispose(); };
  }, [gl, scene]);
  return null;
};

const Cam: React.FC<{ z: number }> = ({ z }) => {
  const { camera } = useThree();
  camera.position.set(0, 0, z);
  camera.lookAt(0, 0, 0);
  return null;
};

// İki halka = kefalet bağı. lockAt karesinde kenetlenir; sonrası yavaş dönüş + küçük "klik" titreşimi.
// mode "outro": baştan kenetli, kamera uzakta.
export const Rings: React.FC<{ lockAt?: number; mode?: "intro" | "outro"; yShift?: number; size?: number }> = ({ lockAt = 150, mode = "intro", yShift = 0, size = 1 }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const geo = useMemo(() => new THREE.TorusGeometry(1, 0.17, 96, 256), []);

  const p = mode === "outro" ? 1 : spring({ frame: frame - 12, fps, config: { damping: 200, mass: 1.4 }, durationInFrames: lockAt - 12 });
  const click = mode === "outro" ? 0 : Math.max(0, frame - lockAt);
  const pulse = click > 0 ? Math.exp(-click / 9) * Math.sin(click / 2.2) * 0.035 : 0;

  const ax = interpolate(p, [0, 1], [-3.6, -0.6]);
  const bx = interpolate(p, [0, 1], [3.6, 0.6]);
  const spinA = (1 - p) * 2.4;
  const spinB = (1 - p) * -2.1;

  // Simetri: A halkası XY, B halkası XZ düzleminde; grup X ekseninde -45° dönünce iki halka kameraya
  // AYNI açıyla bakar (eşit elips), Y dönüşü 0 etrafında küçük salınım: denge bozulmaz.
  const settle = mode === "outro" ? 1 : p;
  const groupRotX = -0.6 + (1 - settle) * 0.5; // -45° + kamera bakış açısı telafisi (göz ile eşitlendi)
  const groupRotY = (1 - settle) * -0.6 + Math.sin(frame / 70) * 0.06;
  const z = mode === "outro"
    ? interpolate(frame, [0, 70, durationInFrames], [16, 9.2, 8.6], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) })
    : interpolate(frame, [0, durationInFrames - 50, durationInFrames], [9.4, 7.0, 3.2], { easing: Easing.inOut(Easing.cubic) });

  return (
    <>
      <Env />
      <Cam z={z} />
      <ambientLight intensity={0.15} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} />
      <directionalLight position={[-6, -2, -4]} intensity={1.2} color={C.accent} />
      <group rotation={[groupRotX, groupRotY, 0]} position={[0, yShift, 0]} scale={size * (1 + pulse)}>
        <mesh geometry={geo} position={[ax, (1 - p) * 0.9, 0]} rotation={[spinA * 0.6, spinA, 0]}>
          <meshPhysicalMaterial color="#d6dbe0" metalness={1} roughness={0.22} clearcoat={0.6} clearcoatRoughness={0.2} envMapIntensity={1.2} />
        </mesh>
        <mesh geometry={geo} position={[bx, -(1 - p) * 0.9, 0]} rotation={[Math.PI / 2 + spinB * 0.5, spinB, 0]}>
          <meshPhysicalMaterial color={C.accent} metalness={1} roughness={0.26} clearcoat={0.6} clearcoatRoughness={0.2} envMapIntensity={1.1} />
        </mesh>
      </group>
    </>
  );
};
