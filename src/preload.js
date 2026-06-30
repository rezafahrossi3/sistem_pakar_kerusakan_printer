const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopApp', {
  platform: process.platform,
  version: '4.0.0',
  database: true,
  databaseProvider: 'SQLite',
  getDatabasePath: () => ipcRenderer.sendSync('db:getPath'),
  getDatabaseInfo: () => ipcRenderer.sendSync('db:getInfo'),
  showDatabasePath: () => ipcRenderer.sendSync('db:showPath'),
  testDatabaseConnection: () => ipcRenderer.invoke('db:testConnection')
});

contextBridge.exposeInMainWorld('printerDB', {
  getAllData: () => ipcRenderer.invoke('db:getAllData'),
  saveAllData: (data) => ipcRenderer.invoke('db:saveAllData', data),
  resetDefault: () => ipcRenderer.invoke('db:resetDefault'),
  getPath: () => ipcRenderer.sendSync('db:getPath'),
  testConnection: () => ipcRenderer.invoke('db:testConnection')
});
