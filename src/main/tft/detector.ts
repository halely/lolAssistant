import { EventEmitter } from 'events'
import type { LcuConnector } from '../lcu/connector'

export interface TftGameState {
  stage: string        // e.g. "2-1", "3-2", "4-2"
  board: string[]      // champion apiNames on board
  activeTraits: string[]
  augmentChoiceActive: boolean
  offeredAugments: string[]  // apiNames of offered augments (if detectable)
}

export class TftDetector extends EventEmitter {
  private state: TftGameState = {
    stage: '', board: [], activeTraits: [],
    augmentChoiceActive: false, offeredAugments: []
  }
  private pollTimer: NodeJS.Timeout | null = null

  constructor(private lcu: LcuConnector) {
    super()
    lcu.on('event', (event: { uri: string; data: unknown }) => this.handleEvent(event))
  }

  private handleEvent(event: { uri: string; data: unknown }): void {
    // TFT game state events via LCU
    if (event.uri.includes('/lol-gameflow/v1/gameflow-phase')) {
      const phase = event.data as string
      if (phase === 'InProgress') {
        this.startPolling()
      } else {
        this.stopPolling()
        this.resetState()
      }
    }
  }

  private startPolling(): void {
    if (this.pollTimer) return
    // Poll every 3 seconds for TFT state changes
    this.pollTimer = setInterval(() => this.pollTftState(), 3000)
  }

  private stopPolling(): void {
    if (this.pollTimer) { clearInterval(this.pollTimer); this.pollTimer = null }
  }

  private resetState(): void {
    this.state = { stage: '', board: [], activeTraits: [], augmentChoiceActive: false, offeredAugments: [] }
  }

  private async pollTftState(): Promise<void> {
    try {
      // Check if current game is TFT via gameflow session
      const session = await this.lcu.request('GET', '/lol-gameflow/v1/session') as {
        gameData?: { queue?: { type?: string } }
      }
      const isTft = session?.gameData?.queue?.type?.includes('TFT') ?? false
      if (!isTft) return

      // Get TFT game data from LCU
      const tftState = await this.lcu.request('GET', '/lol-tft/v1/tft/game-state').catch(() => null) as {
        stage?: string
        board?: Array<{ id: string }>
        traits?: Array<{ id: string }>
        augmentChoiceActive?: boolean
        offeredAugments?: Array<{ id: string }>
      } | null

      if (!tftState) return

      const newState: TftGameState = {
        stage: tftState.stage ?? this.state.stage,
        board: tftState.board?.map((c) => c.id) ?? this.state.board,
        activeTraits: tftState.traits?.map((t) => t.id) ?? this.state.activeTraits,
        augmentChoiceActive: tftState.augmentChoiceActive ?? false,
        offeredAugments: tftState.offeredAugments?.map((a) => a.id) ?? []
      }

      const augmentChoiceStarted =
        !this.state.augmentChoiceActive && newState.augmentChoiceActive

      this.state = newState
      this.emit('stateUpdate', newState)

      if (augmentChoiceStarted) {
        this.emit('augmentChoice', newState)
      }
    } catch {
      // LCU not ready or not TFT game
    }
  }

  getState(): TftGameState {
    return this.state
  }

  stop(): void {
    this.stopPolling()
  }
}
