const { app, BrowserWindow, shell, net } = require("electron");
const path = require("path");

const APP_URL = "https://monkeyscout.cv/";
let mainWindow;
let isShowingOffline = false;

function isTrustedAppUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    return u.protocol === "https:" && (u.hostname === "monkeyscout.cv" || u.hostname.endsWith(".monkeyscout.cv"));
  } catch {
    return false;
  }
}

async function showOfflinePage() {
  if (!mainWindow || mainWindow.isDestroyed() || isShowingOffline) return;
  isShowingOffline = true;
  await mainWindow.loadFile(path.join(__dirname, "offline.html"));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 900,
    minHeight: 620,
    show: false,
    backgroundColor: "#f7faf8",
    autoHideMenuBar: true,
    icon: path.join(__dirname, "icon.ico"),   // ← Added this
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isTrustedAppUrl(url)) {
      mainWindow.loadURL(url);
    } else {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!isTrustedAppUrl(url) && !url.startsWith("file://")) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  mainWindow.webContents.on("did-fail-load", async (_event, errorCode, _errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return;
    if (validatedURL && validatedURL.startsWith("https://monkeyscout.cv")) {
      await showOfflinePage();
    }
  });

  mainWindow.webContents.on("did-navigate", (_event, url) => {
    if (isTrustedAppUrl(url)) isShowingOffline = false;
  });

  mainWindow.loadURL(APP_URL);
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
