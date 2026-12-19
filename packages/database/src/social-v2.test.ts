import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  createComment,
  createPost,
  getFeed,
  inviteToChallenge,
  searchOutings,
  setBingoCell,
  updatePost,
} from './social-v2';

function makeClient() {
  const rpc = vi.fn().mockResolvedValue({ data: null, error: null });
  return { client: { rpc } as unknown as SupabaseClient, rpc };
}

describe('social V2 RPC wrappers', () => {
  it('pages the feed by date', async () => {
    const { client, rpc } = makeClient();
    await getFeed(client, 15, '2027-01-01T00:00:00Z');
    expect(rpc).toHaveBeenCalledWith('get_feed', { p_limit: 15, p_before: '2027-01-01T00:00:00Z' });
  });

  it('creates a friends-only post by default, with an optional photo', async () => {
    const { client, rpc } = makeClient();
    await createPost(client, { body: 'Sortie longue' });
    expect(rpc).toHaveBeenCalledWith('create_post', {
      p_body: 'Sortie longue',
      p_visibility: 'friends',
      p_photo_path: null,
    });
  });

  it('sends null for unchanged post fields', async () => {
    const { client, rpc } = makeClient();
    await updatePost(client, 'p1', { visibility: 'private' });
    expect(rpc).toHaveBeenCalledWith('update_post', {
      p_post_id: 'p1',
      p_body: null,
      p_visibility: 'private',
    });
  });

  it('marks a comment private to the post author', async () => {
    const { client, rpc } = makeClient();
    await createComment(client, { postId: 'p1', body: 'Bravo', privateToPostAuthor: true });
    expect(rpc).toHaveBeenCalledWith('create_comment', {
      p_post_id: 'p1',
      p_body: 'Bravo',
      p_private_to_post_author: true,
    });
  });

  it('searches outings by commune and radius, without any position', async () => {
    const { client, rpc } = makeClient();
    await searchOutings(client, 'luneville', 15);
    expect(rpc).toHaveBeenCalledWith('search_outings', {
      p_commune_id: 'luneville',
      p_radius_km: 15,
    });
  });

  it('invites to a challenge and ticks a bingo cell', async () => {
    const { client, rpc } = makeClient();
    await inviteToChallenge(client, 'c1', 'u1', 2);
    await setBingoCell(client, 'c1', 3, true);
    expect(rpc).toHaveBeenNthCalledWith(1, 'invite_to_challenge', {
      p_challenge_id: 'c1',
      p_user_id: 'u1',
      p_team: 2,
    });
    expect(rpc).toHaveBeenNthCalledWith(2, 'set_bingo_cell', {
      p_challenge_id: 'c1',
      p_cell: 3,
      p_done: true,
    });
  });
});
