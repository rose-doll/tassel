export function waysToKeep({ canShare, onApple, installed }) {
  if (!canShare) return ['download'];
  if (!onApple) return ['download', 'share'];
  return installed ? ['share'] : ['share', 'download'];
}
