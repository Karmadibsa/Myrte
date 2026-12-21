/** Lien entre la démo (dans un cadre) et la maquette qui l'affiche, sur la même origine. */
import { setThemePreference, type WebTheme } from '../app/useWebTheme';
import { openQuestionnaire, type DemoQuestionnaire } from './handlers-account';
import type { Args } from './rpc';
import { DEMO_PERSONAS, saveWorld, type DemoPersona, type World } from './world';

/** Nom donné au cadre par la maquette : `myrte-demo:axel`. Il survit à chaque rechargement. */
const FRAME_NAME = /^myrte-demo:(\w+)$/;

export function personaFromFrame(name: string): DemoPersona {
  const asked = FRAME_NAME.exec(name)?.[1];
  return DEMO_PERSONAS.find((persona) => persona === asked) ?? 'axel';
}

export type DemoMessage = { source: 'myrte-demo'; name: string; args: Args };

export function notifyParent(name: string, args: Args): void {
  if (window.parent === window) return;
  const message: DemoMessage = { source: 'myrte-demo', name, args };
  window.parent.postMessage(message, window.location.origin);
}

export type DemoControls = {
  /** Rend un questionnaire disponible, puis l'ouvre. */
  questionnaire: (key: DemoQuestionnaire) => void;
  theme: (theme: WebTheme) => void;
};
declare global {
  interface Window {
    myrteDemo?: DemoControls;
  }
}

export function exposeControls(world: World): void {
  window.myrteDemo = {
    questionnaire: (key) => {
      openQuestionnaire(world, key);
      saveWorld(world);
      window.location.assign(`${import.meta.env.BASE_URL}etude/questionnaire`);
    },
    theme: setThemePreference,
  };
}
