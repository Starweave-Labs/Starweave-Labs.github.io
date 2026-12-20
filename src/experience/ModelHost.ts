import {
  AdditiveBlending,
  AnimationClip,
  AnimationMixer,
  BufferGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Points,
  PointsMaterial,
  Shape,
  TorusGeometry,
} from 'three';

function disposeObject(object: Object3D) {
  object.traverse((child) => {
    if (child instanceof Mesh || child instanceof Points || child instanceof Line) {
      child.geometry.dispose();
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      for (const material of materials) {
        for (const value of Object.values(material)) {
          if (value && typeof value === 'object' && 'isTexture' in value) {
            (value as unknown as { dispose: () => void }).dispose();
          }
        }
        material.dispose();
      }
    }
  });
}

function createStarCore() {
  const shape = new Shape();
  const outer = 1.25;
  const inner = 0.38;
  for (let index = 0; index < 8; index += 1) {
    const angle = (Math.PI / 4) * index - Math.PI / 2;
    const radius = index % 2 === 0 ? outer : inner;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.22,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  geometry.center();

  const material = new MeshStandardMaterial({
    color: 0xa7f3d0,
    emissive: 0x1c6b55,
    emissiveIntensity: 0.45,
    metalness: 0.55,
    roughness: 0.26,
  });
  return new Mesh(geometry, material);
}

function createOrbit(radius: number, color: number, opacity: number) {
  const geometry = new TorusGeometry(radius, 0.012, 6, 160);
  const material = new MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  return new Mesh(geometry, material);
}

function createOrbitNodes(radius: number, color: number) {
  const positions = new Float32Array(18 * 3);
  for (let index = 0; index < 18; index += 1) {
    const angle = (Math.PI * 2 * index) / 18;
    positions[index * 3] = Math.cos(angle) * radius;
    positions[index * 3 + 1] = Math.sin(angle) * radius;
    positions[index * 3 + 2] = 0;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  const material = new PointsMaterial({
    color,
    size: 0.075,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  return new Points(geometry, material);
}

export class ModelHost {
  readonly group = new Group();
  private readonly placeholder = new Group();
  private model: Object3D | null = null;
  private mixer: AnimationMixer | null = null;
  private userRotationX = 0;
  private userRotationY = 0;
  private autoRotation = 0;
  private baseY = 0.05;

  constructor() {
    const core = createStarCore();
    core.name = 'starweave-core';
    this.placeholder.add(core);

    const orbitA = createOrbit(2.05, 0xa7f3d0, 0.36);
    orbitA.rotation.set(1.18, 0.2, 0.12);
    const orbitB = createOrbit(2.65, 0xa9b8ff, 0.22);
    orbitB.rotation.set(0.65, 1.15, -0.2);
    const orbitC = createOrbit(1.55, 0xf2efe7, 0.16);
    orbitC.rotation.set(1.4, -0.5, 0.4);
    this.placeholder.add(orbitA, orbitB, orbitC, createOrbitNodes(2.05, 0xa7f3d0));

    this.group.add(this.placeholder);
  }

  setModel(model: Object3D, animations: AnimationClip[], scale = 1) {
    if (this.model) {
      this.group.remove(this.model);
      disposeObject(this.model);
    }
    this.placeholder.visible = false;
    model.scale.setScalar(scale);
    this.group.add(model);
    this.model = model;
    this.mixer = new AnimationMixer(model);
    for (const clip of animations) {
      this.mixer.clipAction(clip).play();
    }
  }

  rotateBy(delta: number) {
    this.userRotationY += delta;
  }

  tiltBy(delta: number) {
    this.userRotationX = Math.min(0.7, Math.max(-0.7, this.userRotationX + delta));
  }

  reset() {
    this.userRotationX = 0;
    this.userRotationY = 0;
  }

  setResponsive(width: number) {
    const mobile = width < 900;
    this.group.position.set(mobile ? 1.65 : 2.5, mobile ? 1.55 : 0.05, 0);
    this.group.scale.setScalar(mobile ? 0.58 : 1);
    this.baseY = this.group.position.y;
  }

  update(time: number, delta: number, pointerX: number, pointerY: number, reducedMotion: boolean, paused: boolean) {
    if (!paused && !reducedMotion) {
      this.autoRotation += delta * 0.18;
      this.mixer?.update(delta);
    }
    this.group.rotation.y = this.autoRotation + this.userRotationY + pointerX * 0.1;
    this.group.rotation.x = this.userRotationX + pointerY * 0.07;
    this.group.position.y = this.baseY + (reducedMotion ? 0 : Math.sin(time * 0.8) * 0.06);
  }

  dispose() {
    this.mixer?.stopAllAction();
    disposeObject(this.group);
    this.group.clear();
  }
}

export { disposeObject };
