export type ThemeMode = 'light' | 'dark';
export type PersonaId = 'axel' | 'prisca' | 'stephane' | 'new_user' | 'admin';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
