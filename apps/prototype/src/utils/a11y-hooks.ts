import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useTablistKeyDown<T extends string>(
  ids: readonly T[],
  activeId: T,
  onSelect: (id: T) => void,
): (event: ReactKeyboardEvent<HTMLElement>) => void {
  return (event: ReactKeyboardEvent<HTMLElement>): void => {
    if (ids.length === 0) return;
    let nextIndex = -1;
    const currentIndex = Math.max(0, ids.indexOf(activeId));

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % ids.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + ids.length) % ids.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = ids.length - 1;
    } else {
      return;
    }

    const nextId = ids[nextIndex];
    if (nextId === undefined) return;

    event.preventDefault();
    const tablist = event.currentTarget.closest('[role="tablist"]');
    onSelect(nextId);

    if (tablist) {
      window.requestAnimationFrame(() => {
        const tabs = Array.from(tablist.querySelectorAll<HTMLElement>('[role="tab"]'));
        tabs[nextIndex]?.focus();
      });
    }
  };
}

export function useDialogFocusTrap(
  open: boolean,
  containerRef: RefObject<HTMLElement | null>,
  onClose: () => void,
): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previousFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const getFocusable = (): HTMLElement[] => {
      const root = containerRef.current;
      if (!root) return [];
      return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null || el.getClientRects().length > 0,
      );
    };

    window.requestAnimationFrame(() => {
      const root = containerRef.current;
      if (!root) return;
      const items = getFocusable();
      if (items[0]) {
        items[0].focus();
      } else {
        root.focus();
      }
    });

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const root = containerRef.current;
      if (!root) return;
      const items = getFocusable();
      if (items.length === 0) {
        event.preventDefault();
        root.focus();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !root.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !root.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocused?.focus();
    };
  }, [open, containerRef]);
}
