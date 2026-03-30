import { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain } from 'electron'
import * as path from 'path'
import { LcuConnector } from './lcu/connector'
import { GameflowMonitor } from './lcu/gameflow'
import { getDragonData } from './data/dragon'
import { recommendItems } from './recommend/items'
import { recommendRunes, applyRecommendedRunes } from './recommend/runes'
import { getMatchSummary } from './services/matchHistory'
import { getEnemyPuuids } from './lcu/inGame'
import { getTftData } from './data/tft'
import { TftDetector } from './tft/detector'
import { recommendAugments } from './tft/augments'
import type { Platform } from './api/riot'

let mainWindow: BrowserWindow | null = null
let overlayWindow: BrowserWindow | null = null
let tray: Tray | null = null
const lcu = new LcuConnector()
const gameflow = new GameflowMonitor(lcu)
const tftDetector = new TftDetector(lcu)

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

function createOverlay(): void {
  overlayWindow = new BrowserWindow({
    width: 480,
    height: 320,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true
    },
    show: false
  })

  const url = process.env['ELECTRON_RENDERER_URL']
  if (url) {
    overlayWindow.loadURL(url + '?overlay=1')
  } else {
    overlayWindow.loadFile(path.join(__dirname, '../renderer/index.html'), {
      query: { overlay: '1' }
    })
  }

  // Allow dragging the overlay
  overlayWindow.setIgnoreMouseEvents(false)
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

// TFT events → overlay
tftDetector.on('augmentChoice', async (state) => {
  const recs = await recommendAugments(state, state.offeredAugments)
  overlayWindow?.webContents.send('tft:augmentChoice', { state, recommendations: recs })
  overlayWindow?.show()
})
tftDetector.on('stateUpdate', (state) => {
  if (!state.augmentChoiceActive) overlayWindow?.hide()
  mainWindow?.webContents.send('tft:stateUpdate', state)
})

// IPC handlers
ipcMain.handle('lcu:request', (_e, method: string, endpoint: string, body?: unknown) =>
  lcu.request(method, endpoint, body)
)
ipcMain.handle('lcu:getPhase', () => gameflow.getPhase())
ipcMain.handle('dragon:getData', () => getDragonData())
ipcMain.handle(
  'recommend:items',
  (_e, championId: number, role: string, enemyIds: number[]) =>
    recommendItems(championId, role, enemyIds)
)
ipcMain.handle(
  'recommend:runes',
  (_e, championId: number, role: string) => recommendRunes(championId, role)
)
ipcMain.handle(
  'recommend:applyRunes',
  (_e, championId: number, role: string, championName: string) =>
    applyRecommendedRunes(lcu, championId, role, championName)
)
ipcMain.handle('match:getEnemyPuuids', () => getEnemyPuuids(lcu))
ipcMain.handle(
  'match:getSummary',
  (_e, puuid: string, apiKey: string, platform: Platform) =>
    getMatchSummary(puuid, apiKey, platform)
)
ipcMain.handle('tft:getData', () => getTftData())
ipcMain.handle('tft:getState', () => tftDetector.getState())
ipcMain.handle(
  'tft:recommendAugments',
  (_e, offeredIds?: string[]) => recommendAugments(tftDetector.getState(), offeredIds)
)
ipcMain.on('overlay:hide', () => overlayWindow?.hide())

app.whenReady().then(() => {
  createWindow()
  createOverlay()
  createTray()
  lcu.start()
})

app.on('window-all-closed', () => {
  // Keep running in tray
})
