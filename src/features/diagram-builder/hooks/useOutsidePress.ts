import { useEffect, useRef, type RefObject } from 'react';

/** Calls `onOutside` when the user presses anywhere out of `refs` while `active`. */
export function useOutsidePress(active: boolean, refs: RefObject<HTMLElement | null>[], onOutside: () => void) {
  const latest = useRef({ refs, onOutside });
  latest.current = { refs, onOutside };

  useEffect(() => {
    if (!active) return;
    const onPress = (e: PointerEvent) => {
      if (!latest.current.refs.some((ref) => ref.current?.contains(e.target as Node))) latest.current.onOutside();
    };
    // Capture phase: the canvas stops some presses before they reach the document.
    document.addEventListener('pointerdown', onPress, true);
    return () => document.removeEventListener('pointerdown', onPress, true);
  }, [active]);
}
