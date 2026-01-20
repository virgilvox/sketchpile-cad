import { app, BrowserWindow, ipcMain, dialog, Menu } from 'electron'
import { join } from 'path'
import { readFile, writeFile } from 'fs/promises'

let mainWindow: BrowserWindow | null = null
const isDev = process.env.NODE_ENV === 'development'

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    backgroundColor: '#0a0a0a',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: join(__dirname, 'preload.js'),
    },
    titleBarStyle: 'hiddenInset',
    show: false,
  })

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  // Load the app
  if (isDev) {
    await mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    await mainWindow.loadFile(join(__dirname, '../dist/index.html'))
  }

  // Create application menu
  createMenu()

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function createMenu() {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'File',
      submenu: [
        {
          label: 'New',
          accelerator: 'CmdOrCtrl+N',
          click: () => mainWindow?.webContents.send('menu:new'),
        },
        {
          label: 'Open...',
          accelerator: 'CmdOrCtrl+O',
          click: () => handleOpen(),
        },
        { type: 'separator' },
        {
          label: 'Save',
          accelerator: 'CmdOrCtrl+S',
          click: () => mainWindow?.webContents.send('menu:save'),
        },
        {
          label: 'Save As...',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => handleSaveAs(),
        },
        { type: 'separator' },
        {
          label: 'Export DXF...',
          click: () => mainWindow?.webContents.send('menu:export-dxf'),
        },
        {
          label: 'Export STL...',
          click: () => mainWindow?.webContents.send('menu:export-stl'),
        },
        { type: 'separator' },
        {
          label: 'Exit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Alt+F4',
          click: () => app.quit(),
        },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        {
          label: 'Undo',
          accelerator: 'CmdOrCtrl+Z',
          click: () => mainWindow?.webContents.send('menu:undo'),
        },
        {
          label: 'Redo',
          accelerator: 'CmdOrCtrl+Shift+Z',
          click: () => mainWindow?.webContents.send('menu:redo'),
        },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'delete' },
        { type: 'separator' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Toggle Feature Tree',
          accelerator: 'CmdOrCtrl+1',
          click: () => mainWindow?.webContents.send('menu:toggle-tree'),
        },
        {
          label: 'Toggle Properties',
          accelerator: 'CmdOrCtrl+2',
          click: () => mainWindow?.webContents.send('menu:toggle-props'),
        },
        { type: 'separator' },
        {
          label: 'Zoom to Fit',
          accelerator: 'F',
          click: () => mainWindow?.webContents.send('menu:zoom-fit'),
        },
        { type: 'separator' },
        { role: 'toggleDevTools' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'Documentation',
          click: () => {
            // Open docs URL
          },
        },
        { type: 'separator' },
        {
          label: 'About SketchPile',
          click: () => showAbout(),
        },
      ],
    },
  ]

  if (process.platform === 'darwin') {
    template.unshift({
      label: app.name,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    })
  }

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

async function handleOpen() {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: 'Open Project',
    filters: [
      { name: 'SketchPile Files', extensions: ['sketchpile', 'json'] },
      { name: 'All Files', extensions: ['*'] },
    ],
    properties: ['openFile'],
  })

  if (!result.canceled && result.filePaths.length > 0) {
    const filePath = result.filePaths[0]
    try {
      const content = await readFile(filePath, 'utf-8')
      const data = JSON.parse(content)
      mainWindow?.webContents.send('file:opened', { path: filePath, data })
    } catch (error) {
      dialog.showErrorBox('Error', `Failed to open file: ${error}`)
    }
  }
}

async function handleSaveAs() {
  const result = await dialog.showSaveDialog(mainWindow!, {
    title: 'Save Project As',
    filters: [
      { name: 'SketchPile Files', extensions: ['sketchpile'] },
      { name: 'JSON Files', extensions: ['json'] },
    ],
  })

  if (!result.canceled && result.filePath) {
    mainWindow?.webContents.send('file:save-path', result.filePath)
  }
}

function showAbout() {
  dialog.showMessageBox(mainWindow!, {
    type: 'info',
    title: 'About SketchPile CAD',
    message: 'SketchPile CAD',
    detail: `Version 0.1.0\n\nAn open-source parametric CAD application.\n\nBuilt with Vue.js, Three.js, and OpenCASCADE.js`,
  })
}

// IPC Handlers
ipcMain.handle('dialog:open', async () => {
  return handleOpen()
})

ipcMain.handle('dialog:save-as', async () => {
  return handleSaveAs()
})

ipcMain.handle('file:write', async (_, { path, data }) => {
  try {
    await writeFile(path, JSON.stringify(data, null, 2))
    return { success: true }
  } catch (error) {
    return { success: false, error: String(error) }
  }
})

ipcMain.handle('file:read', async (_, path) => {
  try {
    const content = await readFile(path, 'utf-8')
    return { success: true, data: JSON.parse(content) }
  } catch (error) {
    return { success: false, error: String(error) }
  }
})

// App lifecycle
app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow()
  }
})
