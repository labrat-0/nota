// Shared word / character counting helpers used by Preview, FocusBar,
// and the StatusBar. Keep the rules in one place so the three readouts
// always agree.

export function wordCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function charCount(text: string): number {
  return text.length;
}
