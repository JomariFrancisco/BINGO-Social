const { app, BrowserWindow, Menu, dialog, ipcMain, net, powerSaveBlocker, protocol, screen, session } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

const ORIGIN = "bingo://app";
const webRoot = path.join(__dirname, "..", "dist");
let adminWindow;
let displayWindow;
let displayBlocker;

const MIME_TYPES = {
  ".html": "text/html; charset=UTF-8",
  ".js": "text/javascript; charset=UTF-8",
  ".css": "text/css; charset=UTF-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".json": "application/json",
};

// A stable local origin shares saved games and BroadcastChannel between windows.
// All files are bundled inside the application; no HTTP server is started.
protocol.registerSchemesAsPrivileged([{
  scheme: "bingo",
  privileges: { standard: true, secure: true, supportFetchAPI: true },
}]);

// Explicit profile override also allows isolated desktop verification.
const profile = process.argv.find((arg) => arg.startsWith("--user-data-dir="))?.slice(16);
if (profile && path.isAbsolute(profile)) app.setPath("userData", profile);

function focusWindow(window) {
  if (window.isMinimized()) window.restore();
  window.show();
  window.focus();
}

function createWindow(title, options = {}) {
  const window = new BrowserWindow({
    title,
    width: 1366,
    height: 900,
    minWidth: 640,
    minHeight: 480,
    backgroundColor: "#ffffff",
    icon: path.join(__dirname, "..", "build", "icon.png"),
    show: false,
    ...options,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      backgroundThrottling: false,
      autoplayPolicy: "no-user-gesture-required",
    },
  });
  window.once("ready-to-show", () => window.show());
  window.webContents.on("page-title-updated", (event) => event.preventDefault());
  window.webContents.on("will-navigate", (event, url) => {
    if (new URL(url).origin !== new URL(ORIGIN).origin || !url.startsWith(`${ORIGIN}/`)) event.preventDefault();
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url === `${ORIGIN}/`) openDisplay();
    return { action: "deny" };
  });
  window.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "Escape" && window.isFullScreen()) {
      window.setFullScreen(false);
      event.preventDefault();
    }
  });
  return window;
}

function openDisplay() {
  if (displayWindow && !displayWindow.isDestroyed()) return focusWindow(displayWindow);
  const external = screen.getAllDisplays().find((item) => item.id !== screen.getPrimaryDisplay().id);
  displayWindow = createWindow("BINGO Game — Display", external
    ? { ...external.bounds, fullscreen: true, autoHideMenuBar: true }
    : { width: 1280, height: 760, autoHideMenuBar: true });
  displayBlocker = powerSaveBlocker.start("prevent-display-sleep");
  displayWindow.on("closed", () => {
    displayWindow = null;
    if (displayBlocker !== undefined && powerSaveBlocker.isStarted(displayBlocker)) powerSaveBlocker.stop(displayBlocker);
    displayBlocker = undefined;
  });
  displayWindow.loadURL(`${ORIGIN}/`);
}

function openAdmin() {
  if (adminWindow && !adminWindow.isDestroyed()) return focusWindow(adminWindow);
  adminWindow = createWindow("BINGO Game — Control Panel");
  adminWindow.on("closed", () => { adminWindow = null; app.quit(); });
  adminWindow.loadURL(`${ORIGIN}/admin`);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => { if (adminWindow) focusWindow(adminWindow); });
  app.whenReady().then(() => {
    app.setAppUserModelId("com.mempco.bingogame");
    protocol.handle("bingo", async (request) => {
      const url = new URL(request.url);
      if (url.host !== "app" || request.method !== "GET") return new Response("Not found", { status: 404 });
      let filename;
      try { filename = decodeURIComponent(url.pathname); } catch { return new Response("Bad path", { status: 400 }); }
      if (filename === "/" || filename === "/admin") filename = "/index.html";
      const target = path.resolve(webRoot, `.${filename}`);
      if (!target.startsWith(`${webRoot}${path.sep}`)) return new Response("Not found", { status: 404 });
      try {
        const body = await fs.promises.readFile(target);
        return new Response(body, {
          headers: {
            "Content-Type": MIME_TYPES[path.extname(target).toLowerCase()] || "application/octet-stream",
            "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-src 'none'",
          },
        });
      } catch { return new Response("Not found", { status: 404 }); }
    });
    session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) => callback(permission === "fullscreen"));
    session.defaultSession.setPermissionCheckHandler((_contents, permission) => permission === "fullscreen");
    ipcMain.handle("bingo:open-display", (event) => {
      if (event.sender === adminWindow?.webContents && event.senderFrame === event.sender.mainFrame) openDisplay();
    });
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: "Game", submenu: [
        { label: "Control Panel", accelerator: "CmdOrCtrl+Shift+A", click: openAdmin },
        { label: "Open Display Screen", accelerator: "CmdOrCtrl+Shift+D", click: openDisplay },
        { type: "separator" },
        { role: "quit" },
      ] },
      { label: "Edit", submenu: [{ role: "undo" }, { role: "redo" }, { type: "separator" }, { role: "cut" }, { role: "copy" }, { role: "paste" }, { role: "selectAll" }] },
      { label: "View", submenu: [{ role: "reload" }, { role: "togglefullscreen" }, { role: "resetZoom" }, { role: "zoomIn" }, { role: "zoomOut" }] },
      { label: "Help", submenu: [{ label: "Using BINGO Game", click: () => dialog.showMessageBox(adminWindow, {
        type: "info", title: "BINGO Game", message: "Offline BINGO for Windows and macOS",
        detail: "Use the Control Panel to select patterns and call numbers. Open Display Screen for your projector or LED wall. A second monitor is used automatically when connected. Press F11 for fullscreen or Escape to leave it.\n\nCustom patterns and game progress save automatically on this computer. Closing the Control Panel exits the app. No internet or localhost server is required.",
      }) }] },
    ]));
    openAdmin();
  }).catch((error) => { dialog.showErrorBox("BINGO Game could not start", error.message); app.quit(); });
  app.on("window-all-closed", () => app.quit());
}
