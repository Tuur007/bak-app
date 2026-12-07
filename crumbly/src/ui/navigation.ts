// Terug, ook als er geen geschiedenis is (na een vernieuwing of een melding opent een scherm als eerste), en de pagina na het
// verlaten van een invoerveld terugzetten bovenaan: iOS (vooral de beginschermapp) schuift de pagina omhoog zodra je een veld
// aantikt en zet ze daarna niet altijd terug, waardoor knoppen op de verkeerde plek reageren of buiten beeld staan.
import { useRouter, type Href } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Platform } from 'react-native';

/** Eén stap terug, of naar `fallback` als er niets is om naar terug te gaan. */
export function useSafeBack(fallback: string): () => void {
  const router = useRouter();
  return useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace(fallback as Href);
  }, [router, fallback]);
}

export function useWebViewportReset(): void {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const reset = (): void => {
      const active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return; // de cursor staat nog in een veld
      // De pagina zelf hoort nooit te scrollen: de schermen scrollen in hun eigen vak.
      if (window.scrollY !== 0 || window.scrollX !== 0) window.scrollTo(0, 0);
      const root = document.scrollingElement;
      if (root && root.scrollTop !== 0) root.scrollTop = 0;
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = (): void => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(reset, 150);
    };
    window.addEventListener('focusout', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.visualViewport?.addEventListener('resize', schedule);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('focusout', schedule);
    window.removeEventListener('scroll', schedule);
      window.visualViewport?.removeEventListener('resize', schedule);
    };
  }, []);
}
