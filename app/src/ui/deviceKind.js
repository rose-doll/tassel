export const isApple = () => 'standalone' in navigator || /iPhone|iPad|iPod/.test(navigator.userAgent);
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches;
