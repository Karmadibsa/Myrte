/**
 * À importer avant tout le reste de la démo.
 *
 * La démo est servie sur le même domaine que la vraie application (`/demo-app/` et `/app/`).
 * Sans cloison, effacer les données locales de la démo effacerait celles d'une vraie personne.
 * Chaque nom de stockage de cette page reçoit donc un préfixe que la vraie application ignore.
 */
export const DEMO_PREFIX = 'myrte-demo:';

const own = (name: string) => (name.startsWith(DEMO_PREFIX) ? name : DEMO_PREFIX + name);

function isolateWebStorage() {
  // Les méthodes d'origine sont toujours rappelées avec leur objet (`call`).
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { getItem, setItem, removeItem, key } = Storage.prototype;
  Storage.prototype.getItem = function (name: string) {
    return getItem.call(this, own(name));
  };
  Storage.prototype.setItem = function (name: string, value: string) {
    setItem.call(this, own(name), value);
  };
  Storage.prototype.removeItem = function (name: string) {
    removeItem.call(this, own(name));
  };
  Storage.prototype.clear = function () {
    const names = Array.from({ length: this.length }, (_, index) => key.call(this, index));
    for (const name of names) if (name?.startsWith(DEMO_PREFIX)) removeItem.call(this, name);
  };
}

function isolateDatabases() {
  if (typeof IDBFactory === 'undefined') return;
  // Les méthodes d'origine sont toujours rappelées avec leur objet (`call`).
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { open, deleteDatabase } = IDBFactory.prototype;
  IDBFactory.prototype.open = function (name: string, version?: number) {
    return version === undefined ? open.call(this, own(name)) : open.call(this, own(name), version);
  };
  IDBFactory.prototype.deleteDatabase = function (name: string) {
    return deleteDatabase.call(this, own(name));
  };
}

function isolateChannels() {
  if (typeof BroadcastChannel === 'undefined') return;
  const Native = BroadcastChannel;
  globalThis.BroadcastChannel = class extends Native {
    constructor(name: string) {
      super(own(name));
    }
  };
}

/** Un téléphone de test ouvre la démo dans un navigateur : l'écran d'installation n'a pas lieu d'être. */
function skipInstallScreen() {
  Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
}

/** En http sur le réseau local (téléphone de test), `crypto.randomUUID` n'existe pas. */
function ensureRandomUuid() {
  if (typeof crypto.randomUUID === 'function') return;
  Object.defineProperty(crypto, 'randomUUID', {
    configurable: true,
    value: () => {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6]! & 0x0f) | 0x40;
      bytes[8] = (bytes[8]! & 0x3f) | 0x80;
      const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    },
  });
}

isolateWebStorage();
isolateDatabases();
isolateChannels();
skipInstallScreen();
ensureRandomUuid();
