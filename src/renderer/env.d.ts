import type { GamePhase, ChampSelectSession } from '../../shared/types'

declare global {
  interface Window {
    api: {
      onLcuConnected: (cb: () => void) => void
      onLcuDisconnected: (cb: () => void) => void
      onPhaseChange: (cb: (phase: GamePhase) => void) => void
      onChampSelectUpdate: (cb: (session: ChampSelectSession) => void) => void
      lcuRequest: (method: string, endpoint: string, body?: unknown) => Promise<unknown>
      getPhase: () => Promise<GamePhase>
    }
  }
}
