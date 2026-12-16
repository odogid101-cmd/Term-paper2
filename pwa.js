/* Monkey Scout PWA: install is initiated only from Settings > Get App. */
(() => {
  let deferredInstallPrompt = null;
  const statusText = () => document.getElementById("getAppStatus");
  const isStandalone = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  function updateInstallStatus(message) {
    const el = statusText();
    if (el) el.textContent = message;
  }

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" })
        .catch(error => console.warn("Monkey Scout service worker registration failed:", error));
    }, { once: true });
  }

  if (isStandalone()) updateInstallStatus("Monkey Scout is already installed on this device");

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredInstallPrompt = event;
    if (!isStandalone()) updateInstallStatus("Ready to install Monkey Scout on this device");
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    updateInstallStatus("Monkey Scout is installed on this device");
  });

  window.msInstallApp = async function () {
    if (isStandalone()) {
      updateInstallStatus("Monkey Scout is already installed on this device");
      return;
    }
    if (deferredInstallPrompt) {
      const promptEvent = deferredInstallPrompt;
      deferredInstallPrompt = null;
      promptEvent.prompt();
      const choice = await promptEvent.userChoice.catch(() => null);
      if (choice && choice.outcome === "accepted") {
        updateInstallStatus("Installing Monkey Scout…");
      } else {
        updateInstallStatus("Installation was cancelled. You can try again here.");
      }
      return;
    }

    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const help = isIOS
      ? "To install Monkey Scout on iPhone/iPad, tap Share in Safari, then choose Add to Home Screen."
      : "If Chrome does not show the install prompt yet, open the browser menu (⋮) and choose Install app or Add to Home screen. If that option is missing, reload the website and try again.";
    updateInstallStatus("Use your browser menu to install Monkey Scout");
    window.alert(help);
  };
})();
