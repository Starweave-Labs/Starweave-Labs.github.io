export type ProjectId = 'worknote' | 'zuvi';
export type StationId = 'hero' | 'projects' | 'directions' | 'about' | 'collaborate';

export interface SceneProject {
  id: ProjectId;
  label: string;
  color: number;
  position: readonly [number, number, number];
}

export interface HeroModelConfig {
  url: string;
  scale?: number;
  position?: readonly [number, number, number];
  dracoDecoderPath?: string;
  ktx2TranscoderPath?: string;
}

export const sceneProjects: readonly SceneProject[] = [
  { id: 'worknote', label: 'Worknote', color: 0xa7f3d0, position: [6.2, 2.1, -18] },
  { id: 'zuvi', label: 'ZUVI', color: 0xa9b8ff, position: [10.1, 2.1, -18] },
];

export const stationPositions = {
  hero: [0, 0.3, 0],
  projects: [8.15, 2.1, -18],
  directions: [-8, 5, -34],
  about: [7, -3, -50],
  collaborate: [0, 1, -66],
} as const;

export const stationTargets = {
  hero: [1.35, 0.25, 0],
  projects: [8.15, 2.1, -18],
  directions: [-8, 5, -34],
  about: [7, -3, -50],
  collaborate: [0, 1, -66],
} as const;

export const cameraPositions = [
  [0, 0.4, 8],
  [8.15, 2.8, -10],
  [-8, 5.8, -26],
  [7, -1.8, -42],
  [0, 2, -58],
] as const;

/**
 * Set this only after the supplied model and interaction assets have been
 * validated. The procedural star core is used while it is null.
 */
export const heroModel: HeroModelConfig | null = null;
