import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

if (Capacitor.isNativePlatform()) {
  App.addListener('backButton', ({ canGoBack }) => {
    const search = document.getElementById('sr');
    if (search && !search.hidden) {
      const closeSearch = search.querySelector('.sr-close');
      if (closeSearch) closeSearch.click();
      return;
    }

    const dossier = document.getElementById('dossier');
    if (dossier && !dossier.hidden) {
      // The libraries already map dossier open/close to browser history.
      window.history.back();
      return;
    }

    if (canGoBack) {
      window.history.back();
      return;
    }

    App.exitApp();
  }).catch((error) => {
    console.warn('Android back-button handler could not be registered.', error);
  });
}
