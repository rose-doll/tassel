const mediaTypes = { 'a.mp4': 'video/mp4', 'b.mp4': 'video/mp4', 'song.m4a': 'audio/mp4', 'art.png': 'image/png' };
const originalClick = HTMLInputElement.prototype.click;
globalThis.nextFiles = [];
globalThis.wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

HTMLInputElement.prototype.click = async function click() {
  if (this.type !== 'file') { originalClick.call(this); return; }
  const transfer = new DataTransfer();
  for (const name of globalThis.nextFiles) {
    const blob = await (await fetch(`/tests/media/${name}`)).blob();
    transfer.items.add(new File([blob], name, { type: mediaTypes[name] }));
  }
  this.files = transfer.files;
  this.dispatchEvent(new Event('change'));
};

globalThis.tap = (label) => {
  const target = [...document.querySelectorAll('button, a')]
    .find((node) => node.offsetParent && (node.textContent.trim() === label || node.getAttribute('aria-label') === label));
  if (!target) throw new Error(`Nothing to tap called ${label}`);
  target.click();
};

globalThis.until = async (check, limit = 20000) => {
  const start = performance.now();
  while (!check()) {
    if (performance.now() - start > limit) throw new Error('Timed out waiting');
    await globalThis.wait(80);
  }
};
globalThis.clock = () => document.querySelector('.clock').textContent;

const style = document.createElement('style');
style.textContent = '*,*::before,*::after,::backdrop{forced-color-adjust:none!important}';
document.head.append(style);

globalThis.pickFiles = (label, files) => {
  const { click } = HTMLInputElement.prototype;
  HTMLInputElement.prototype.click = function once() {
    HTMLInputElement.prototype.click = click;
    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    this.files = transfer.files;
    this.dispatchEvent(new Event('change'));
  };
  globalThis.tap(label);
};
