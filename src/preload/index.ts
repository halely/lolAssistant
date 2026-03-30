import { contextBridge, ipcRenderer } from 'electron'
import type { GamePhase, ChampSelectSession, MatchSummary } from '../shared/types'
import type { DragonData } from '../main/data/dragon'
import type { TftData } from '../main/data/tft'
import type { ItemRecommendation } from '../main/recommend/items'
import type { RuneRecommendation } from '../main/recommend/runes'
import type { TftGameState } from '../main/tft/detector'
import type { AugmentRecommendation } from '../main/tft/augments'
import type { Platform } from '../main/api/riot'

contextBridge.exposeInMainWorld('api', {
  onLcuConnected: (cb: () => void) => ipcRenderer.on('lcu:connected', cb),
  onLcuDisconnected: (cb: () => void) => ipcRenderer.on('lcu:disconnected', cb),
  onPhaseChange: (cb: (phase: GamePhase) => void) =>
    ipcRenderer.on('gameflow:phase', (_e, phase) => cb(phase)),
  onChampSelectUpdate: (cb: (session: ChampSelectSession) => void) =>
    ipcRenderer.on('champSelect:update', (_e, session) => cb(session)),
  onTftAugmentChoice: (cb: (data: { state: TftGameState; recommendations: AugmentRecommendation[] }) => void) =>
    ipcRenderer.on('tft:augmentChoice', (_e, data) => cb(data)),
  onTftStateUpdate: (cb: (state: TftGameState) => void) =>
    ipcRenderer.on('tft:stateUpdate', (_e, state) => cb(state)),
  lcuRequest: (method: string, endpoint: string, body?: unknown) =>
    ipcRenderer.invoke('lcu:request', method, endpoint, body),
  getPhase: (): Promise<GamePhase> => ipcRenderer.invoke('lcu:getPhase'),
  getDragonData: (): Promise<DragonData> => ipcRenderer.invoke('dragon:getData'),
  recommendItems: (championId: number, role: string, enemyIds: number[]): Promise<ItemRecommendation | null> =>
    ipcRenderer.invoke('recommend:items', championId, role, enemyIds),
  recommendRunes: (championId: number, role: string): Promise<RuneRecommendation | null> =>
    ipcRenderer.invoke('recommend:runes', championId, role),
  applyRunes: (championId: number, role: string, championName: string): Promise<boolean> =>
    ipcRenderer.invoke('recommend:applyRunes', championId, role, championName),
  getEnemyPuuids: (): Promise<string[]> => ipcRenderer.invoke('match:getEnemyPuuids'),
  getMatchSummary: (puuid: string, apiKey: string, platform: Platform): Promise<MatchSummary | null> =>
    ipcRenderer.invoke('match:getSummary', puuid, apiKey, platform),
  getTftData: (): Promise<TftData> => ipcRenderer.invoke('tft:getData'),
  getTftState: (): Promise<TftGameState> => ipcRenderer.invoke('tft:getState'),
  recommendAugments: (offeredIds?: string[]): Promise<AugmentRecommendation[]> =>
    ipcRenderer.invoke('tft:recommendAugments', offeredIds),
  hideOverlay: () => ipcRenderer.send('overlay:hide')
})
