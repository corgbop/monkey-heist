// the launcher page and the game page each get a small, fixed way to talk to the app, and nothing else
const { contextBridge, ipcRenderer } = require('electron');
if (process.argv.includes('--mh-launcher')) contextBridge.exposeInMainWorld('mhHost', { send: m => { ipcRenderer.send('mh', m); }, on: f => { ipcRenderer.on('mh', (e, m) => f(m)); } });
else contextBridge.exposeInMainWorld('SHELL', 'mac');