/* Monkey Scout PWA installation and service-worker registration. */
(() => {
  "use strict";

  const INSTALL_BUTTON_ID = "ms-settings-install";
  const STATUS_ID = "ms-install-status";
  let deferredInstallPrompt = null;

  const isStandalone = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  const isIOS = () =>
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  function setInstallStatus(message) {
    const status = document.getElementById(STATUS_ID);
    if (status) status.textContent = message;
  }

  function updateInstallButton() {
    const button = document.getElementById(INSTALL_BUTTON_ID);
    if (!button) return;

    if (isStandalone()) {
      button.textContent = "Monkey Scout Is Installed";
      button.disabled = true;
      setInstallStatus("Monkey Scout is already installed on this device. Open it from your Home Screen or app list.");
      return;
    }

    button.disabled = false;
    if (deferredInstallPrompt) {
      button.textContent = "Install Monkey Scout";
      setInstallStatus("Your device is ready to install Monkey Scout.");
    } else if (isIOS()) {
      button.textContent = "How to Install on iPhone";
      setInstallStatus("On iPhone or iPad, open this website in Safari, tap Share, then choose “Add to Home Screen”.");
    } else {
      button.textContent = "Install Instructions";
      setInstallStatus("If the install prompt is not available, open your browser menu and look for “Install app” or “Add to Home Screen”.");
    }
  }

  async function installApp() {
    if (isStandalone()) {
      updateInstallButton();
      return;
    }

    if (deferredInstallPrompt) {
      const promptEvent = deferredInstallPrompt;
      deferredInstallPrompt = null;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice && choice.outcome === "accepted") {
          setInstallStatus("Installation started. Follow your device's confirmation steps.");
        } else {
          setInstallStatus("Installation was cancelled. You can install Monkey Scout later from this setting.");
        }
      } catch (error) {
        console.warn("Monkey Scout install prompt:", error);
        setInstallStatus("The browser could not open the install prompt. Use the browser menu to install the app.");
      }
      updateInstallButton();
      return;
    }

    if (isIOS()) {
      setInstallStatus("To install: open Monkey Scout in Safari → tap the Share icon → select “Add to Home Screen” → tap Add.");
    } else {
      setInstallStatus("Open your browser's menu (usually ⋮ or ⋯) and select “Install app” or “Add to Home Screen”, if available.");
    }
  }

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" })
        .then(registration => {
          // The browser checks for service-worker updates automatically.
          // Avoid forcing an extra network request on every page visit.
          registration.addEventListener("updatefound", () => {
            const worker = registration.installing;
            if (!worker) return;
            worker.addEventListener("statechange", () => {
              if (worker.state === "installed" && navigator.serviceWorker.controller) {
                setInstallStatus("An update is ready. Reload Monkey Scout to use the latest version.");
              }
            });
          });
        })
        .catch(error => console.warn("Monkey Scout service worker:", error));
    });
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredInstallPrompt = event;
    updateInstallButton();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    updateInstallButton();
    setInstallStatus("Monkey Scout has been installed successfully.");
  });

  document.addEventListener("DOMContentLoaded", () => {
    const button = document.getElementById(INSTALL_BUTTON_ID);
    if (button) button.addEventListener("click", installApp);
    updateInstallButton();
  });

  window.matchMedia("(display-mode: standalone)").addEventListener?.("change", updateInstallButton);
})();
