import { afterEach, describe, expect, it, vi } from 'vitest';
import { runSharedElementTransition, runViewTransition } from './view-transition';

class MockHtmlElement {
  style: { viewTransitionName: string } = { viewTransitionName: '' };
  focused = false;
  focus(): void {
    this.focused = true;
  }
}

describe('view-transition utilities', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('executes update directly when document is unavailable (SSR / Node)', () => {
    const update = vi.fn();
    runViewTransition(update);
    expect(update).toHaveBeenCalledTimes(1);

    const sharedUpdate = vi.fn();
    runSharedElementTransition({
      sourceElement: null,
      transitionName: 'myrte-test',
      targetSelector: '#missing',
      update: sharedUpdate,
    });
    expect(sharedUpdate).toHaveBeenCalledTimes(1);
  });

  it('skips startViewTransition and clears nothing when prefers-reduced-motion is active', () => {
    const startViewTransition = vi.fn();
    vi.stubGlobal('HTMLElement', MockHtmlElement);
    const source = new MockHtmlElement();

    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: true }),
    });
    vi.stubGlobal('document', {
      startViewTransition,
      getElementById: () => null,
      querySelector: () => null,
    });

    const update = vi.fn();
    runSharedElementTransition({
      sourceElement: source as unknown as HTMLElement,
      transitionName: 'myrte-participant-card',
      targetSelector: '[data-vt-participant-detail="P01"]',
      update,
    });

    expect(update).toHaveBeenCalledTimes(1);
    expect(startViewTransition).not.toHaveBeenCalled();
    expect(source.style.viewTransitionName).toBe('');
  });

  it('assigns and cleans up viewTransitionName across source and target and restores focus', async () => {
    vi.stubGlobal('HTMLElement', MockHtmlElement);
    const source = new MockHtmlElement();
    const target = new MockHtmlElement();

    let resolveFinished!: () => void;
    const finished = new Promise<void>((resolve) => {
      resolveFinished = resolve;
    });

    let sourceNameDuringCallback = '';
    const startViewTransition = vi.fn((cb: () => void) => {
      sourceNameDuringCallback = source.style.viewTransitionName;
      cb();
      return { finished };
    });

    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: false }),
    });
    vi.stubGlobal('document', {
      startViewTransition,
      getElementById: (id: string) => (id === 'detail-card' ? target : null),
      querySelector: (sel: string) => (sel === '[data-vt-detail="P01"]' ? target : null),
    });

    const update = vi.fn();
    runSharedElementTransition({
      sourceElement: source as unknown as HTMLElement,
      transitionName: 'myrte-participant-card',
      targetSelector: '[data-vt-detail="P01"]',
      update,
      focusTargetId: 'detail-card',
    });

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(sourceNameDuringCallback).toBe('myrte-participant-card');
    expect(update).toHaveBeenCalledTimes(1);
    expect(source.style.viewTransitionName).toBe('');
    expect(target.style.viewTransitionName).toBe('myrte-participant-card');

    resolveFinished();
    await new Promise((r) => setTimeout(r, 0));

    expect(source.style.viewTransitionName).toBe('');
    expect(target.style.viewTransitionName).toBe('');
    expect(target.focused).toBe(true);
  });
});
