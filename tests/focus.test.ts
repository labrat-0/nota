import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('focus state', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('starts inactive with no word goal', async () => {
    const { focus } = await import('$lib/state/focus.svelte');
    expect(focus.active).toBe(false);
    expect(focus.wordGoal).toBe(0);
  });

  it('enter() activates focus mode', async () => {
    const { focus } = await import('$lib/state/focus.svelte');
    focus.enter();
    expect(focus.active).toBe(true);
  });

  it('exit() deactivates focus mode', async () => {
    const { focus } = await import('$lib/state/focus.svelte');
    focus.enter();
    focus.exit();
    expect(focus.active).toBe(false);
  });

  it('setGoal() updates wordGoal', async () => {
    const { focus } = await import('$lib/state/focus.svelte');
    focus.setGoal(500);
    expect(focus.wordGoal).toBe(500);
  });

  it('setGoal(0) clears goal', async () => {
    const { focus } = await import('$lib/state/focus.svelte');
    focus.setGoal(500);
    focus.setGoal(0);
    expect(focus.wordGoal).toBe(0);
  });
});
