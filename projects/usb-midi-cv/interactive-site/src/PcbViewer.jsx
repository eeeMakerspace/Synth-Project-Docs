import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const PATH_COLORS = {
  noteOn: 0x0a8f83,
  cc1: 0x1769e0,
  cc7: 0xd86d1f,
  noteOff: 0x7a838c,
};

const LABELS = [
  { text: "USB Host MIDI", x: "13%", y: "20%" },
  { text: "Teensy 4.1", x: "30%", y: "36%" },
  { text: "Wire2 I2C", x: "68%", y: "26%" },
  { text: "MCP4728 DAC", x: "46%", y: "68%" },
  { text: "TL072 Buffers", x: "67%", y: "67%" },
  { text: "CV, Gate, Trigger", x: "82%", y: "50%" },
];

function addBox(group, { size, position, color, roughness = 0.72, metalness = 0.05 }) {
  const geometry = new THREE.BoxGeometry(...size);
  const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addCylinder(group, { radius, depth, position, color, rotation = [0, 0, 0], metalness = 0.15 }) {
  const geometry = new THREE.CylinderGeometry(radius, radius, depth, 32);
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addTrace(group, points, color) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const geometry = new THREE.TubeGeometry(curve, 36, 0.018, 8, false);
  const material = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.08,
    roughness: 0.45,
    metalness: 0.25,
  });
  const mesh = new THREE.Mesh(geometry, material);
  group.add(mesh);
  return { mesh, curve };
}

function addPinRows(group, centerX, centerZ, length, count) {
  const start = centerZ - length / 2;
  for (let i = 0; i < count; i += 1) {
    const z = start + (length / (count - 1)) * i;
    addBox(group, {
      size: [0.09, 0.06, 0.09],
      position: [centerX - 0.8, 0.34, z],
      color: 0xd3a93c,
      metalness: 0.45,
    });
    addBox(group, {
      size: [0.09, 0.06, 0.09],
      position: [centerX + 0.8, 0.34, z],
      color: 0xd3a93c,
      metalness: 0.45,
    });
  }
}

function buildBoard(scene) {
  const boardGroup = new THREE.Group();
  boardGroup.rotation.x = -0.18;
  boardGroup.rotation.z = 0.04;
  boardGroup.scale.setScalar(0.82);
  scene.add(boardGroup);

  addBox(boardGroup, {
    size: [6, 0.12, 8.4],
    position: [0, 0, 0],
    color: 0x147b47,
    roughness: 0.68,
  });

  const holePositions = [
    [-2.58, 0.1, -3.55],
    [2.58, 0.1, -3.55],
    [-2.58, 0.1, 3.55],
    [2.58, 0.1, 3.55],
  ];
  holePositions.forEach((position) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.23, 0.045, 12, 34),
      new THREE.MeshStandardMaterial({ color: 0xd6ad42, roughness: 0.38, metalness: 0.45 }),
    );
    ring.position.set(...position);
    ring.rotation.x = Math.PI / 2;
    ring.castShadow = true;
    boardGroup.add(ring);
  });

  addBox(boardGroup, {
    size: [1.38, 0.2, 3.7],
    position: [-1.05, 0.28, -0.55],
    color: 0x1e2b36,
    roughness: 0.55,
  });
  addBox(boardGroup, {
    size: [0.78, 0.16, 0.78],
    position: [-1.05, 0.48, -0.7],
    color: 0x101418,
    roughness: 0.45,
  });
  addBox(boardGroup, {
    size: [0.72, 0.14, 0.52],
    position: [-1.05, 0.47, 0.27],
    color: 0x15202a,
    roughness: 0.5,
  });
  addBox(boardGroup, {
    size: [0.86, 0.32, 0.62],
    position: [-1.05, 0.36, -2.78],
    color: 0xbec9cf,
    roughness: 0.18,
    metalness: 0.75,
  });
  addPinRows(boardGroup, -1.05, -0.55, 3.25, 14);

  addBox(boardGroup, {
    size: [0.74, 0.16, 0.55],
    position: [0.96, 0.27, 0.72],
    color: 0x101418,
    roughness: 0.46,
  });
  addBox(boardGroup, {
    size: [0.72, 0.15, 0.46],
    position: [1.5, 0.27, 2.4],
    color: 0x15191d,
  });
  addBox(boardGroup, {
    size: [0.72, 0.15, 0.46],
    position: [1.5, 0.27, 3.1],
    color: 0x15191d,
  });
  addBox(boardGroup, {
    size: [0.92, 0.2, 0.48],
    position: [0.96, 0.31, -2.34],
    color: 0x1f2428,
  });

  for (let i = 0; i < 4; i += 1) {
    addCylinder(boardGroup, {
      radius: 0.31,
      depth: 0.42,
      position: [2.9, 0.34, -1.76 + i * 0.96],
      color: 0xc8d0d3,
      rotation: [0, 0, Math.PI / 2],
      metalness: 0.72,
    });
  }

  for (let i = 0; i < 9; i += 1) {
    addBox(boardGroup, {
      size: [0.2, 0.12, 0.2],
      position: [1.4 + (i % 3) * 0.34, 0.23, -3.05 + Math.floor(i / 3) * 0.34],
      color: 0xd3a93c,
      metalness: 0.5,
    });
  }

  const copper = 0xd39331;
  const teal = 0x25b49e;
  const blue = 0x1769e0;
  const traces = [
    addTrace(
      boardGroup,
      [
        [-1.05, 0.17, -2.5],
        [-1.0, 0.17, -1.38],
        [-0.22, 0.17, -0.1],
        [0.78, 0.17, 0.64],
      ],
      teal,
    ),
    addTrace(
      boardGroup,
      [
        [0.98, 0.18, 0.94],
        [1.45, 0.18, 1.55],
        [1.8, 0.18, 2.32],
      ],
      blue,
    ),
    addTrace(
      boardGroup,
      [
        [1.62, 0.18, 2.55],
        [2.1, 0.18, 1.74],
        [2.72, 0.18, 0.18],
      ],
      copper,
    ),
    addTrace(
      boardGroup,
      [
        [1.62, 0.18, 3.12],
        [2.18, 0.18, 2.84],
        [2.72, 0.18, 1.14],
      ],
      copper,
    ),
  ];

  const pulseMaterial = new THREE.MeshStandardMaterial({
    color: 0x0a8f83,
    emissive: 0x0a8f83,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 20), pulseMaterial);
  pulse.position.set(-1.05, 0.38, -2.5);
  pulse.castShadow = true;
  boardGroup.add(pulse);

  return { boardGroup, traces, pulse, pulseMaterial };
}

