import type { AnimationClip, Object3D, WebGLRenderer } from 'three';
import type { HeroModelConfig } from '../data/interactions';

export interface LoadedHeroModel {
  model: Object3D;
  animations: AnimationClip[];
}

export async function loadHeroModel(
  config: HeroModelConfig,
  renderer: WebGLRenderer,
  onProgress: (ratio: number) => void,
): Promise<LoadedHeroModel> {
  const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/loaders/DRACOLoader.js'),
  ]);
  const loader = new GLTFLoader();

  if (config.dracoDecoderPath) {
    const draco = new DRACOLoader();
    draco.setDecoderPath(config.dracoDecoderPath);
    loader.setDRACOLoader(draco);
  }

  if (config.ktx2TranscoderPath) {
    const { KTX2Loader } = await import('three/examples/jsm/loaders/KTX2Loader.js');
    const ktx2 = new KTX2Loader()
      .setTranscoderPath(config.ktx2TranscoderPath)
      .detectSupport(renderer);
    loader.setKTX2Loader(ktx2);
  }

  const gltf = await loader.loadAsync(config.url, (event) => {
    if (event.total > 0) onProgress(Math.min(1, event.loaded / event.total));
  });

  if (config.position) {
    gltf.scene.position.set(...config.position);
  }

  return { model: gltf.scene, animations: gltf.animations };
}
