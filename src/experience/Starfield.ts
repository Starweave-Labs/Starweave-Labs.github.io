import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Points,
  PointsMaterial,
} from 'three';

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export class Starfield {
  readonly group = new Group();
  private readonly geometry: BufferGeometry;
  private readonly material: PointsMaterial;
  private readonly points: Points;

  constructor(count = 1800, radius = 34) {
    const random = seededRandom(20261116);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [new Color('#a7f3d0'), new Color('#a9b8ff'), new Color('#f2efe7')];

    for (let index = 0; index < count; index += 1) {
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      const distance = radius * (0.25 + random() * 0.75);
      const offset = index * 3;
      positions[offset] = Math.sin(phi) * Math.cos(theta) * distance;
      positions[offset + 1] = Math.cos(phi) * distance * 0.7;
      positions[offset + 2] = Math.sin(phi) * Math.sin(theta) * distance - 24;

      const color = palette[Math.floor(random() * palette.length)];
      colors[offset] = color.r;
      colors[offset + 1] = color.g;
      colors[offset + 2] = color.b;
    }

    this.geometry = new BufferGeometry();
    this.geometry.setAttribute('position', new BufferAttribute(positions, 3));
    this.geometry.setAttribute('color', new BufferAttribute(colors, 3));

    this.material = new PointsMaterial({
      size: 0.055,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: AdditiveBlending,
    });

    this.points = new Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.group.add(this.points);
  }

  update(time: number, reducedMotion: boolean) {
    if (reducedMotion) return;
    this.group.rotation.y = time * 0.006;
    this.group.rotation.x = Math.sin(time * 0.04) * 0.025;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.group.remove(this.points);
  }
}
