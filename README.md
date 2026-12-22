# Letup Pasar Malam — Aplikasi Web (PWA) & Android (Capacitor)

Proyek ini mengubah game HTML5 **Letup Pasar Malam** menjadi aplikasi siap pakai untuk:
1. **PWA (Progressive Web App)** — dapat di-install langsung dari browser HP/PC dan dimainkan **100% offline** (untuk mode Arkade, Endless Roguelike, dan Turnamen vs AI).
2. **Aplikasi Android (Capacitor)** — siap dibuka di Android Studio untuk di-build menjadi file `.apk` atau `.aab` (Play Store).

---

## Struktur Proyek

```text
letup-pasar-malam/
├── capacitor.config.json     # Konfigurasi aplikasi Android (App ID, SplashScreen, StatusBar)
├── package.json              # Dependensi Capacitor & skrip build
├── resources/                # Master ikon & splash screen untuk generator aset Android
├── android/                  # Proyek Android native (siap dibuka di Android Studio)
└── www/                      # Web root utama (digunakan oleh PWA dan Capacitor)
    ├── index.html            # Halaman utama (meta PWA, viewport safe-area, ikon)
    ├── manifest.json         # Manifest PWA (mode standalone, ikon, warna tema)
    ├── sw.js                 # Service Worker (cache semua aset lokal untuk mode offline)
    ├── css/
    │   ├── fonts.css         # @font-face lokal (Lilita One & Nunito, jalan tanpa internet)
    │   └── style.css         # Stylesheet game + penyesuaian mobile/app
    ├── js/
    │   ├── bgfx.js           # Latar langit pasar malam & splash screen
    │   ├── game.js           # Logika utama game + hook tombol Back & audio lifecycle
    │   └── app-bridge.js     # Integrasi PWA (SW + tombol Pasang Aplikasi) & Capacitor Native
    ├── vendor/
    │   └── peerjs.min.js     # PeerJS lokal untuk fitur Multiplayer
    ├── fonts/                # File font .woff2 lokal
    ├── assets/
    │   └── home-bg.jpg       # Gambar latar beranda desktop (dipisah dari base64)
    └── icons/                # Ikon aplikasi (SVG, PNG 192/512, maskable, Apple Touch Icon)
```

---

## Fitur Siap Aplikasi yang Sudah Ditambahkan

- **Offline-First**: Font (`Lilita One`, `Nunito`), `peerjs.min.js`, dan gambar latar sudah dibundel lokal serta di-precache oleh `sw.js`.
- **Tombol Pasang Aplikasi (PWA)**: Otomatis muncul di menu Beranda pada browser yang mendukung instalasi PWA.
- **Tombol Back Android**:
  - Saat bermain → menjeda permainan (atau menutup menu jeda).
  - Di sub-menu (Pilih Level, Karakter, Cadangan, Multiplayer) → kembali ke Beranda.
  - Di Beranda → tekan 2x dalam 2 detik untuk keluar aplikasi.
- **Manajemen Audio & Lifecycle**: Musik dan efek suara otomatis berhenti saat aplikasi berpindah ke latar belakang (background) dan aktif kembali saat dibuka.
- **Tampilan Native**: Status bar gelap serasi tema `#0b1330`, splash screen native, ikon adaptif Android, `overscroll-behavior: none`, dan dukungan notch/safe-area.

---

## 1. Menjalankan & Memasang sebagai PWA

### Lewat Laragon (lokal)
Buka langsung di browser:
- `http://localhost/letup-pasar-malam/www/`

### Lewat Node.js
```bash
npm run dev
```
Lalu buka `http://localhost:3000`.

### Deploy Online (agar bisa di-install dari HP mana saja)
- **GitHub Pages (Otomatis)**: Proyek sudah dilengkapi workflow `.github/workflows/deploy-pages.yml`. Setiap kali `git push` ke branch `main`, folder `www/` otomatis ter-deploy ke GitHub Pages (aktifkan *Settings → Pages → Source: GitHub Actions* di repo GitHub Anda).
- **Hosting statis lain**: Upload isi folder `www/` ke **Netlify**, **Vercel**, atau **Cloudflare Pages**.
- Setelah dibuka di browser:
  - **Android Chrome**: ketuk tombol **Pasang Aplikasi** di Beranda game atau menu browser → *Install app / Tambahkan ke Layar Utama*.
  - **iOS Safari**: ketuk tombol *Share* → *Add to Home Screen*.
  - Aplikasi PWA otomatis memeriksa pembaruan dan me-reload ke versi terbaru saat kembali ke menu/beranda (naikkan `CACHE_NAME` di `www/sw.js` setiap kali merilis update).

---

## 2. Build APK Android (via Capacitor & Android Studio)

Folder `android/` sudah disiapkan dengan konfigurasi, ikon launcher, splash screen, dan plugin native (`@capacitor/app`, `@capacitor/status-bar`, `@capacitor/splash-screen`).

### Prasyarat
- **Android Studio** (termasuk Android SDK & Java JDK 17/21 bawaan Android Studio).

### Langkah Build APK
1. Setiap kali ada perubahan di folder `www/`, sinkronkan ke proyek Android:
   ```bash
   npm run cap:sync
   ```
2. Buka proyek Android di Android Studio:
   ```bash
   npm run cap:android
   ```
   *(atau buka langsung folder `C:\laragon\www\letup-pasar-malam\android` dari Android Studio)*
3. Tunggu Gradle Sync selesai, lalu pilih menu:
   - **Build → Build Bundle(s) / APK(s) → Build APK(s)** untuk APK uji coba.
   - **Build → Generate Signed Bundle / APK...** untuk rilis / Google Play Store.

> **Catatan App ID**: Saat ini App ID disetel ke `id.chambaqed.letuppasarmalam` di `capacitor.config.json`. Ubah sesuai kebutuhan sebelum rilis ke Play Store.

---

## Catatan Multiplayer

Mode **Multiplayer** membutuhkan koneksi internet (menggunakan WebRTC / PeerJS). Semua mode lainnya (**Arkade 20 Level**, **Endless - Roguelike**, dan **Turnamen vs AI**) dapat dimainkan sepenuhnya tanpa internet.
