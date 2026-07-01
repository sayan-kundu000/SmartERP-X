const { app, BrowserWindow, globalShortcut } = require('electron')
const path = require('path')

let mainWindow

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    frame: true, // Show basic frames, hide standard menu bar for custom OS UI
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  })

  // In development, load Vite URL.
  // In production, load the bundled dist/index.html file.
  const devUrl = 'http://localhost:3000'
  mainWindow.loadURL(devUrl).catch(() => {
    // If Vite server isn't up yet, load fallback message or retries.
    console.log("Vite dev server not detected. Please run 'npm run dev:frontend' first.")
  })

  mainWindow.on('closed', function () {
    mainWindow = null
  })

  const registerShortcuts = () => {
    for (let i = 1; i <= 9; i++) {
      const fKey = `CommandOrCtrl+Shift+F${i}`
      // Check if already registered to avoid duplication errors
      if (!globalShortcut.isRegistered(fKey)) {
        globalShortcut.register(fKey, () => {
          if (mainWindow) {
            mainWindow.webContents.sendInputEvent({
              type: 'keyDown',
              keyCode: `F${i}`,
              modifiers: ['control', 'shift']
            })
            mainWindow.webContents.sendInputEvent({
              type: 'keyUp',
              keyCode: `F${i}`,
              modifiers: ['control', 'shift']
            })
          }
        })
      }

      const numKey = `CommandOrCtrl+Shift+${i}`
      if (!globalShortcut.isRegistered(numKey)) {
        globalShortcut.register(numKey, () => {
          if (mainWindow) {
            mainWindow.webContents.sendInputEvent({
              type: 'keyDown',
              keyCode: `${i}`,
              modifiers: ['control', 'shift']
            })
            mainWindow.webContents.sendInputEvent({
              type: 'keyUp',
              keyCode: `${i}`,
              modifiers: ['control', 'shift']
            })
          }
        })
      }
    }
  }

  const unregisterShortcuts = () => {
    for (let i = 1; i <= 9; i++) {
      globalShortcut.unregister(`CommandOrCtrl+Shift+F${i}`)
      globalShortcut.unregister(`CommandOrCtrl+Shift+${i}`)
    }
  }

  mainWindow.on('focus', registerShortcuts)
  mainWindow.on('blur', unregisterShortcuts)
}

app.on('ready', () => {
  createWindow()

  // Register F11 fullscreen shortcut
  globalShortcut.register('F11', () => {
    if (mainWindow) {
      const isFullScreen = mainWindow.isFullScreen()
      mainWindow.setFullScreen(!isFullScreen)
    }
  })
})

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', function () {
  if (mainWindow === null) {
    createWindow()
  }
})

app.on('will-quit', () => {
  // Clear registered global shortcuts
  globalShortcut.unregisterAll()
})