function addLoadedPcbModel(scene, model) {
  model.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const maxSize = Math.max(size.x, size.y, size.z);
  const scale = maxSize > 0 ? 6.4 / maxSize : 1;
  model.scale.setScalar(scale);

  const scaledBox = new THREE.Box3().setFromObject(model);
  const center = scaledBox.getCenter(new THREE.Vector3());
  model.position.sub(center);
  model.position.y += 0.12;
  model.rotation.y = -0.15;
  scene.add(model);
}

export default function PcbViewer({ activeEventId, autoRotate, showLabels }) {
  const hostRef = useRef(null);
  const rendererRef = useRef(null);

  useEffect(() => {
    if (!hostRef.current) {
      return undefined;
    }

    const host = hostRef.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf6f8f8);

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(6.8, 6.4, 9.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: false,
    });
    renderer.setClearColor(0xf6f8f8, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    host.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.85;
    controls.minDistance = 7.4;
    controls.maxDistance = 16;
    controls.target.set(0, 0.2, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 1.8));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4, 7, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xb8e7df, 0.55);
    fillLight.position.set(-5, 2, -3);
    scene.add(fillLight);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 12),
      new THREE.ShadowMaterial({ opacity: 0.12 }),
    );
    floor.position.y = -0.18;
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    let cancelled = false;
    const boardParts = buildBoard(scene);

    fetch("/kicad-assets/usb-midi-cv.glb", { method: "HEAD" })
      .then((response) => {
        if (!response.ok || cancelled) {
          return;
        }

        const loader = new GLTFLoader();
        loader.load(
          "/kicad-assets/usb-midi-cv.glb",
          (gltf) => {
            if (cancelled) {
              return;
            }
            boardParts.boardGroup.visible = false;
            addLoadedPcbModel(scene, gltf.scene);
          },
          undefined,
          () => {
            boardParts.boardGroup.visible = true;
          },
        );
      })
      .catch(() => {
        boardParts.boardGroup.visible = true;
      });
    window.__usbMidiCvCanvasProbe = () => {
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL("image/png");
    };

    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    resize();
    window.addEventListener("resize", resize);

    let frameId = 0;
    const render = () => {
      const time = performance.now() * 0.001;
      const pathColor = PATH_COLORS[activeEventId] ?? PATH_COLORS.noteOn;
      boardParts.pulseMaterial.color.setHex(pathColor);
      boardParts.pulseMaterial.emissive.setHex(pathColor);

      const activeTrace = activeEventId === "cc7" ? 2 : activeEventId === "cc1" ? 1 : 0;
      const curve = boardParts.traces[activeTrace].curve;
      const point = curve.getPoint((time * 0.35) % 1);
      boardParts.pulse.position.copy(point);
      boardParts.pulse.position.y += 0.22 + Math.sin(time * 6) * 0.02;

      controls.autoRotate = autoRotate;
      controls.update();
      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(render);
    };
    render();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === host) {
        host.removeChild(renderer.domElement);
      }
      if (window.__usbMidiCvCanvasProbe) {
        delete window.__usbMidiCvCanvasProbe;
      }
      scene.traverse((object) => {
        if (object.geometry) {
          object.geometry.dispose();
        }
        if (object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach((material) => material.dispose());
          } else {
            object.material.dispose();
          }
        }
      });
    };
  }, [activeEventId, autoRotate]);

  return (
    <div className="pcb-stage">
      <div ref={hostRef} className="pcb-canvas" aria-label="Animated 3D PCB visualization" />
      {showLabels && (
        <div className="pcb-label-layer" aria-hidden="true">
          {LABELS.map((label) => (
            <span key={label.text} className="pcb-label" style={{ left: label.x, top: label.y }}>
              {label.text}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
