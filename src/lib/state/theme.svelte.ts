const stored = typeof localStorage !== 'undefined'
  ? localStorage.getItem('nota-theme') === 'dark'
  : false;

const _theme = $state({ dark: stored });

export const theme = {
  get dark() { return _theme.dark; },
  toggle() {
    _theme.dark = !_theme.dark;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('nota-theme', _theme.dark ? 'dark' : 'light');
    }
  },
};
