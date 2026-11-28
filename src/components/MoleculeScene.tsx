import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Maximize2, RotateCcw, Rotate3D } from 'lucide-react';
import type { Element, Molecule } from '../game/types';
import { Structure } from './Structure';

const colors: Record<Element, string> = { C: '#428654', H: '#d9d0ae', O: '#d63e12' };
const radii: Record<Element, number> = { C: 0.5, H: 0.25, O: 0.42 };
const names: Record<Element, string> = {
  C: '碳 · 四个价键，搭起有机世界的骨架',
  H: '氢 · 最小的原子，也能改变整个分子',
  O: '氧 · 羟基、羰基与气味的秘密',
};

type SceneProps = {
  molecule: Molecule;
  reacting: boolean;
  paused?: boolean;
  onAtom?: (element: Element) => void;
};

export default function MoleculeScene({ molecule, reacting, paused = false, onAtom }: SceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<{
    update: (m: Molecule) => void;
    reset: () => void;
    burst: (v: boolean) => void;
    pause: (v: boolean) => void;
  } | null>(null);
  const atomHandler = useRef(onAtom);
  const [failed, setFailed] = useState(false);
  const [selectedAtom, setSelectedAtom] = useState<Element | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  atomHandler.current = onAtom;

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.transmissionResolutionScale = 0.65;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute('aria-label', '可拖动旋转的三维分子');
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0.35, 10.8);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 5.5;
    controls.maxDistance = 17;
    controls.autoRotateSpeed = 0.45;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    controls.autoRotate = !motion.matches;
    const updateMotion = () => {
      controls.autoRotate = !motion.matches;
    };
    motion.addEventListener('change', updateMotion);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.85;
    room.dispose();
    scene.add(new THREE.AmbientLight('#d8eed8', 0.55));
    const key = new THREE.DirectionalLight('#fff2d4', 2.3);
    key.position.set(-3, 5, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#a8e7ab', 3);
    rim.position.set(3, 1, -4);
    scene.add(rim);
    const warm = new THREE.PointLight('#ed9d62', 7, 14);
    warm.position.set(3, 0, 3);
    scene.add(warm);

    const sphere = new THREE.SphereGeometry(1, 32, 24);
    const cylinder = new THREE.CylinderGeometry(0.067, 0.067, 1, 16);
    const materials: Record<Element, THREE.MeshPhysicalMaterial> = {
      C: new THREE.MeshPhysicalMaterial({
        color: colors.C,
        metalness: 0.08,
        roughness: 0.08,
        transmission: 0.7,
        thickness: 1.5,
        ior: 1.48,
        attenuationColor: new THREE.Color('#3c7944'),
        attenuationDistance: 1.2,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        emissive: '#153a20',
        emissiveIntensity: 0.12,
      }),
      H: new THREE.MeshPhysicalMaterial({
        color: colors.H,
        metalness: 0.1,
        roughness: 0.14,
        transmission: 0.5,
        thickness: 0.55,
        clearcoat: 1,
      }),
      O: new THREE.MeshPhysicalMaterial({
        color: colors.O,
        metalness: 0.08,
        roughness: 0.08,
        transmission: 0.55,
        thickness: 1,
        attenuationColor: new THREE.Color('#ed4a18'),
        attenuationDistance: 1.2,
        clearcoat: 1,
        emissive: '#681a05',
        emissiveIntensity: 0.12,
      }),
    };
    const bondMaterial = new THREE.MeshPhysicalMaterial({
      color: '#c6d7ad',
      metalness: 0.65,
      roughness: 0.2,
      clearcoat: 0.8,
    });
    const moleculeGroup = new THREE.Group();
    scene.add(moleculeGroup);
    let atoms: THREE.Mesh[] = [];
    let connections: { mesh: THREE.Mesh; from: number; to: number; offset: number }[] = [];
    let destinations: THREE.Vector3[] = [];
    let burst = 0;
    let desiredBurst = 0;
    let isPaused = false;
    let dirty = true;
    let settlingUntil = 0;
    let lastRender = 0;
    const markDirty = () => {
      dirty = true;
    };
    controls.addEventListener('change', markDirty);

    const orbitMaterial = new THREE.LineBasicMaterial({
      color: '#567e4b',
      transparent: true,
      opacity: 0.35,
    });
    const orbitGeometries: THREE.BufferGeometry[] = [];
    for (const radius of [2.65, 3.1, 3.6]) {
      const points = Array.from(
        { length: 129 },
        (_, i) =>
          new THREE.Vector3(
            Math.cos((i / 128) * Math.PI * 2) * radius,
            -2.1,
            Math.sin((i / 128) * Math.PI * 2) * radius * 0.56,
          ),
      );
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      orbitGeometries.push(geometry);
      scene.add(new THREE.Line(geometry, orbitMaterial));
    }
    const particlePositions = new Float32Array(150 * 3);
    for (let i = 0; i < 150; i++) {
      particlePositions[i * 3] = Math.sin(i * 127.1) * 6;
      particlePositions[i * 3 + 1] = Math.cos(i * 57.3) * 4;
      particlePositions[i * 3 + 2] = -2 - Math.abs(Math.sin(i * 17.7)) * 3;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMaterial = new THREE.PointsMaterial({
      color: '#a5c875',
      size: 0.015,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);
    const up = new THREE.Vector3(0, 1, 0);

    function update(next: Molecule) {
      dirty = true;
      settlingUntil = performance.now() + (motion.matches ? 0 : 1100);
      moleculeGroup.clear();
      atoms = [];
      connections = [];
      const center = new THREE.Vector3();
      const heavy = next.atoms.filter((a) => a.element !== 'H');
      heavy.forEach((a) => center.add(new THREE.Vector3(...a.position)));
      center.divideScalar(heavy.length);
      const extent = Math.max(
        ...next.atoms.map((a) => new THREE.Vector3(...a.position).sub(center).length()),
      );
      const scale = Math.min(1.45, 3.0 / extent);
      destinations = next.atoms.map((a) =>
        new THREE.Vector3(...a.position).sub(center).multiplyScalar(scale),
      );
      next.atoms.forEach((atom, i) => {
        const mesh = new THREE.Mesh(sphere, materials[atom.element]);
        mesh.scale.setScalar(radii[atom.element] * scale);
        mesh.position.copy(destinations[i]).multiplyScalar(desiredBurst ? 1.8 : 1);
        mesh.userData.element = atom.element;
        atoms.push(mesh);
        moleculeGroup.add(mesh);
      });
      next.bonds.forEach((bond) => {
        for (let i = 0; i < bond.order; i++) {
          const mesh = new THREE.Mesh(cylinder, bondMaterial);
          connections.push({
            mesh,
            from: bond.from,
            to: bond.to,
            offset: (i - (bond.order - 1) / 2) * 0.14,
          });
          moleculeGroup.add(mesh);
        }
      });
    }

    controller.current = {
      update,
      reset: () => {
        camera.position.set(0, 0.35, 10.8);
        controls.target.set(0, 0, 0);
        controls.update();
        dirty = true;
      },
      burst: (value) => {
        desiredBurst = value ? 1 : 0;
        settlingUntil = performance.now() + (motion.matches ? 0 : 1500);
        dirty = true;
      },
      pause: (value) => {
        isPaused = value;
        controls.autoRotate = !value && !motion.matches;
        dirty = true;
      },
    };

    const resize = () => {
      const { width, height } = container.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.fov = width / height < 1 ? 44 : 35;
      camera.updateProjectionMatrix();
      dirty = true;
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();
    const raycaster = new THREE.Raycaster();
    let pointerStart = [0, 0];
    const down = (event: PointerEvent) => {
      pointerStart = [event.clientX, event.clientY];
    };
    const select = (event: PointerEvent) => {
      if (Math.hypot(event.clientX - pointerStart[0], event.clientY - pointerStart[1]) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      raycaster.setFromCamera(
        new THREE.Vector2(
          ((event.clientX - rect.left) / rect.width) * 2 - 1,
          (-(event.clientY - rect.top) / rect.height) * 2 + 1,
        ),
        camera,
      );
      const hit = raycaster.intersectObjects(atoms)[0];
      const element = hit?.object.userData.element as Element | undefined;
      setSelectedAtom(element ?? null);
      if (element) atomHandler.current?.(element);
    };
    renderer.domElement.addEventListener('pointerdown', down);
    renderer.domElement.addEventListener('pointerup', select);
    const loseContext = (event: Event) => {
      event.preventDefault();
      setFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', loseContext);
    let frame = 0;
    const target = new THREE.Vector3();
    const direction = new THREE.Vector3();
    const midpoint = new THREE.Vector3();
    const started = performance.now();
    const animate = () => {
      frame = requestAnimationFrame(animate);
      if (document.hidden) return;
      const now = performance.now();
      if (!dirty && (isPaused || motion.matches) && now > settlingUntil) return;
      if (!dirty && now - lastRender < 32) return;
      lastRender = now;
      dirty = false;
      const time = (now - started) / 1000;
      burst += (desiredBurst - burst) * (motion.matches ? 1 : 0.1);
      const breathing = motion.matches ? 0 : Math.sin(time * 0.7) * 0.08;
      moleculeGroup.position.y = 0.3 + breathing;
      atoms.forEach((atom, i) => {
        target.copy(destinations[i]).multiplyScalar(1 + burst * 0.55);
        if (burst > 0.01 && !motion.matches) target.z += Math.sin(time * 5 + i) * burst * 0.2;
        atom.position.lerp(target, motion.matches ? 1 : 0.14);
      });
      connections.forEach(({ mesh, from, to, offset }) => {
        const a = atoms[from].position;
        const b = atoms[to].position;
        direction.subVectors(b, a);
        midpoint.addVectors(a, b).multiplyScalar(0.5);
        midpoint.z += offset;
        mesh.position.copy(midpoint);
        mesh.scale.set(1, direction.length(), 1);
        mesh.quaternion.setFromUnitVectors(up, direction.normalize());
        mesh.visible = burst < 0.8;
      });
      if (!motion.matches) particles.rotation.y = time * 0.012;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      controls.removeEventListener('change', markDirty);
      controls.dispose();
      motion.removeEventListener('change', updateMotion);
      renderer.domElement.removeEventListener('pointerdown', down);
      renderer.domElement.removeEventListener('pointerup', select);
      renderer.domElement.removeEventListener('webglcontextlost', loseContext);
      sphere.dispose();
      cylinder.dispose();
      Object.values(materials).forEach((m) => m.dispose());
      bondMaterial.dispose();
      orbitMaterial.dispose();
      orbitGeometries.forEach((g) => g.dispose());
      particleGeometry.dispose();
      particleMaterial.dispose();
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
      controller.current = null;
    };
  }, []);

  useEffect(() => {
    controller.current?.update(molecule);
    setSelectedAtom(null);
  }, [molecule]);
  useEffect(() => {
    controller.current?.burst(reacting);
  }, [reacting]);
  useEffect(() => {
    controller.current?.pause(paused);
  }, [paused]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFullscreen(false);
    };
    if (fullscreen) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  return (
    <section
      className={`molecule-stage ${reacting ? 'is-reacting' : ''} ${fullscreen ? 'stage-expanded' : ''}`}
      aria-label="分子反应空间"
    >
      <div className="stage-heading">
        <span />
        <i />
        {reacting ? '分子正在重组' : '反应空间'}
        <span />
      </div>
      <span className="crosshair crosshair-left" />
      <span className="crosshair crosshair-right" />
      <div className="stage-aura" />
      <div className="three-host" ref={host} data-testid="molecule-canvas" />
      {failed ? (
        <div className="scene-fallback">
          <Structure molecule={molecule} />
          <span>结构式视图 · 当前设备未启用 WebGL</span>
        </div>
      ) : null}
      {selectedAtom ? (
        <div className="atom-detail" role="status">
          <span style={{ background: colors[selectedAtom] }} />
          {names[selectedAtom]}
          <button aria-label="关闭原子说明" onClick={() => setSelectedAtom(null)}>
            ×
          </button>
        </div>
      ) : null}
      <div className="scene-controls">
        <button
          className="icon-button"
          title="重置视角"
          aria-label="重置视角"
          onClick={() => controller.current?.reset()}
        >
          <RotateCcw size={15} />
        </button>
        <button
          className="icon-button"
          title={fullscreen ? '退出沉浸视图' : '沉浸视图'}
          aria-label={fullscreen ? '退出沉浸视图' : '沉浸视图'}
          onClick={() => setFullscreen((v) => !v)}
        >
          <Maximize2 size={15} />
        </button>
      </div>
      <div className="scene-footer">
        <span className="rotate-instruction">
          <Rotate3D size={18} />
          拖动旋转 · 滚轮缩放
        </span>
        <div className="atom-legend">
          {(['C', 'H', 'O'] as const).map((element) => (
            <button
              key={element}
              aria-label={`查看${element}原子说明`}
              onClick={() => setSelectedAtom(element)}
            >
              <i style={{ background: colors[element] }} />
              {element}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
