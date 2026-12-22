import { getCirclePhotos } from '@myrte/database';
import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';

type Photos = ReadonlyMap<string, string>;
const NONE: Photos = new Map();
const FRESH_MS = 60_000;

// En mémoire seulement, et pour un seul compte : rien ne reste après une déconnexion.
let cache: { owner: string; at: number; photos: Promise<Photos> } | null = null;

async function read(): Promise<Photos> {
  const { data, error } = await getCirclePhotos(supabase);
  if (error) throw error;
  const rows = (data ?? []) as { user_id: string; image_webp: string }[];
  return new Map(rows.map((row) => [row.user_id, `data:image/webp;base64,${row.image_webp}`]));
}

export function forgetCirclePhotos(): void {
  cache = null;
}

/** Photos de profil visibles par ce compte. Sans photo ou en cas d'échec, on montre l'initiale. */
export function useCirclePhotos(): Photos {
  const { user } = useAuth();
  const owner = user?.id ?? null;
  const [state, setState] = useState<{ owner: string | null; photos: Photos }>({
    owner: null,
    photos: NONE,
  });
  useEffect(() => {
    if (!owner) return forgetCirclePhotos();
    let alive = true;
    if (cache?.owner !== owner || Date.now() - cache.at > FRESH_MS)
      cache = { owner, at: Date.now(), photos: read() };
    cache.photos
      .then((photos) => {
        if (alive) setState({ owner, photos });
      })
      .catch(forgetCirclePhotos);
    return () => {
      alive = false;
    };
  }, [owner]);
  return state.owner === owner ? state.photos : NONE;
}
