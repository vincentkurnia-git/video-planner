import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && typeof window.ResizeObserver !== 'undefined') {
  const NativeResizeObserver = window.ResizeObserver;

  class SafeResizeObserver implements ResizeObserver {
    private observer: ResizeObserver;
    private pending = new Map<Element, ResizeObserverEntry>();
    private frameId: number | null = null;

    constructor(callback: ResizeObserverCallback) {
      this.observer = new NativeResizeObserver((entries) => {
        for (const entry of entries) {
          this.pending.set(entry.target, entry);
        }
        if (this.frameId === null) {
          this.frameId = window.requestAnimationFrame(() => {
            this.frameId = null;
            if (this.pending.size === 0) return;
            const batch = Array.from(this.pending.values());
            this.pending.clear();
            callback(batch, this);
          });
        }
      });
    }

    observe(target: Element, options?: ResizeObserverOptions): void {
      this.observer.observe(target, options);
    }

    unobserve(target: Element): void {
      this.pending.delete(target);
      this.observer.unobserve(target);
    }

    disconnect(): void {
      this.pending.clear();
      if (this.frameId !== null) {
        window.cancelAnimationFrame(this.frameId);
        this.frameId = null;
      }
      this.observer.disconnect();
    }
  }

  window.ResizeObserver = SafeResizeObserver;

  window.addEventListener(
    'error',
    (event) => {
      if (
        typeof event.message === 'string' &&
        event.message.includes('ResizeObserver loop')
      ) {
        event.stopImmediatePropagation();
        event.preventDefault();
      }
    },
    true
  );
}

createRoot(document.getElementById('root')!).render(<App />);
