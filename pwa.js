/* Monkey Scout PWA setup and device installation helpers. */
(() => {
  "use strict";
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" })
        .catch(error => console.warn("Monkey Scout service worker:", error));
    });
  }

  let installEvent = null;
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installEvent = event;
  });

  window.MSInstallPWA = async function (target) {
    const isIOS = target === "ios" || /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIOS) {
      alert("To install Monkey Scout on your iPhone or iPad:\n\n1. Open monkeyscout.cv in Safari.\n2. Tap the Share button.\n3. Select ‘Add to Home Screen’.\n4. Tap ‘Add’.\n\nMonkey Scout will then appear on your Home Screen like an app.");
      return;
    }

    if (installEvent) {
      try {
        await installEvent.prompt();
        await installEvent.userChoice;
      } catch (error) {
        console.warn("Monkey Scout installation:", error);
      } finally {
        installEvent = null;
      }
      return;
    }

    showInstallNotice("Browser installation is not available from this page right now. In Microsoft Edge, open Settings and more (⋯) → Apps → Install this site as an app. In Chrome, open the ⋮ menu → Cast, save and share → Install page as app. Alternatively, download the Windows installer below.");
  };

  function showInstallNotice(message) {
    let notice = document.getElementById("msInstallNotice");
    if (!notice) {
      notice = document.createElement("div");
      notice.id = "msInstallNotice";
      notice.setAttribute("role", "status");
      notice.style.cssText = "position:fixed;z-index:999999;left:50%;bottom:22px;transform:translateX(-50%);width:min(560px,calc(100% - 32px));padding:15px 17px;border-radius:13px;background:#14251e;color:#fff;box-shadow:0 12px 35px rgba(0,0,0,.25);font:13px/1.55 Arial,sans-serif;";
      document.body.appendChild(notice);
    }
    notice.textContent = message;
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Dismiss";
    close.style.cssText = "display:block;margin:10px 0 0 auto;padding:6px 12px;border:0;border-radius:7px;background:#d9f3e5;color:#075b3d;font-weight:700;cursor:pointer;";
    close.addEventListener("click", () => notice.remove());
    notice.appendChild(close);
  }

  window.addEventListener("appinstalled", () => { installEvent = null; });
})();
