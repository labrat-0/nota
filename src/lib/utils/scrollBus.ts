// Tiny pub/sub bus for editor ↔ preview scroll sync.
// Each side reports its scroll position as a 0..1 ratio; the listener
// applies that ratio to its own scrollable element. A "last source"
// guard breaks the feedback loop so an applied scroll doesn't echo back.

export type ScrollSource = 'editor' | 'preview';

type Listener = (ratio: number, source: ScrollSource) => void;

const listeners = new Set<Listener>();
let lastSource: ScrollSource | null = null;
let unlockTimer: ReturnType<typeof setTimeout> | null = null;

function unlockSoon() {
  if (unlockTimer) clearTimeout(unlockTimer);
  unlockTimer = setTimeout(() => {
    lastSource = null;
    unlockTimer = null;
  }, 80);
}

export const scrollBus = {
  publish(source: ScrollSource, ratio: number) {
    // Suppress if the originating source is the one we just applied to.
    if (lastSource && lastSource !== source) return;
    lastSource = source;
    unlockSoon();
    for (const l of listeners) l(ratio, source);
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
