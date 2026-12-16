/* Monkey Scout PWA — install banner + platform guidance */
(() => {
  const DISMISS_KEY = "ms_install_banner_dismissed_v1";
  const DISMISS_DAYS = 14;

  function isDismissed() {
    try {
      const raw = localStorage.getItem(DISMISS_KEY);
      if (!raw) return false;
      const ts = Number(raw);
      if (!ts) return false;
      return Date.now() - ts < DISMISS_DAYS * 24 * 60 * 60 * 1000;
    } catch (_) {
      return false;
    }
  }

  function dismissBanner() {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch (_) {}
    document.getElementById("ms-install-banner")?.remove();
  }

  function detectPlatform() {
    const ua = navigator.userAgent || "";
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    const isDesktop = !isIOS && !isAndroid;
    return { isIOS, isAndroid, isDesktop };
  }

  function canNativeInstall() {
    return "BeforeInstallPromptEvent" in window || !!window.__msDeferredPrompt;
  }

  // --- Service worker ---
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" })
        .catch(err => console.warn("Monkey Scout SW:", err));
    });
  }

  // Capture install prompt (Chrome / Edge / Android)
  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    window.__msDeferredPrompt = e;
    showBanner();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    window.__msDeferredPrompt = null;
    dismissBanner();
    document.getElementById("ms-pwa-install")?.remove();
  });

  // --- Top banner ---
  function showBanner(force) {
    if (!force && isDismissed()) return;
    if (document.getElementById("ms-install-banner")) return;
    if (window.matchMedia("(display-mode: standalone)").matches) return; // already installed

    const { isIOS, isAndroid, isDesktop } = detectPlatform();
    const banner = document.createElement("div");
    banner.id = "ms-install-banner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Install Monkey Scout");
    banner.innerHTML = `
      <style>
        #ms-install-banner{
          position:fixed;top:0;left:0;right:0;z-index:2147483646;
          display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;
          padding:10px 14px;background:linear-gradient(135deg,#0c8b5a,#075b3d);
          color:#fff;font:600 13px/1.35 system-ui,-apple-system,sans-serif;
          box-shadow:0 8px 24px rgba(0,0,0,.18);
        }
        #ms-install-banner .ms-banner-text{flex:1;min-width:200px;text-align:center}
        #ms-install-banner .ms-banner-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
        #ms-install-banner button,#ms-install-banner a{
          border:0;border-radius:999px;padding:8px 14px;font:700 12px system-ui;cursor:pointer;
          text-decoration:none;display:inline-flex;align-items:center;gap:6px;
        }
        #ms-install-banner .ms-primary{background:#fff;color:#075b3d}
        #ms-install-banner .ms-ghost{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.45)}
        #ms-install-banner .ms-close{
          position:absolute;right:10px;top:50%;transform:translateY(-50%);
          width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.15);
          color:#fff;font-size:18px;line-height:1;display:grid;place-items:center;
        }
        @media(max-width:520px){
          #ms-install-banner{padding-right:42px}
          #ms-install-banner .ms-close{top:10px;transform:none}
        }
      </style>
      <div class="ms-banner-text">Download the Monkey Scout app for faster loading and offline access.</div>
      <div class="ms-banner-actions">
        <button type="button" class="ms-primary" id="msBannerInstall">Install now</button>
        <a class="ms-ghost" href="settings.html#install-app">See options</a>
      </div>
      <button type="button" class="ms-close" id="msBannerClose" aria-label="Dismiss">×</button>
    `;
    document.body.appendChild(banner);
    document.getElementById("msBannerClose").onclick = () => dismissBanner();
    document.getElementById("msBannerInstall").onclick = () => openInstallFlow();
  }

  async function openInstallFlow() {
    // Prefer native prompt when available
    const promptEvent = deferredPrompt || window.__msDeferredPrompt;
    if (promptEvent) {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice.catch(() => null);
      deferredPrompt = null;
      window.__msDeferredPrompt = null;
      if (choice && choice.outcome === "accepted") dismissBanner();
      return;
    }
    // Otherwise open platform guide (settings or modal)
    openPlatformGuide();
  }

  function openPlatformGuide() {
    // Prefer settings page section when available
    if (location.pathname.toLowerCase().includes("settings")) {
      document.getElementById("installAppSection")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    // Lightweight modal with Android / iOS / Laptop choices
    if (document.getElementById("ms-install-modal")) return;
    const { isIOS, isAndroid, isDesktop } = detectPlatform();
    const modal = document.createElement("div");
    modal.id = "ms-install-modal";
    modal.innerHTML = `
      <style>
        #ms-install-modal{position:fixed;inset:0;z-index:2147483647;background:rgba(7,20,14,.55);
          display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px)}
        #ms-install-modal .box{background:#fff;border-radius:18px;max-width:400px;width:100%;padding:22px;
          box-shadow:0 24px 60px rgba(0,0,0,.25);color:#14251d;font:14px/1.5 system-ui}
        #ms-install-modal h3{margin:0 0 6px;font-size:18px}
        #ms-install-modal p{margin:0 0 14px;color:#5d6e64;font-size:13px}
        #ms-install-modal .opt{display:block;width:100%;text-align:left;border:1px solid #dce7e0;
          border-radius:12px;padding:12px 14px;margin:0 0 8px;background:#f8fbf9;cursor:pointer;font:600 13px system-ui}
        #ms-install-modal .opt:hover{border-color:#0c8b5a;background:#eef8f2}
        #ms-install-modal .opt small{display:block;font-weight:500;color:#64756c;margin-top:3px}
        #ms-install-modal .close{width:100%;margin-top:8px;border:0;background:#eef5f0;border-radius:10px;
          padding:11px;font:700 13px system-ui;cursor:pointer;color:#234b37}
      </style>
      <div class="box" role="dialog" aria-modal="true">
        <h3>Install Monkey Scout</h3>
        <p>Pick your device. Installation is free and keeps your workspace ready offline.</p>
        <button type="button" class="opt" data-platform="android">
          Android
          <small>Chrome → menu → Install app / Add to Home screen</small>
        </button>
        <button type="button" class="opt" data-platform="ios">
          iPhone / iPad
          <small>Safari → Share → Add to Home Screen</small>
        </button>
        <button type="button" class="opt" data-platform="desktop">
          Laptop / Desktop
          <small>Chrome or Edge → install icon in address bar, or menu → Install Monkey Scout</small>
        </button>
        <button type="button" class="close" id="msModalClose">Close</button>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector("#msModalClose").onclick = () => modal.remove();
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.remove(); });
    modal.querySelectorAll(".opt").forEach(btn => {
      btn.addEventListener("click", () => {
        const p = btn.dataset.platform;
        modal.remove();
        showPlatformHelp(p);
      });
    });
  }

  function showPlatformHelp(platform) {
    const messages = {
      android: "On Android (Chrome):\n1. Open the browser menu (⋮)\n2. Tap “Install app” or “Add to Home screen”\n3. Confirm — Monkey Scout will appear on your home screen.",
      ios: "On iPhone / iPad (Safari):\n1. Tap the Share button\n2. Scroll and tap “Add to Home Screen”\n3. Tap Add — the app icon will appear on your home screen.",
      desktop: "On laptop / desktop (Chrome or Edge):\n1. Look for the install icon in the address bar, or\n2. Open the browser menu → “Install Monkey Scout”\n3. Confirm. You can also pin it to your taskbar."
    };
    alert(messages[platform] || messages.desktop);
  }

  // Public helper for Settings page
  window.msOpenInstallGuide = openPlatformGuide;
  window.msTryInstallApp = openInstallFlow;

  // Show banner after a short delay if not dismissed (and not already standalone)
  if (!window.matchMedia("(display-mode: standalone)").matches) {
    setTimeout(() => showBanner(false), 1800);
  }
})();
