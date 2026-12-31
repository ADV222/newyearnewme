/* Postavke aplikacije. Client ID nije tajna, ali Client secret ovdje nikad ne upisuj. */
window.MOJ_DAN = {
  googleClientId: ''
};
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
