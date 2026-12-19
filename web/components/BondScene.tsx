"use client";
// Kefalet bağı: birbirine geçmiş iki metal halka. Yalnız HeroArt tarafından next/dynamic (ssr:false) ile yüklenir;
// three + fiber ana sayfanın ilk JS'ine girmez.
// Hareket: boşta yavaş dönüş, fareyle hafif paralaks, kaydırınca halkalar gerilir (ayrışır),
// onaylanan her tx'te kısa "kilitlenme": halkalar birbirine oturur, ikinci halka bir an vurgu rengini alır.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const R = 1; // halka yarıçapı
const TUBE = 0.24; // boru kalınlığı; geçerli bağ aralığı d ∈ (TUBE, 2R - TUBE)
const D_REST = 1.02;
const D_TAUT = 1.56;
const ACCENT = new THREE.Color("#8ec5ff");
const GRAPHITE = new THREE.Color("#4a525c");
const LOCK_S = 1.1;

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function Env() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const tex = pmrem.fromScene(room, 0.04).texture;
    scene.environment = tex;
    return () => { scene.environment = null; tex.dispose(); pmrem.dispose(); room.dispose?.(); };
  }, [get]);
  return null;
}

function Rings({ lockKey, lite, compact }: { lockKey: string; lite: boolean; compact: boolean }) {
  const group = useRef<THREE.Group>(null);
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Group>(null);
  const bMesh = useRef<THREE.Mesh<THREE.TorusGeometry, THREE.MeshPhysicalMaterial>>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const st = useRef({ d: D_TAUT, spin: 0, lockT: -1, px: 0, py: 0, enter: 0 });
  const firstKey = useRef(lockKey);

  const [geo, steel, graphite] = useMemo(() => {
    const g = new THREE.TorusGeometry(R, TUBE, lite ? 32 : 64, lite ? 120 : 220);
    const s = new THREE.MeshPhysicalMaterial({ color: "#c3c8ce", metalness: 1, roughness: 0.27, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 0.85 });
    const k = new THREE.MeshPhysicalMaterial({ color: GRAPHITE.clone(), metalness: 1, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 0.9 });
    return [g, s, k];
  }, [lite]);
  useEffect(() => () => { geo.dispose(); steel.dispose(); graphite.dispose(); }, [geo, steel, graphite]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Yeni onaylanan tx: kilitlenme anı (ilk değer sayfa açılışındaki eski kayıttır, tetiklemez).
  useEffect(() => {
    if (lockKey && lockKey !== firstKey.current) { st.current.lockT = 0; firstKey.current = lockKey; }
  }, [lockKey]);

  useFrame((_, dt0) => {
    const dt = Math.min(dt0, 1 / 30);
    const s = st.current;
    // kısa sayfada da tam etki: aralık en çok 520 px, sayfa daha kısaysa kaydırılabilen kadar
    const range = Math.max(120, Math.min(520, document.documentElement.scrollHeight - window.innerHeight));
    const scroll = Math.min(1, Math.max(0, window.scrollY / range));

    // açılış: halkalar gergin gelir ve birbirine oturur (tek orkestre an)
    s.enter = Math.min(1, s.enter + dt / 1.6);
    const enterEase = 1 - Math.pow(1 - s.enter, 3);

    let target = D_TAUT + (D_REST - D_TAUT) * enterEase;
    target += (D_TAUT - D_REST) * smooth(0, 1, scroll);

    let lockKick = 0, tint = 0;
    if (s.lockT >= 0) {
      s.lockT += dt / LOCK_S;
      const t = s.lockT;
      // içeri çek → hafif sekme → dinlen
      lockKick = -0.34 * Math.sin(Math.min(1, t * 2.2) * Math.PI) * (1 - t);
      tint = t < 0.12 ? t / 0.12 : Math.max(0, 1 - (t - 0.12) / 0.88);
      if (t >= 1) s.lockT = -1;
    }
    target = Math.min(2 * R - TUBE - 0.04, Math.max(TUBE + 0.3, target + lockKick));
    s.d += (target - s.d) * Math.min(1, dt * (s.lockT >= 0 ? 14 : 5));

    s.spin += dt * (0.18 + (s.lockT >= 0 ? 2.4 * (1 - s.lockT) : 0));
    s.px += (pointer.current.x - s.px) * Math.min(1, dt * 3);
    s.py += (pointer.current.y - s.py) * Math.min(1, dt * 3);

    if (group.current) {
      group.current.rotation.y = -0.55 + s.spin * 0.35 + s.px * 0.28 + scroll * 0.9;
      group.current.rotation.x = 0.32 + s.py * 0.16 - scroll * 0.25;
      group.current.rotation.z = -0.18 + Math.sin(s.spin * 0.6) * 0.05;
      const sc = (compact ? 0.62 : 0.6) + 0.05 * enterEase;
      group.current.scale.setScalar(sc);
    }
    if (a.current) a.current.position.x = -s.d / 2;
    // ikinci halka yalnız küçük açıyla sallanır: düzlemi birinciye yaklaşırsa borular iç içe girer
    if (b.current) { b.current.position.x = s.d / 2; b.current.rotation.x = Math.sin(s.spin * 1.3) * 0.12 + lockKick * 0.6; }
    const m = bMesh.current?.material;
    if (m) { m.color.copy(GRAPHITE).lerp(ACCENT, tint * 0.85); m.roughness = 0.34 - tint * 0.14; }
  });

  return (
    <group ref={group}>
      <mesh ref={a} geometry={geo} material={steel} />
      {/* ikinci halka birinciye dik düzlemde: bağ */}
      <group ref={b}>
        <mesh ref={bMesh} geometry={geo} material={graphite} rotation={[Math.PI / 2, 0, 0]} />
      </group>
    </group>
  );
}

/* Yumuşak temas gölgesi: halkaları zemine oturtur (ışık kaynağı değil, yalnız karartma). */
function Shadow() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(0,0,0,0.5)");
    r.addColorStop(0.5, "rgba(0,0,0,0.18)");
    r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={[0, -1.2, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[3.4, 1.4]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}

export default function BondScene({ active, lockKey, lite, compact, onReady }: {
  active: boolean; lockKey: string; lite: boolean; compact: boolean; onReady: () => void;
}) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={lite ? [1, 1.5] : [1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      camera={{ position: [0, 0, 5.2], fov: compact ? 26 : 32 }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 0.95; onReady(); }}
      aria-hidden
    >
      <Env />
      <hemisphereLight args={["#ffffff", "#1a1d21", 0.35]} />
      <directionalLight position={[3, 4, 5]} intensity={1.1} />
      {/* soğuk kenar ışığı: tek vurgu rengi, arkadan */}
      <directionalLight position={[-4, 1.5, -3]} intensity={4} color="#8ec5ff" />
      <directionalLight position={[4, -2, -2]} intensity={1.4} color="#8ec5ff" />
      <Rings lockKey={lockKey} lite={lite} compact={compact} />
      {!compact && <Shadow />}
    </Canvas>
  );
}
