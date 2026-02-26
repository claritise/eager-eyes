import { app, BrowserWindow, Tray, ipcMain, Notification, nativeImage } from 'electron';
import path from 'node:path';
import fs from 'node:fs';

// Set app name (shows in notifications during development)
app.setName('Eager Eyes');

// Hide dock icon — menu bar only
app.dock?.hide();

let tray = null;
let popover = null;
let timer = null;
let interval = 20; // minutes
let timerRunning = true;
let nextNotificationAt = null; // timestamp of next notification

// --- Persistence ---

function prefsPath() {
  return path.join(app.getPath('userData'), 'preferences.json');
}

function loadPrefs() {
  try {
    const data = JSON.parse(fs.readFileSync(prefsPath(), 'utf-8'));
    if (typeof data.interval === 'number' && data.interval >= 1) interval = data.interval;
    if (typeof data.timerRunning === 'boolean') timerRunning = data.timerRunning;
  } catch {
    // first run or corrupt file — use defaults
  }
}

function savePrefs() {
  fs.writeFileSync(prefsPath(), JSON.stringify({ interval, timerRunning }));
}

// --- Timer ---

function startTimer() {
  stopTimer();
  const ms = interval * 60 * 1000;
  nextNotificationAt = Date.now() + ms;
  timer = setInterval(() => {
    new Notification({
      title: 'Eager Eyes',
      body: 'Time to blink! Close your eyes for a moment.',
    }).show();
    nextNotificationAt = Date.now() + ms;
  }, ms);
}

function stopTimer() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  nextNotificationAt = null;
}

function syncTimer() {
  if (timerRunning) {
    startTimer();
  } else {
    stopTimer();
  }
}

// --- Popover window ---

function createPopover() {
  popover = new BrowserWindow({
    width: 300,
    height: 200,
    show: false,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    transparent: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    popover.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    popover.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
  }

  popover.on('blur', () => {
    popover.hide();
  });

  // Prevent window from being destroyed when closed
  popover.on('close', (e) => {
    e.preventDefault();
    popover.hide();
  });
}

function togglePopover() {
  if (!popover) return;

  if (popover.isVisible()) {
    popover.hide();
    return;
  }

  // Position below the tray icon
  const trayBounds = tray.getBounds();
  const windowBounds = popover.getBounds();

  const x = Math.round(trayBounds.x + trayBounds.width / 2 - windowBounds.width / 2);
  const y = Math.round(trayBounds.y + trayBounds.height);

  popover.setPosition(x, y);
  popover.show();
  popover.focus();
}

// --- IPC handlers ---

ipcMain.handle('get-interval', () => interval);

ipcMain.handle('set-interval', (_event, newInterval) => {
  interval = Math.max(1, Math.min(60, newInterval));
  savePrefs();
  syncTimer();
  return interval;
});

ipcMain.handle('get-timer-status', () => timerRunning);

ipcMain.handle('get-remaining-seconds', () => {
  if (!timerRunning || !nextNotificationAt) return 0;
  return Math.max(0, Math.ceil((nextNotificationAt - Date.now()) / 1000));
});

ipcMain.handle('toggle-timer', () => {
  timerRunning = !timerRunning;
  savePrefs();
  syncTimer();
  return timerRunning;
});

// --- App lifecycle ---

app.whenReady().then(() => {
  loadPrefs();

  // Tray icon
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, 'assets', 'iconTemplate.png')
    : path.join(app.getAppPath(), 'assets', 'iconTemplate.png');

  const icon = nativeImage.createFromPath(iconPath);
  icon.setTemplateImage(true);

  tray = new Tray(icon);
  tray.setToolTip('Eager Eyes');
  tray.on('click', togglePopover);

  createPopover();
  syncTimer();
});

// Keep app running even with no windows
app.on('window-all-closed', (e) => {
  // Do nothing — tray app stays alive
});
