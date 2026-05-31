const { contextBridge, ipcRenderer, webUtils } = require("electron");

contextBridge.exposeInMainWorld("native", {
  ping: (payload) => ipcRenderer.invoke("app:ping", payload),
  preferencesGet: () => ipcRenderer.invoke("preferences:get"),
  preferencesSet: (patch) => ipcRenderer.invoke("preferences:set", patch),
  secureGetApiKey: () => ipcRenderer.invoke("secure:getApiKey"),
  secureSetApiKey: (value) => ipcRenderer.invoke("secure:setApiKey", value),
  selectDirectory: () => ipcRenderer.invoke("dialog:selectDirectory"),
  jobsList: () => ipcRenderer.invoke("jobs:list"),
  jobsCreate: (req) => ipcRenderer.invoke("jobs:create", req),
  jobsCancel: (jobId) => ipcRenderer.invoke("jobs:cancel", jobId),
  getFilePath: (file) => webUtils.getPathForFile(file),
  onJobUpdate: (handler) => {
    const listener = (_event, payload) => handler(payload);
    ipcRenderer.on("job:update", listener);
    return () => ipcRenderer.removeListener("job:update", listener);
  }
});

