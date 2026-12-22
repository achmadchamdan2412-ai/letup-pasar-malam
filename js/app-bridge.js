(function () {
  'use strict';

  const cap = window.Capacitor || null;
  const isNative = Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  const plugins = (cap && cap.Plugins) || {};

  /* ---------- Toast Ringan ---------- */
  let toastEl = null;
  let toastTimer = 0;

  function showToast(msg, duration = 2200) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'app-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), duration);
  }

  /* ---------- PWA Install Prompt ---------- */
  let deferredInstallPrompt = null;

  function syncInstallButton() {
    const btn = document.getElementById('mInstall');
    if (!btn) return;
    if (isNative || !deferredInstallPrompt) {
      btn.hidden = true;
      return;
    }
    btn.hidden = false;
    btn.onclick = async () => {
      if (!deferredInstallPrompt) return;
      const promptEv = deferredInstallPrompt;
      deferredInstallPrompt = null;
      btn.hidden = true;
      try {
        await promptEv.prompt();
        const choice = await promptEv.userChoice;
        if (choice && choice.outcome === 'accepted') {
          showToast('Aplikasi dipasang!');
        }
      } catch (e) {}
    };
  }

  window.LPM_ON_HOME = syncInstallButton;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    syncInstallButton();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    syncInstallButton();
    showToast('Letup Pasar Malam siap dimainkan offline!');
  });

  /* ---------- Service Worker (Web / PWA saja; di native aset sudah lokal) ---------- */
  if (!isNative && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              nw.postMessage({ type: 'SKIP_WAITING' });
              showToast('Pembaruan aplikasi siap — muat ulang untuk menerapkan.', 3500);
            }
          });
        });
      }).catch(() => {});
    });
  }

  /* ---------- Lifecycle Audio saat Pindah Aplikasi / Tab ---------- */
  document.addEventListener('visibilitychange', () => {
    const app = window.LPM_APP;
    if (!app) return;
    if (document.hidden) {
      app.suspendAudio();
    } else {
      app.resumeAudio();
    }
  });

  /* ---------- Integrasi Native Capacitor (Android) ---------- */
  if (isNative) {
    // Atur Status Bar gelap serasi dengan tema pasar malam
    if (plugins.StatusBar) {
      try {
        plugins.StatusBar.setStyle({ style: 'DARK' }).catch(() => {});
        plugins.StatusBar.setBackgroundColor({ color: '#0b1330' }).catch(() => {});
      } catch (e) {}
    }

    // Sembunyikan splash native setelah DOM siap (biarkan splash chambaqed tampil mulus)
    if (plugins.SplashScreen) {
      try {
        plugins.SplashScreen.hide().catch(() => {});
      } catch (e) {}
    }

    // Tangani tombol Back fisik/gestur Android & appStateChange
    if (plugins.App) {
      let lastBackAt = 0;

      plugins.App.addListener('backButton', () => {
        const app = window.LPM_APP;
        if (app && app.handleBack()) {
          return;
        }
        const now = Date.now();
        if (now - lastBackAt < 2000) {
          plugins.App.exitApp();
        } else {
          lastBackAt = now;
          showToast('Tekan sekali lagi untuk keluar', 2000);
        }
      });

      plugins.App.addListener('appStateChange', ({ isActive }) => {
        const app = window.LPM_APP;
        if (!app) return;
        if (!isActive) {
          app.pauseIfPlaying();
          app.suspendAudio();
        } else {
          app.resumeAudio();
        }
      });
    }
  }

  // Pastikan tombol install disinkronkan jika menu home sudah terender sebelum script ini selesai
  syncInstallButton();
})();
