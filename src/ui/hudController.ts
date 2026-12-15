import { THEMES } from '../config/themes.ts';
import type { SnowLevel, ThemeId } from '../types/world.ts';
import type { ToastController } from './toast.ts';

export interface HudCallbacks {
  onSelectTheme: (themeKey: ThemeId) => void;
  onToggleDroneView: (isDrone: boolean) => void;
  onToggleDayNight: (isDay: boolean) => void;
  onCycleSnow: (snowLevel: SnowLevel) => void;
  onToggleLights: (lightsOn: boolean) => void;
  isMagicActive: () => boolean;
}

export interface HudController {
  isDroneView: () => boolean;
  isDaytime: () => boolean;
  getSnowLevel: () => SnowLevel;
  areLightsOn: () => boolean;
  isMobileViewport: () => boolean;
  isMenuOpen: () => boolean;
  setMenuOpen: (open: boolean) => void;
  updateAccent: (themeKey: ThemeId) => void;
  handleResize: () => void;
}

const SUN_SVG =
  '<circle cx="8" cy="8" r="3"/><path d="M7 1h2v2H7V1zm0 12h2v2H7v-2zM1 7h2v2H1V7zm12 0h2v2h-2V7zM3 3l1.4 1.4-1.4 1.4L1.6 4.4 3 3zm8 8l1.4 1.4-1.4 1.4-1.4-1.4L11 11zM3 13l1.4-1.4 1.4 1.4L4.4 14.4 3 13zm8-8l1.4-1.4 1.4 1.4-1.4 1.4L11 5z"/>';
const MOON_SVG = '<path d="M8 2a6 6 0 106 6 5 5 0 01-6-6z"/>';

const SNOW_LIGHT_SVG =
  '<path d="M8 1v14M1 8h14M3 3l10 10M13 3L3 13M8 1l-1.5 2M8 1l1.5 2M8 15l-1.5-2M8 15l1.5-2M1 8l2-1.5M1 8l2 1.5M15 8l-2-1.5M15 8l-2 1.5" stroke="currentColor" fill="none" stroke-width="1.5" stroke-linecap="square"/>';
const SNOW_HEAVY_SVG =
  '<path d="M8 1v14M1 8h14M3 3l10 10M13 3L3 13M8 1l-1.5 2M8 1l1.5 2M8 15l-1.5-2M8 15l1.5-2M1 8l2-1.5M1 8l2 1.5M15 8l-2-1.5M15 8l-2 1.5M5 1v2M11 1v2M5 13v2M11 13v2M1 5h2M1 11h2M13 5h2M13 11h2" stroke="currentColor" fill="none" stroke-width="1.5" stroke-linecap="square"/>';
const SNOW_OFF_SVG =
  '<path d="M8 2v12M2 8h12" stroke="currentColor" fill="none" stroke-width="1.5" stroke-linecap="square" opacity="0.45"/>';

const LIGHTS_ON_SVG =
  '<path d="M8 1a4 4 0 00-2 7.5V10h4V8.5A4 4 0 008 1zm-2 10h4v1H6v-1zm1 2h2v1H7v-1z"/>';
const LIGHTS_OFF_SVG =
  '<path d="M8 1a4 4 0 00-2 7.5V10h4V8.5A4 4 0 008 1zm-2 10h4v1H6v-1zm1 2h2v1H7v-1z" fill="none" stroke="currentColor" stroke-width="1"/>';

function queryEl<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) {
    throw new Error(`Required HUD element not found: ${selector}`);
  }
  return el;
}

