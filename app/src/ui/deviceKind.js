export const isApple = () => 'standalone' in navigator || /iPhone|iPad|iPod/.test(navigator.userAgent);
export const isAppleTouch = () => isApple() && navigator.maxTouchPoints > 0;
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches;
