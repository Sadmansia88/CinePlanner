/** A short burst of light wherever the pointer clicks or taps. */
window.addEventListener('pointerdown', (e) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const dot = document.createElement('span');
  dot.className = 'click-glow';
  dot.setAttribute('aria-hidden', 'true');
  dot.style.left = `${e.clientX}px`;
  dot.style.top = `${e.clientY}px`;
  // Open dialogs sit in the top layer, so the light has to be inside them to be seen.
  const host = (e.target as Element).closest?.('dialog') ?? document.body;
  host.appendChild(dot);
  setTimeout(() => dot.remove(), 650);
}, { capture: true, passive: true });
