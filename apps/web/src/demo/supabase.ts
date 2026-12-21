/** Remplace `lib/supabase.ts` quand l'application est construite en mode démo (vite.config.ts). */
import { exposeControls, notifyParent, personaFromFrame } from './bridge';
import { createDemoClient } from './client';
import { seedWorld } from './seed';
import { loadWorld, saveWorld } from './world';

const persona = personaFromFrame(window.name);
const world = loadWorld(persona) ?? seedWorld(persona);
saveWorld(world);
exposeControls(world);

export const supabase = createDemoClient({
  world: () => world,
  save: () => saveWorld(world),
  notify: notifyParent,
});
