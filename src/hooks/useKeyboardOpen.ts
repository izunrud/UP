import { useEffect, useState } from 'react';

function isTextInputElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return true;
  if (target.tagName !== 'INPUT') return false;
  const type = (target as HTMLInputElement).type;
  return !['checkbox', 'radio', 'button', 'submit', 'reset', 'file'].includes(
    type
  );
}

export function useKeyboardOpen(): boolean {
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    let focusActive = false;

    const updateState = () => {
      const vv = window.visualViewport;
      const viewportShrunk =
        vv !== null &&
        vv !== undefined &&
        vv.height < window.innerHeight * 0.78;
      setKeyboardOpen(focusActive || viewportShrunk);
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (isTextInputElement(e.target)) {
        focusActive = true;
        updateState();
      }
    };

    const handleFocusOut = () => {
      focusActive = false;
      window.setTimeout(() => {
        if (!isTextInputElement(document.activeElement)) {
          updateState();
        }
      }, 80);
    };

    window.addEventListener('focusin', handleFocusIn);
    window.addEventListener('focusout', handleFocusOut);
    window.visualViewport?.addEventListener('resize', updateState);

    return () => {
      window.removeEventListener('focusin', handleFocusIn);
      window.removeEventListener('focusout', handleFocusOut);
      window.visualViewport?.removeEventListener('resize', updateState);
    };
  }, []);

  return keyboardOpen;
}
