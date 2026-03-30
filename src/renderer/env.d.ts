import type { GamePhase, ChampSelectSession, MatchSummary } from '../../shared/types'
import type { DragonData } from '../../main/data/dragon'
import type { ItemRecommendation } from '../../main/recommend/items'
import type { RuneRecommendation } from '../../main/recommend/runes'
import type { Platform } from '../../main/api/riot'

declare global {
  interface Window {
    api: {
      onLcuConnected: (cb: () => void) => void
      onLcuDisconnected: (cb: () => void) => void
      onPhaseChange: (cb: (phase: GamePhase) => void) => void
      onChampSelectUpdate: (cb: (session: ChampSelectSession) => void) => void
      lcuRequest: (method: string, endpoint: string, body?: unknown) => Promise<unknown>
      getPhase: () => Promise<GamePhase>
      getDragonData: () => Promise<DragonData>
      recommendItems: (championId: number, role: string, enemyIds: number[]) => Promise<ItemRecommendation | null>
      recommendRunes: (championId: number, role: string) => Promise<RuneRecommendation | null>
      applyRunes: (championId: number, role: string, championName: string) => Promise<boolean>
      getEnemyPuuids: () => Promise<string[]>
      getMatchSummary: (puuid: string, apiKey: string, platform: Platform) => Promise<MatchSummary | null>
    }
  }
}
