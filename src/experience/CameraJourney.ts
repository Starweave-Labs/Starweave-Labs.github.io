import { CatmullRomCurve3, Vector3 } from 'three';
import { cameraPositions, stationTargets } from '../data/interactions';

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export class CameraJourney {
  private readonly positionCurve = new CatmullRomCurve3(
    cameraPositions.map(([x, y, z]) => new Vector3(x, y, z)),
    false,
    'catmullrom',
    0.35,
  );
  private readonly targetCurve = new CatmullRomCurve3(
    Object.values(stationTargets).map(([x, y, z]) => new Vector3(x, y, z)),
    false,
    'catmullrom',
    0.35,
  );
  private readonly target = new Vector3();
  private readonly smoothedTarget = new Vector3();
  private readonly desiredPosition = new Vector3();
  private targetProgress = 0;
  private currentProgress = 0;
  private initialized = false;

  setProgress(progress: number) {
    this.targetProgress = clamp01(progress);
  }

  getProgress() {
    return this.currentProgress;
  }

  update(camera: { position: Vector3; lookAt(vector: Vector3): void }, instant = false) {
    const damping = instant ? 1 : 0.075;
    this.currentProgress += (this.targetProgress - this.currentProgress) * damping;
    if (Math.abs(this.targetProgress - this.currentProgress) < 0.0001) {
      this.currentProgress = this.targetProgress;
    }

    this.positionCurve.getPoint(this.currentProgress, this.desiredPosition);
    camera.position.copy(this.desiredPosition);
    this.targetCurve.getPoint(this.currentProgress, this.target);

    if (!this.initialized || instant) {
      this.smoothedTarget.copy(this.target);
      this.initialized = true;
    } else {
      this.smoothedTarget.lerp(this.target, 0.12);
    }

    camera.lookAt(this.smoothedTarget);
  }

  reset() {
    this.currentProgress = this.targetProgress;
    this.initialized = false;
  }
}
