import { contextBridge, ipcRenderer } from 'electron'
import type { GamePhase, ChampSelectSession } from '../shared/types'

contextBridge.exposeInMainWorld('api', {
  onLcuConnected: (cb: () => void) => ipcRenderer.on('lcu:connected', cb),
  onLcuDisconnected: (cb: () => void) => ipcRenderer.on('lcu:disconnected', cb),
  onPhaseChange: (cb: (phase: GamePhase) => void) =>
    ipcRenderer.on('gameflow:phase', (_e, phase) => cb(phase)),
  onChampSelectUpdate: (cb: (session: ChampSelectSession) => void) =>
    ipcRenderer.on('champSelect:update', (_e, session) => cb(session)),
  lcuRequest: (method: string, endpoint: string, body?: unknown) =>
    ipcRenderer.invoke('lcu:request', method, endpoint, body),
  getPhase: (): Promise<GamePhase> => ipcRenderer.invoke('lcu:getPhase')
})
