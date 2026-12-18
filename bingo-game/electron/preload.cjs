const { contextBridge, ipcRenderer } = require("electron");

// Expose only the one action the renderer needs; no file or Node access.
contextBridge.exposeInMainWorld("bingoDesktop", Object.freeze({
  openDisplay: () => ipcRenderer.invoke("bingo:open-display"),
}));
