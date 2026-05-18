const _focus = $state({ active: false, wordGoal: 0 });

export const focus = {
  get active() { return _focus.active; },
  get wordGoal() { return _focus.wordGoal; },
  enter() { _focus.active = true; },
  exit() { _focus.active = false; },
  setGoal(n: number) { _focus.wordGoal = n; },
};