export function createHudController(
  toast: ToastController,
  callbacks: HudCallbacks
): HudController {
  let isDrone = false;
  let day = true;
  let snowLevel: SnowLevel = 0;
  let lightsOn = true;
  let menuOpen = false;
  let isMobile = window.innerWidth <= 800;

  const uiPanel = queryEl<HTMLElement>('#uiPanel');
  const uiToggle = queryEl<HTMLButtonElement>('#uiToggle');
  const camBtn = queryEl<HTMLButtonElement>('#camBtn');
  const modeBtn = queryEl<HTMLButtonElement>('#modeBtn');
  const modeIcon = queryEl<SVGElement>('#modeIcon');
  const modeSub = queryEl<HTMLElement>('#modeBtn .sub');
  const snowBtn = queryEl<HTMLButtonElement>('#snowBtn');
  const snowIcon = queryEl<SVGElement>('#snowIcon');
  const snowSub = queryEl<HTMLElement>('#snowBtn .sub');
  const lightsBtn = queryEl<HTMLButtonElement>('#lightsBtn');
  const lightsIcon = queryEl<SVGElement>('#lightsIcon');
  const infoBtn = queryEl<HTMLButtonElement>('#infoBtn');
  const infoModal = queryEl<HTMLElement>('#infoModal');
  const infoCloseBtn = queryEl<HTMLButtonElement>('#infoCloseBtn');
  const themeCards = Array.from(document.querySelectorAll<HTMLButtonElement>('.theme-card'));

  const setMenuOpen = (open: boolean): void => {
    menuOpen = Boolean(open);
    uiPanel.classList.toggle('open', menuOpen);
    uiToggle.classList.toggle('open', menuOpen);
    uiToggle.textContent = menuOpen ? '✕' : '☰';
    uiToggle.setAttribute('aria-expanded', String(menuOpen));
  };

  const updateAccent = (themeKey: ThemeId): void => {
    const theme = THEMES[themeKey];
    const hex = '#' + theme.accent.toString(16).padStart(6, '0');
    document.documentElement.style.setProperty('--accent', hex);
    document.documentElement.style.setProperty('--accent-soft', `${hex}44`);
    for (const card of themeCards) {
      card.classList.toggle('active', card.dataset.theme === themeKey);
    }
  };

  const openInfoModal = (): void => {
    if (window.innerWidth <= 800) {
      setMenuOpen(false);
    }
    infoModal.classList.add('show');
  };

  const closeInfoModal = (): void => {
    infoModal.classList.remove('show');
  };

  uiToggle.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuOpen(!menuOpen);
  });

  for (const card of themeCards) {
    card.addEventListener('click', (e) => {
      e.stopPropagation();
      const nextTheme = card.dataset.theme as ThemeId | undefined;
      if (!nextTheme || !THEMES[nextTheme]) return;
      updateAccent(nextTheme);
      window.requestAnimationFrame(() => {
        callbacks.onSelectTheme(nextTheme);
      });
    });
  }

  camBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    isDrone = !isDrone;
    camBtn.classList.toggle('active', isDrone);
    callbacks.onToggleDroneView(isDrone);
  });

  modeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    day = !day;
    modeBtn.classList.toggle('active', day);
    if (day) {
      modeIcon.innerHTML = SUN_SVG;
      modeSub.textContent = 'Day';
    } else {
      modeIcon.innerHTML = MOON_SVG;
      modeSub.textContent = 'Night';
    }
    window.requestAnimationFrame(() => {
      callbacks.onToggleDayNight(day);
    });
  });

  snowBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    snowLevel = ((snowLevel + 1) % 3) as SnowLevel;
    snowBtn.classList.toggle('active', snowLevel !== 2);
    const magicActive = callbacks.isMagicActive();

    if (snowLevel === 0) {
      snowSub.textContent = 'Snow';
      snowIcon.innerHTML = SNOW_LIGHT_SVG;
      if (magicActive) {
        toast.show('Snow queued — resumes after magic');
      }
    } else if (snowLevel === 1) {
      snowSub.textContent = 'Heavy';
      snowIcon.innerHTML = SNOW_HEAVY_SVG;
      if (magicActive) {
        toast.show('Heavy snow queued — resumes after magic');
      }
    } else {
      snowSub.textContent = 'Off';
      snowIcon.innerHTML = SNOW_OFF_SVG;
      if (magicActive) {
        toast.show('Snow turned off');
      }
    }

    callbacks.onCycleSnow(snowLevel);
  });

  lightsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    lightsOn = !lightsOn;
    lightsBtn.classList.toggle('active', lightsOn);
    lightsIcon.innerHTML = lightsOn ? LIGHTS_ON_SVG : LIGHTS_OFF_SVG;
    callbacks.onToggleLights(lightsOn);
  });

  infoBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openInfoModal();
  });

  infoCloseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeInfoModal();
  });

  infoModal.addEventListener('click', (e) => {
    if (e.target === infoModal) {
      closeInfoModal();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && infoModal.classList.contains('show')) {
      closeInfoModal();
    }
  });

  const handleResize = (): void => {
    isMobile = window.innerWidth <= 800;
    if (!isMobile && menuOpen) {
      setMenuOpen(false);
    }
  };

  return {
    isDroneView: () => isDrone,
    isDaytime: () => day,
    getSnowLevel: () => snowLevel,
    areLightsOn: () => lightsOn,
    isMobileViewport: () => isMobile,
    isMenuOpen: () => menuOpen,
    setMenuOpen,
    updateAccent,
    handleResize
  };
}
