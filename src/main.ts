import type { ProjectId } from './data/interactions';
import type { StarweaveExperience } from './experience/StarweaveExperience';

type ExperienceMode = 'text' | '3d';

const root = document.documentElement;
const canvas = document.querySelector<HTMLCanvasElement>('[data-canvas]');
const loader = document.querySelector<HTMLElement>('[data-scene-loader]');
const loaderText = document.querySelector<HTMLElement>('[data-scene-loader-text]');
const modeToggle = document.querySelector<HTMLButtonElement>('[data-mode-toggle]');
const modeLabel = document.querySelector<HTMLElement>('[data-mode-label]');
const motionToggle = document.querySelector<HTMLButtonElement>('[data-motion-toggle]');
const header = document.querySelector<HTMLElement>('.site-header');
const projectTabs = [...document.querySelectorAll<HTMLButtonElement>('[data-project-tab]')];
const projectPanels = [...document.querySelectorAll<HTMLElement>('[data-project-panel]')];
const hotspotButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-scene-project]')];

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = reducedMotionQuery.matches;
let mode: ExperienceMode = 'text';
let experience: StarweaveExperience | null = null;
let initializing = false;
let paused = false;
let loaderTimer = 0;
let activeProject: ProjectId = 'worknote';

function readStoredMode(): ExperienceMode | null {
  try {
    return localStorage.getItem('starweave-mode') === '3d' ? '3d' : localStorage.getItem('starweave-mode') === 'text' ? 'text' : null;
  } catch {
    return null;
  }
}

function storeMode(nextMode: ExperienceMode) {
  try {
    localStorage.setItem('starweave-mode', nextMode);
  } catch {
    // Storage can be unavailable in private or restricted contexts.
  }
}

