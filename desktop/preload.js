'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('Bridge', {
  getPref: function (key) {
    return ipcRenderer.sendSync('pref:get', String(key == null ? '' : key));
  },
  setPref: function (key, value) {
    ipcRenderer.send('pref:set', String(key == null ? '' : key), String(value == null ? '' : value));
  },
  copyText: function (text) {
    ipcRenderer.send('clipboard:write', String(text == null ? '' : text));
  },
  shareText: function (title, text) {
    ipcRenderer.send('file:save-text', String(title == null ? '' : title), String(text == null ? '' : text));
  },
  saveFile: function (fileName, text, mime) {
    ipcRenderer.send('file:save-backup', String(fileName == null ? '' : fileName), String(text == null ? '' : text));
  },
  appVersion: function () {
    return ipcRenderer.sendSync('app:version');
  },
  aiRequest: function (id, url, key, body) {
    ipcRenderer.send('ai:request', String(id == null ? '' : id), String(url == null ? '' : url),
      String(key == null ? '' : key), String(body == null ? '' : body));
  }
});
