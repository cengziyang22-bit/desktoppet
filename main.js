const { app, BrowserWindow } = require('electron');

app.commandLine.appendSwitch('enable-transparent-visuals');

function createWindow() {
  const win = new BrowserWindow({
    width: 400,
    height: 700,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    webPreferences: {
      nodeIntegration: false,
    },
  });

  win.setAlwaysOnTop(true, 'screen-saver');
  win.loadFile('index.html');

  // Allow click-through on transparent areas
  win.setIgnoreMouseEvents(false);
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
