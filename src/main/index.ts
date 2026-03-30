import { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain } from 'electron'
import * as path from 'path'
import { LcuConnector } from './lcu/connector'
import { GameflowMonitor } from './lcu/gameflow'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
const lcu = new LcuConnector()
const gameflow = new GameflowMonitor(lcu)

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 420,
    height: 600,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true
    },
    title: 'LoL Assistant',
    show: false
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('close', (e) => {
    e.preventDefault()
    mainWindow?.hide()
  })

  mainWindow.once('ready-to-show', () => mainWindow?.show())
}

function createTray(): void {
  const icon = nativeImage.createEmpty()
  tray = new Tray(icon)
  tray.setToolTip('LoL Assistant')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Show', click: () => mainWindow?.show() },
      { type: 'separator' },
      { label: 'Quit', click: () => { app.exit(0) } }
    ])
  )
  tray.on('click', () => mainWindow?.show())
}

// LCU events → renderer
lcu.on('connected', () => mainWindow?.webContents.send('lcu:connected'))
lcu.on('disconnected', () => mainWindow?.webContents.send('lcu:disconnected'))
gameflow.on('phaseChange', (phase) => mainWindow?.webContents.send('gameflow:phase', phase))
gameflow.on('champSelectUpdate', (session) =>
  mainWindow?.webContents.send('champSelect:update', session)
)

// IPC handlers
ipcMain.handle('lcu:request', (_e, method: string, endpoint: string, body?: unknown) =>
  lcu.request(method, endpoint, body)
)
ipcMain.handle('lcu:getPhase', () => gameflow.getPhase())

app.whenReady().then(() => {
  createWindow()
  createTray()
  lcu.start()
})

app.on('window-all-closed', () => {
  // Keep running in tray
})
