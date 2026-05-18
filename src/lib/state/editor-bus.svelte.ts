const _state = $state<{ pending: string | null }>({ pending: null });

export const editorBus = {
  get pending() { return _state.pending; },
  insert(text: string) { _state.pending = text; },
  consume(): string | null {
    const t = _state.pending;
    _state.pending = null;
    return t;
  },
};
