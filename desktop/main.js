'use strict';

const { app, BrowserWindow, Menu, clipboard, dialog, ipcMain, net, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { fileURLToPath } = require('url');

const APP_VERSION = require('./package.json').version;
const APP_NAME = '大六壬·玄枢';
const WWW_DIR = path.join(__dirname, 'www');
const INDEX_FILE = path.join(WWW_DIR, 'index.html');
const ICON = path.join(__dirname, 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png');
const DESKTOP_CSS_FILE = path.join(__dirname, 'desktop.css');

app.setName('Xuanshu');
app.setAppUserModelId('com.qoder.liuren.desktop');

let mainWindow = null;
let prefs = {};
let prefsFile = '';

function initPrefs() {
  prefsFile = path.join(app.getPath('userData'), 'prefs.json');
  try {
    const raw = fs.readFileSync(prefsFile, 'utf8');
    const obj = JSON.parse(raw);
    prefs = obj && typeof obj === 'object' ? obj : {};
  } catch (e) {
    prefs = {};
  }
}

function savePrefs() {
  try {
    fs.mkdirSync(path.dirname(prefsFile), { recursive: true });
    fs.writeFileSync(prefsFile, JSON.stringify(prefs, null, 2), 'utf8');
  } catch (e) {
    // 设置写入失败不阻断使用，页面仍可继续运行
  }
}

function jsQuote(str) {
  return JSON.stringify(String(str == null ? '' : str))
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function postAiResult(sender, id, ok, text) {
  if (!sender || sender.isDestroyed()) return;
  const js = 'window.__AI_RESULT__(' + jsQuote(id) + ',' + (ok ? 'true' : 'false') +
    ',' + jsQuote(text) + ');';
  sender.executeJavaScript(js, true).catch(function () {});
}

function truncate(s, max) {
  const text = String(s == null ? '' : s);
  return text.length <= max ? text : text.slice(0, max) + '…';
}

function extractContent(raw) {
  try {
    const j = JSON.parse(raw);
    const choices = j && j.choices;
    if (!Array.isArray(choices) || !choices.length) return null;
    const msg = choices[0] && choices[0].message;
    if (!msg) return null;
    const content = msg.content;
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
      const parts = [];
      content.forEach(function (part) {
        if (part && typeof part.text === 'string' && part.text) parts.push(part.text);
      });
      return parts.join('\n');
    }
  } catch (e) {}
  return null;
}

function apiError(raw) {
  try {
    const j = JSON.parse(raw);
    const msg = j && j.error && j.error.message;
    if (msg) return truncate(msg, 500);
  } catch (e) {}
  const text = String(raw == null ? '' : raw).trim();
  return truncate(text || '请求失败', 500);
}

async function handleAiRequest(sender, id, url, key, body) {
  const fail = function (message) { postAiResult(sender, id, false, message); };
  let controller = null;
  let timer = null;
  try {
    const u = new URL(String(url || ''));
    const isHttps = u.protocol === 'https:';
    const isLoopback = u.protocol === 'http:' &&
      (u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.hostname === '::1');
    if (!isHttps && !isLoopback) {
      fail('接口地址必须以 https:// 开头。');
      return;
    }

    controller = new AbortController();
    timer = setTimeout(function () { controller.abort(); }, 150000);
    const res = await net.fetch(u.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Accept': 'application/json',
        'Authorization': 'Bearer ' + String(key || ''),
        'User-Agent': 'Xuanshu/' + APP_VERSION + ' Windows'
      },
      body: String(body == null ? '' : body),
      signal: controller.signal,
      redirect: 'follow'
    });
    const raw = await res.text();
    clearTimeout(timer);
    timer = null;
    if (!res.ok) {
      fail('HTTP ' + res.status + '：' + apiError(raw));
      return;
    }
    const content = extractContent(raw.slice(0, 2000000));
    if (!content || !content.trim()) {
      fail('接口未返回 choices[0].message.content。');
      return;
    }
    postAiResult(sender, id, true, content.trim());
  } catch (err) {
    if (timer) clearTimeout(timer);
    if (err && (err.name === 'AbortError' || /aborted/i.test(String(err.message || '')))) {
      fail('AI 请求超时，请检查网络或接口地址。');
    } else {
      fail('AI 请求失败：' + (err && err.message ? err.message : err));
    }
  }
}

function buildMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        { label: '导出当前文本…', accelerator: 'CmdOrCtrl+S', click: function () {
          if (mainWindow) mainWindow.webContents.executeJavaScript(
            "document.getElementById('btn-share-pan') && document.getElementById('btn-share-pan').click();"
          ).catch(function () {});
        } },
        { type: 'separator' },
        { role: 'quit', label: '退出' }
      ]
    },
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' }
      ]
    },
    {
      label: '视图',
      submenu: [
        { role: 'reload', label: '重新加载', accelerator: 'CmdOrCtrl+R' },
        { role: 'forceReload', label: '强制重新加载' },
        { role: 'toggleDevTools', label: '开发者工具', accelerator: 'F12' },
        { type: 'separator' },
        { role: 'resetZoom', label: '实际大小' },
        { role: 'zoomIn', label: '放大' },
        { role: 'zoomOut', label: '缩小' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '全屏' }
      ]
    },
    {
      label: '帮助',
      submenu: [
        { label: '关于大六壬·玄枢', click: function () {
          dialog.showMessageBox(mainWindow, {
            type: 'info',
            title: '关于大六壬·玄枢',
            message: APP_NAME + '  ' + APP_VERSION + ' Windows 桌面版',
            detail: '离线六壬排盘、象解、1764 古案与可选 AI 深读。\n\n' +
              '传统术数仅供文化研究与参考，不构成医疗、法律、投资、婚恋、胎产等现实决策建议。\n\n' +
              '设置与 AI Key 仅保存在本机；只有主动断课或追问时，盘面与问题才会发送至你配置的接口。',
            buttons: ['确定']
          });
        } }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1240,
    height: 880,
    minWidth: 920,
    minHeight: 640,
    title: APP_NAME,
    backgroundColor: '#f0e6d2',
    icon: ICON,
    show: false,
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false
    }
  });

  mainWindow.once('ready-to-show', function () { mainWindow.show(); });
  mainWindow.loadFile(INDEX_FILE);

  mainWindow.webContents.on('did-finish-load', function () {
    let css = '';
    try { css = fs.readFileSync(DESKTOP_CSS_FILE, 'utf8'); } catch (e) {}
    mainWindow.webContents.executeJavaScript(
      "(function(){" +
        "var old=document.getElementById('xuanshu-desktop-style');" +
        "if(old&&old.parentNode)old.parentNode.removeChild(old);" +
        "var s=document.createElement('style');s.id='xuanshu-desktop-style';" +
        "s.textContent=" + JSON.stringify(css) + ";" +
        "document.head.appendChild(s);" +
        "document.body.classList.add('desktop-app');" +
        "window.scrollTo=function(){var m=document.getElementById('main');if(m)m.scrollTop=0;};" +
      "})();"
    ).catch(function () {});
  });

  mainWindow.webContents.setWindowOpenHandler(function (details) {
    if (/^https?:\/\//i.test(details.url)) shell.openExternal(details.url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', function (e, url) {
    let filePath = '';
    try { filePath = fileURLToPath(url); } catch (err) {}
    if (filePath && path.resolve(filePath).indexOf(path.resolve(WWW_DIR) + path.sep) === 0) return;
    e.preventDefault();
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
  });

  mainWindow.webContents.on('context-menu', function (event, params) {
    const items = [];
    if (params.isEditable) {
      items.push({ role: 'undo', label: '撤销' });
      items.push({ type: 'separator' });
      items.push({ role: 'cut', label: '剪切' });
      items.push({ role: 'copy', label: '复制' });
      items.push({ role: 'paste', label: '粘贴' });
      items.push({ type: 'separator' });
      items.push({ role: 'selectAll', label: '全选' });
    } else if (params.selectionText && params.selectionText.trim()) {
      items.push({ role: 'copy', label: '复制' });
    }
    if (items.length) Menu.buildFromTemplate(items).popup({ window: mainWindow });
  });

  mainWindow.on('closed', function () { mainWindow = null; });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', function () {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(function () {
    initPrefs();
    buildMenu();
    createWindow();
    app.on('activate', function () {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') app.quit();
  });
}

ipcMain.on('pref:get', function (event, key) {
  const k = String(key == null ? '' : key);
  event.returnValue = Object.prototype.hasOwnProperty.call(prefs, k) ? String(prefs[k]) : '';
});

ipcMain.on('pref:set', function (event, key, value) {
  const k = String(key == null ? '' : key);
  if (!k) return;
  prefs[k] = String(value == null ? '' : value);
  savePrefs();
});

ipcMain.on('clipboard:write', function (event, text) {
  clipboard.writeText(String(text == null ? '' : text));
});

ipcMain.on('app:version', function (event) {
  event.returnValue = APP_VERSION;
});

ipcMain.on('file:save-backup', async function (event, fileName, text) {
  const win = BrowserWindow.fromWebContents(event.sender);
  let base = String(fileName == null ? '' : fileName)
    .replace(/[\\/:*?"<>|\r\n\t]/g, ' ')
    .trim()
    .slice(0, 80);
  if (!base) base = 'xuanshu-backup.json';
  if (!/\.json$/i.test(base)) base += '.json';
  const result = await dialog.showSaveDialog(win, {
    title: '导出备份',
    defaultPath: path.join(app.getPath('documents'), base),
    filters: [
      { name: '玄枢备份', extensions: ['json'] },
      { name: '所有文件', extensions: ['*'] }
    ]
  });
  if (result.canceled || !result.filePath) return;
  try {
    fs.writeFileSync(result.filePath, String(text == null ? '' : text), 'utf8');
  } catch (err) {
    dialog.showErrorBox('导出失败', String(err && err.message ? err.message : err));
  }
});

ipcMain.on('file:save-text', async function (event, title, text) {
  const win = BrowserWindow.fromWebContents(event.sender);
  const base = String(title == null ? '' : title)
    .replace(/[\\/:*?"<>|\r\n\t]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || '六壬文本';
  const result = await dialog.showSaveDialog(win, {
    title: '导出文本',
    defaultPath: path.join(app.getPath('documents'), base + '.txt'),
    filters: [
      { name: '文本文件', extensions: ['txt'] },
      { name: '所有文件', extensions: ['*'] }
    ]
  });
  if (result.canceled || !result.filePath) return;
  try {
    fs.writeFileSync(result.filePath, String(text == null ? '' : text), 'utf8');
  } catch (err) {
    dialog.showErrorBox('导出失败', String(err && err.message ? err.message : err));
  }
});

ipcMain.on('ai:request', function (event, id, url, key, body) {
  handleAiRequest(event.sender, id, url, key, body);
});
