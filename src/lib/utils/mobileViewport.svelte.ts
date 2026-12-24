/** Lebar sempit (potret) atau pendek dengan input sentuh (lanskap iPhone). iPad tetap memakai shell desktop. */
export const MOBILE_MEDIA_QUERY = '(max-width: 700px), (max-height: 500px) and (pointer: coarse)';

function createMobileViewport() {
  const mql =
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(MOBILE_MEDIA_QUERY) : null;
  let isMobile = $state(mql?.matches ?? false);
  mql?.addEventListener('change', (e) => {
    isMobile = e.matches;
  });
  return {
    get isMobile() {
      return isMobile;
    },
  };
}

export const mobileViewport = createMobileViewport();
