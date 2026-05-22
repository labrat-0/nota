import { loadString, saveString } from '$lib/utils/storage';

const _theme = $state({ dark: loadString('nota-theme') === 'dark' });

export const theme = {
  get dark() { return _theme.dark; },
  toggle() {
    _theme.dark = !_theme.dark;
    saveString('nota-theme', _theme.dark ? 'dark' : 'light');
  },
};
