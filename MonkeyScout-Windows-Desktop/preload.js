const { contextBridge, ipcRenderer } = require("electron");

// Intentionally exposes no Node.js APIs to the website.
contextBridge.exposeInMainWorld("monkeyScoutDesktop", {
  desktop: true,
  appName: "Monkey Scout"
});
