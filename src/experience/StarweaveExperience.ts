import {
  ACESFilmicToneMapping,
  AmbientLight,
  BufferGeometry,
  DirectionalLight,
  FogExp2,
  Group,
  IcosahedronGeometry,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  PointLight,
  Raycaster,
  Scene,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { CameraJourney } from './CameraJourney';
import { ModelHost, disposeObject } from './ModelHost';
import { Starfield } from './Starfield';
import { loadHeroModel } from './assetLoader';
import {
  heroModel,
  sceneProjects,
  stationPositions,
  type ProjectId,
} from '../data/interactions';

interface ExperienceOptions {
  reducedMotion: boolean;
  onProjectSelect: (project: ProjectId) => void;
}

interface InteractiveObject {
  action: 'project' | 'navigate';
  projectId?: ProjectId;
  target?: string;
}

export class StarweaveExperience {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(48, 1, 0.1, 150);
  private readonly journey = new CameraJourney();
  private readonly starfield: Starfield;
  private readonly modelHost = new ModelHost();
  private readonly stationGroup = new Group();
  private readonly projectNodes = new Map<ProjectId, Mesh>();
  private readonly hotspotElements = new Map<ProjectId, HTMLElement>();
  private readonly interactiveObjects: Mesh[] = [];
  private readonly raycaster = new Raycaster();
  private readonly pointer = new Vector2(0, 0);
  private readonly pointerDown = { x: 0, y: 0, lastX: 0, lastY: 0, active: false, dragging: false };
  private readonly abortController = new AbortController();
  private readonly onProjectSelect: (project: ProjectId) => void;
  private animationFrame = 0;
  private lastTime = 0;
  private running = false;
  private paused = false;
  private reducedMotion: boolean;
  private dirty = true;
  private activeProject: ProjectId = 'worknote';

  constructor(canvas: HTMLCanvasElement, options: ExperienceOptions) {
    this.canvas = canvas;
    this.reducedMotion = options.reducedMotion;
    this.onProjectSelect = options.onProjectSelect;

    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: window.innerWidth > 760,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.scene.fog = new FogExp2(0x050910, 0.014);
    this.starfield = new Starfield(window.innerWidth > 760 ? 1800 : 900);

    this.scene.add(this.starfield.group, this.modelHost.group, this.stationGroup);
    this.scene.add(new AmbientLight(0x8fb8d8, 0.65));

    const keyLight = new DirectionalLight(0xf2efe7, 2.4);
    keyLight.position.set(-6, 10, 8);
    const mintLight = new PointLight(0xa7f3d0, 32, 28);
    mintLight.position.set(2, 2, 4);
    const violetLight = new PointLight(0x6b7cff, 24, 34);
    violetLight.position.set(-8, 4, -14);
    this.scene.add(keyLight, mintLight, violetLight);

    this.createStationPath();
    this.createProjectNodes();
    this.createStationBeacons();
    this.bindEvents();
    this.resize();
  }

  private createStationPath() {
    const points = Object.values(stationPositions).map(([x, y, z]) => new Vector3(x, y, z));
    const geometry = new BufferGeometry().setFromPoints(points);
    const material = new LineBasicMaterial({
      color: 0x526d85,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const line = new Line(geometry, material);
    line.name = 'station-path';
    this.stationGroup.add(line);
  }

  private createProjectNodes() {
    for (const project of sceneProjects) {
      const geometry = new IcosahedronGeometry(0.38, 1);
      const material = new MeshStandardMaterial({
        color: project.color,
        emissive: project.color,
        emissiveIntensity: 0.35,
        metalness: 0.25,
        roughness: 0.3,
      });
      const mesh = new Mesh(geometry, material);
      mesh.position.set(...project.position);
      mesh.userData = { action: 'project', projectId: project.id } satisfies InteractiveObject;
      this.projectNodes.set(project.id, mesh);
      this.interactiveObjects.push(mesh);
      this.stationGroup.add(mesh);

      const ring = new Mesh(
        new TorusGeometry(0.72, 0.012, 6, 96),
        new MeshBasicMaterial({
          color: project.color,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        }),
      );
      ring.position.copy(mesh.position);
      ring.rotation.x = 1.1;
      ring.userData = { action: 'project', projectId: project.id } satisfies InteractiveObject;
      this.interactiveObjects.push(ring);
      this.stationGroup.add(ring);
    }
  }

  private createStationBeacons() {
    const directions = stationPositions.directions;
    const offsets: readonly [number, number, number][] = [[-1.8, 0, 0], [0, 0, 0], [1.8, 0, 0]];
    for (const offset of offsets) {
      const mesh = new Mesh(
        new OctahedronGeometry(0.3, 0),
        new MeshStandardMaterial({
          color: 0xa9b8ff,
          emissive: 0x4459b8,
          emissiveIntensity: 0.35,
          metalness: 0.3,
          roughness: 0.35,
        }),
      );
      mesh.position.set(directions[0] + offset[0], directions[1] + offset[1], directions[2] + offset[2]);
      mesh.userData = { action: 'navigate', target: '#directions' } satisfies InteractiveObject;
      this.interactiveObjects.push(mesh);
      this.stationGroup.add(mesh);
    }

    const about = stationPositions.about;
    for (const offset of [[-1.2, 0.5, 0], [0, -0.2, 0], [1.2, 0.5, 0]] as const) {
      const mesh = new Mesh(
        new IcosahedronGeometry(0.16, 1),
        new MeshStandardMaterial({
          color: 0xa7f3d0,
          emissive: 0x1c6b55,
          emissiveIntensity: 0.6,
        }),
      );
      mesh.position.set(about[0] + offset[0], about[1] + offset[1], about[2] + offset[2]);
      mesh.userData = { action: 'navigate', target: '#about' } satisfies InteractiveObject;
      this.interactiveObjects.push(mesh);
      this.stationGroup.add(mesh);
    }

    const collaborate = stationPositions.collaborate;
    const gate = new Mesh(
      new TorusGeometry(1.25, 0.035, 8, 128),
      new MeshStandardMaterial({
        color: 0xa7f3d0,
        emissive: 0x1c6b55,
        emissiveIntensity: 0.6,
        metalness: 0.3,
        roughness: 0.3,
      }),
    );
    gate.position.set(...collaborate);
    gate.rotation.set(0.2, 0.4, 0);
    gate.userData = { action: 'navigate', target: '#collaborate' } satisfies InteractiveObject;
    this.interactiveObjects.push(gate);
    this.stationGroup.add(gate);
  }

  private bindEvents() {
    const signal = this.abortController.signal;
    this.canvas.addEventListener('pointerdown', this.handlePointerDown, { signal });
    this.canvas.addEventListener('pointermove', this.handlePointerMove, { signal });
    this.canvas.addEventListener('pointerup', this.handlePointerUp, { signal });
    this.canvas.addEventListener('pointercancel', this.handlePointerCancel, { signal });
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave, { signal });
    window.addEventListener('resize', this.resize, { signal });
  }

  private updatePointer(event: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
  }

  private pick(event: PointerEvent) {
    this.updatePointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.raycaster.intersectObjects(this.interactiveObjects, false)[0]?.object ?? null;
  }

  private readonly handlePointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    this.pointerDown.active = true;
    this.pointerDown.dragging = false;
    this.pointerDown.x = event.clientX;
    this.pointerDown.y = event.clientY;
    this.pointerDown.lastX = event.clientX;
    this.pointerDown.lastY = event.clientY;
    this.canvas.setPointerCapture(event.pointerId);
    this.canvas.style.cursor = 'grabbing';
  };

  private readonly handlePointerMove = (event: PointerEvent) => {
    this.updatePointer(event);
    if (!this.pointerDown.active) {
      const hit = this.pick(event);
      this.canvas.style.cursor = hit ? 'pointer' : 'grab';
      return;
    }

    const dx = event.clientX - this.pointerDown.lastX;
    const dy = event.clientY - this.pointerDown.lastY;
    if (!this.pointerDown.dragging && Math.hypot(event.clientX - this.pointerDown.x, event.clientY - this.pointerDown.y) > 3) {
      this.pointerDown.dragging = true;
    }
    if (this.pointerDown.dragging) {
      this.modelHost.rotateBy(dx * 0.006);
      this.modelHost.tiltBy(dy * 0.003);
      this.dirty = true;
    }
    this.pointerDown.lastX = event.clientX;
    this.pointerDown.lastY = event.clientY;
  };

  private readonly handlePointerUp = (event: PointerEvent) => {
    if (!this.pointerDown.active) return;
    const wasDragging = this.pointerDown.dragging;
    this.pointerDown.active = false;
    this.pointerDown.dragging = false;
    if (this.canvas.hasPointerCapture(event.pointerId)) this.canvas.releasePointerCapture(event.pointerId);
    this.canvas.style.cursor = 'grab';
    if (!wasDragging) {
      const hit = this.pick(event);
      const data = hit?.userData as InteractiveObject | undefined;
      if (data?.action === 'project' && data.projectId) {
        this.onProjectSelect(data.projectId);
      } else if (data?.action === 'navigate' && data.target) {
        document.querySelector(data.target)?.scrollIntoView({ behavior: this.reducedMotion ? 'auto' : 'smooth' });
      }
    }
  };

  private readonly handlePointerCancel = () => {
    this.pointerDown.active = false;
    this.pointerDown.dragging = false;
    this.canvas.style.cursor = 'grab';
  };

  private readonly handlePointerLeave = () => {
    this.pointer.set(0, 0);
    this.dirty = true;
  };

  readonly resize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, width <= 760 ? 1.5 : 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.modelHost.setResponsive(width);
    this.dirty = true;
  };

  setScrollProgress(progress: number) {
    this.journey.setProgress(progress);
    this.dirty = true;
  }

  setProject(project: ProjectId) {
    this.activeProject = project;
    for (const [id, mesh] of this.projectNodes) {
      const material = mesh.material as MeshStandardMaterial;
      material.emissiveIntensity = id === project ? 1.2 : 0.35;
    }
    for (const [id, element] of this.hotspotElements) {
      element.classList.toggle('is-active', id === project);
    }
    this.dirty = true;
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.dirty = true;
  }

  rotateModel(delta: number) {
    this.modelHost.rotateBy(delta);
    this.dirty = true;
  }

  resetModel() {
    this.modelHost.reset();
    this.dirty = true;
  }

  setReducedMotion(reducedMotion: boolean) {
    this.reducedMotion = reducedMotion;
    if (reducedMotion) this.journey.reset();
    this.dirty = true;
  }

  registerHotspot(project: ProjectId, element: HTMLElement) {
    this.hotspotElements.set(project, element);
    element.classList.toggle('is-active', project === this.activeProject);
  }

  async loadConfiguredHeroModel(onProgress: (ratio: number) => void) {
    if (!heroModel) return;
    const loaded = await loadHeroModel(heroModel, this.renderer, onProgress);
    this.modelHost.setModel(loaded.model, loaded.animations, heroModel.scale ?? 1);
    this.dirty = true;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.loop();
  }

  private readonly loop = () => {
    if (!this.running) return;
    const now = performance.now();
    const delta = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const time = now / 1000;

    if (!document.hidden && (!this.paused || this.dirty)) {
      this.journey.update(this.camera, this.reducedMotion);
      this.starfield.update(time, this.reducedMotion);
      this.modelHost.update(time, delta, this.pointer.x, this.pointer.y, this.reducedMotion, this.paused);
      this.pulseStations(time);
      this.renderer.render(this.scene, this.camera);
      this.updateHotspots();
      this.dirty = false;
    }

    this.animationFrame = requestAnimationFrame(this.loop);
  };

  private pulseStations(time: number) {
    if (this.reducedMotion) return;
    for (const [index, mesh] of [...this.projectNodes.values()].entries()) {
      const material = mesh.material as MeshStandardMaterial;
      const base = (mesh.userData as InteractiveObject).projectId === this.activeProject ? 1.2 : 0.45;
      material.emissiveIntensity = base + Math.sin(time * 1.6 + index) * 0.14;
      const ring = this.stationGroup.children.find((child) => child.userData.projectId === mesh.userData.projectId && child !== mesh);
      if (ring) ring.rotation.z = time * 0.12 + index;
    }
  }

  private updateHotspots() {
    const progress = this.journey.getProgress();
    const show = progress > 0.16 && progress < 0.52;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const projected = new Vector3();

    for (const [id, mesh] of this.projectNodes) {
      const element = this.hotspotElements.get(id);
      if (!element) continue;
      projected.copy(mesh.position).project(this.camera);
      const x = (projected.x * 0.5 + 0.5) * width;
      const y = (-projected.y * 0.5 + 0.5) * height;
      const visible = show && projected.z > -1 && projected.z < 1 && x > 40 && x < width - 40 && y > 80 && y < height - 80;
      element.style.left = `${x}px`;
      element.style.top = `${y}px`;
      element.dataset.visible = String(visible);
    }
  }

  dispose() {
    this.running = false;
    cancelAnimationFrame(this.animationFrame);
    this.abortController.abort();
    this.starfield.dispose();
    this.modelHost.dispose();
    disposeObject(this.stationGroup);
    this.stationGroup.clear();
    this.renderer.dispose();
    this.canvas.style.cursor = '';
    this.hotspotElements.clear();
  }
}
