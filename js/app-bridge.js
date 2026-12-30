(function () {
  'use strict';

  const cap = window.Capacitor || null;
  const isNative = Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  const plugins = (cap && cap.Plugins) || {};
  const isStandalone = () =>
    isNative ||
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) ||
    window.navigator.standalone === true;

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

  /* ---------- Auto-Update & Auto-Reload PWA ---------- */
  let pendingReload = false;
  let reloading = false;
  let swReg = null;

  function applyPendingReload() {
    if (!pendingReload || reloading) return;
    const app = window.LPM_APP;
    if (app && app.isBusy && app.isBusy()) return;
    if (app && app.getState && app.getState() === 'play') return;
    reloading = true;
    showToast('Memperbarui ke versi terbaru…', 1500);
    setTimeout(() => location.reload(), 450);
  }

  /* ---------- Panduan Pasang Aplikasi (Fallback saat prompt otomatis belum aktif) ---------- */
  function openInstallGuide() {
    const app = window.LPM_APP;
    if (!app || !app.showMenu) return;

    const proto = location.protocol;
    const host = location.hostname;
    const isLocal = host === 'localhost' || host === '127.0.0.1';
    const isSecure = proto === 'https:' || (proto === 'http:' && isLocal);
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

    let body = '';
    if (proto === 'file:') {
      body = '<p>Game sedang dibuka langsung dari file lokal (<code>file://</code>). Browser membutuhkan server lokal atau HTTPS agar fitur pasang aplikasi (PWA) aktif.</p>' +
        '<p>Buka lewat <b>http://localhost/letup-pasar-malam/www/</b> (nyalakan Laragon atau jalankan <code>npm run dev</code>), atau unggah folder <code>www/</code> ke hosting HTTPS.</p>';
    } else if (!isSecure) {
      body = '<p>Alamat saat ini (<code>' + location.origin + '</code>) belum menggunakan HTTPS atau <code>localhost</code>, sehingga browser memblokir instalasi PWA otomatis.</p>' +
        '<p>Gunakan <b>http://localhost/letup-pasar-malam/www/</b> saat di PC, atau gunakan HTTPS saat online agar tombol pasang langsung muncul.</p>';
    } else if (isIOS) {
      body = '<p>Di Safari iPhone / iPad:</p>' +
        '<p>1. Ketuk tombol <b>Bagikan (Share)</b> di bawah layar.<br>2. Pilih <b>Tambahkan ke Layar Utama (Add to Home Screen)</b>.<br>3. Ketuk <b>Tambah</b>.</p>';
    } else {
      body = '<p>Browser belum menampilkan dialog pasang otomatis (bisa jadi aplikasi sudah terpasang atau browser perlu diakses lewat menu).</p>' +
        '<p><b>Chrome / Edge PC:</b> klik ikon <b>Install</b> di ujung kanan bilah alamat, atau buka menu <b>⋮ → Simpan dan bagikan → Pasang halaman sebagai aplikasi</b>.<br><br>' +
        '<b>Chrome Android:</b> ketuk menu <b>⋮</b> di pojok kanan atas → pilih <b>Pasang aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</p>';
    }

    app.showMenu('<h1>Pasang Aplikasi</h1>' + body + '<button class="main" id="insBack">Kembali</button>');
    const backBtn = document.getElementById('insBack');
    if (backBtn) backBtn.onclick = () => app.home();
  }

  /* ---------- PWA Install Prompt ---------- */
  let deferredInstallPrompt = null;

  function syncInstallButton() {
    if (pendingReload) {
      applyPendingReload();
      return;
    }

    const btn = document.getElementById('mInstall');
    if (!btn) return;

    if (isStandalone()) {
      btn.hidden = true;
      return;
    }

    btn.hidden = false;
    btn.onclick = async () => {
      if (deferredInstallPrompt) {
        const promptEv = deferredInstallPrompt;
        deferredInstallPrompt = null;
        try {
          await promptEv.prompt();
          const choice = await promptEv.userChoice;
          if (choice && choice.outcome === 'accepted') {
            btn.hidden = true;
            showToast('Aplikasi dipasang!');
          }
        } catch (e) {
          openInstallGuide();
        }
      } else {
        openInstallGuide();
      }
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
    const hadController = Boolean(navigator.serviceWorker.controller);

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) return;
      pendingReload = true;
      const app = window.LPM_APP;
      if (app && ((app.isBusy && app.isBusy()) || (app.getState && app.getState() === 'play'))) {
        showToast('Versi baru siap — diterapkan otomatis saat kembali ke menu.', 3200);
      } else {
        applyPendingReload();
      }
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
        swReg = reg;
        reg.update().catch(() => {});
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              nw.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      }).catch(() => {});
    });
  }

  /* ---------- Lifecycle Audio & Cek Update saat Pindah Aplikasi / Tab ---------- */
  document.addEventListener('visibilitychange', () => {
    const app = window.LPM_APP;
    if (document.hidden) {
      if (app) app.suspendAudio();
    } else {
      if (app) app.resumeAudio();
      if (swReg) swReg.update().catch(() => {});
      applyPendingReload();
    }
  });

  /* ---------- Integrasi Native Capacitor (Android) ---------- */
  if (isNative) {
    if (plugins.StatusBar) {
      try {
        plugins.StatusBar.setStyle({ style: 'DARK' }).catch(() => {});
        plugins.StatusBar.setBackgroundColor({ color: '#0b1330' }).catch(() => {});
      } catch (e) {}
    }

    if (plugins.SplashScreen) {
      try {
        plugins.SplashScreen.hide().catch(() => {});
      } catch (e) {}
    }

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

  syncInstallButton();
})();
