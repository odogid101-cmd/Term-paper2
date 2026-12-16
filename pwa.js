/* Monkey Scout PWA setup and install prompt. */
(() => {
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
    if (document.getElementById("ms-pwa-install")) return;

    const button = document.createElement("button");
    button.id = "ms-pwa-install";
    button.type = "button";
    button.textContent = "Install Monkey Scout";
    button.setAttribute("aria-label", "Install Monkey Scout app");
    button.style.cssText = "position:fixed;right:16px;bottom:18px;z-index:2147483000;border:0;border-radius:999px;padding:12px 17px;background:#075C3B;color:#fff;font:700 13px system-ui;box-shadow:0 8px 24px #0003;cursor:pointer";
    button.addEventListener("click", async () => {
      if (!installEvent) return;
      installEvent.prompt();
      await installEvent.userChoice.catch(() => null);
      installEvent = null;
      button.remove();
    });
    document.body.appendChild(button);
  });

  window.addEventListener("appinstalled", () => {
    document.getElementById("ms-pwa-install")?.remove();
    installEvent = null;
  });
})();