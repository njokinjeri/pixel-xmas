export interface ToastController {
  show: (message: string, durationMs?: number) => void;
}

export function createToastController(toastEl: HTMLElement): ToastController {
  let timeoutId: number | undefined;

  const show = (message: string, durationMs = 2500): void => {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    window.clearTimeout(timeoutId);
    timeoutId = window.setTimeout(() => {
      toastEl.classList.remove('show');
    }, durationMs);
  };

  return { show };
}