function supportsWebGL() {
  try {
    const testCanvas = document.createElement('canvas');
    const context = testCanvas.getContext('webgl2') ?? testCanvas.getContext('webgl');
    if (!context) return false;
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function prefersSaveData() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return Boolean(connection?.saveData);
}

function updateMotionPreference() {
  reducedMotion = reducedMotionQuery.matches;
  root.dataset.motion = reducedMotion ? 'reduced' : 'full';
  experience?.setReducedMotion(reducedMotion);
}

function updateModeUi() {
  root.dataset.experience = mode;
  if (modeToggle) modeToggle.setAttribute('aria-pressed', String(mode === '3d'));
  if (modeLabel) modeLabel.textContent = mode === '3d' ? '文本视图' : '进入 3D';
  updateMotionButton();
}

function updateMotionButton() {
  if (!motionToggle) return;
  motionToggle.textContent = paused ? '恢复动效' : '暂停动效';
  motionToggle.setAttribute('aria-pressed', String(paused));
}

function showLoader(message: string) {
  window.clearTimeout(loaderTimer);
  if (loaderText) loaderText.textContent = message;
  loader?.classList.add('is-loading');
}

function hideLoader(delay = 0) {
  window.clearTimeout(loaderTimer);
  loaderTimer = window.setTimeout(() => loader?.classList.remove('is-loading'), delay);
}

function setMode(nextMode: ExperienceMode, persist = true) {
  if (nextMode === mode) return;
  if (nextMode === 'text') {
    experience?.dispose();
    experience = null;
    mode = 'text';
    paused = false;
    updateModeUi();
    if (persist) storeMode('text');
    return;
  }

  if (!canvas || !supportsWebGL()) {
    showLoader('当前环境不支持 WebGL，已保留完整文本模式。');
    hideLoader(4500);
    return;
  }

  mode = '3d';
  updateModeUi();
  if (persist) storeMode('3d');
  void initializeExperience();
}

function selectProject(project: ProjectId) {
  activeProject = project;
  for (const tab of projectTabs) {
    const selected = tab.dataset.projectTab === project;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
  for (const panel of projectPanels) {
    panel.classList.toggle('is-active', panel.dataset.projectPanel === project);
  }
  for (const hotspot of hotspotButtons) {
    hotspot.classList.toggle('is-active', hotspot.dataset.sceneProject === project);
  }
  experience?.setProject(project);
}

function scrollProgress() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  return scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
}

async function initializeExperience() {
  if (!canvas || experience || initializing) return;
  initializing = true;
  showLoader(heroModelLoadingMessage());
  try {
    const module = await import('./experience/StarweaveExperience');
    experience = new module.StarweaveExperience(canvas, {
      reducedMotion,
      onProjectSelect: selectProject,
    });
    for (const hotspot of hotspotButtons) {
      const project = hotspot.dataset.sceneProject as ProjectId | undefined;
      if (project) experience.registerHotspot(project, hotspot);
    }
    experience.setProject(activeProject);
    experience.setScrollProgress(scrollProgress());
    await experience.loadConfiguredHeroModel((ratio) => {
      if (loaderText) loaderText.textContent = `正在织入模型 · ${Math.round(ratio * 100)}%`;
    });
    experience.start();
    hideLoader(350);
  } catch (error) {
    experience?.dispose();
    experience = null;
    mode = 'text';
    paused = false;
    updateModeUi();
    storeMode('text');
    showLoader('3D 场景未能加载，已切换到完整文本模式。');
    hideLoader(5000);
    console.error('[starweave] Unable to initialise the 3D experience.', error);
  } finally {
    initializing = false;
  }
}

function heroModelLoadingMessage() {
  return '正在编织星图…';
}

function updateActiveStation(station: string) {
  for (const link of document.querySelectorAll<HTMLElement>('[data-nav-link]')) {
    link.classList.toggle('is-active', link.dataset.navLink === station);
  }
  for (const link of document.querySelectorAll<HTMLElement>('[data-rail-link]')) {
    link.classList.toggle('is-active', link.dataset.railLink === station);
  }
}

updateMotionPreference();
updateModeUi();
selectProject(activeProject);

for (const tab of projectTabs) {
  tab.addEventListener('click', () => selectProject(tab.dataset.projectTab as ProjectId));
  tab.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const index = projectTabs.indexOf(tab);
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const next = projectTabs[(index + direction + projectTabs.length) % projectTabs.length];
    next?.focus();
    selectProject(next.dataset.projectTab as ProjectId);
  });
}

for (const hotspot of hotspotButtons) {
  hotspot.addEventListener('click', () => selectProject(hotspot.dataset.sceneProject as ProjectId));
}

modeToggle?.addEventListener('click', () => {
  setMode(mode === '3d' ? 'text' : '3d');
});

motionToggle?.addEventListener('click', () => {
  paused = !paused;
  experience?.setPaused(paused);
  updateMotionButton();
});

document.querySelector('[data-model-rotate="left"]')?.addEventListener('click', () => experience?.rotateModel(-0.35));
document.querySelector('[data-model-rotate="right"]')?.addEventListener('click', () => experience?.rotateModel(0.35));
document.querySelector('[data-model-reset]')?.addEventListener('click', () => {
  experience?.resetModel();
  paused = false;
  experience?.setPaused(false);
  updateMotionButton();
});

window.addEventListener('scroll', () => {
  experience?.setScrollProgress(scrollProgress());
  header?.classList.toggle('is-scrolled', window.scrollY > 24);
}, { passive: true });

const stationObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) updateActiveStation((entry.target as HTMLElement).dataset.station ?? 'hero');
  }
}, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
for (const section of document.querySelectorAll<HTMLElement>('[data-station]')) stationObserver.observe(section);

reducedMotionQuery.addEventListener('change', updateMotionPreference);

const storedMode = readStoredMode();
if (storedMode === 'text' || prefersSaveData() || !supportsWebGL()) {
  mode = 'text';
  updateModeUi();
} else {
  setMode('3d', false);
}
