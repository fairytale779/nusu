const modal = () => document.getElementById('modal') as HTMLElement;
const body = () => document.getElementById('modal-body') as HTMLElement;

let onCloseFn: (() => void) | null = null;

export function openModal(content: HTMLElement, opts: { dismissable?: boolean; onClose?: () => void } = {}): void {
  const m = modal();
  body().replaceChildren(content);
  m.hidden = false;
  onCloseFn = opts.onClose ?? null;
  m.onclick = (e) => {
    if (opts.dismissable !== false && e.target === m) closeModal();
  };
}

export function closeModal(): void {
  const m = modal();
  if (m.hidden) return;
  m.hidden = true;
  body().replaceChildren();
  const fn = onCloseFn;
  onCloseFn = null;
  fn?.();
}

export function isModalOpen(): boolean {
  return !modal().hidden;
}

let toastTimer = 0;
export function toast(text: string): void {
  const t = document.getElementById('toast') as HTMLElement;
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (t.hidden = true), 1800);
}
