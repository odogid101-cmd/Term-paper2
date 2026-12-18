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

    alert("To install Monkey Scout on your computer, open this website in Chrome or Edge, then use the Install icon in the address bar or open the browser menu and choose ‘Install Monkey Scout’ / ‘Apps → Install this site as an app’. If the option is unavailable, make sure the site is open over HTTPS.");
  };

  window.addEventListener("appinstalled", () => { installEvent = null; });
})();
