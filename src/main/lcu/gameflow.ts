import { EventEmitter } from 'events'
import type { LcuConnector } from './connector'
import type { GamePhase, ChampSelectSession } from '@shared/types'

export class GameflowMonitor extends EventEmitter {
  private currentPhase: GamePhase = 'None'

  constructor(private lcu: LcuConnector) {
    super()
    lcu.on('connected', () => this.pollPhase())
    lcu.on('event', (event) => this.handleEvent(event))
  }

  private async pollPhase(): Promise<void> {
    try {
      const phase = (await this.lcu.request('GET', '/lol-gameflow/v1/gameflow-phase')) as GamePhase
      this.setPhase(phase)
    } catch {
      // not ready yet
    }
  }

  private handleEvent(event: { uri: string; data: unknown }): void {
    if (event.uri === '/lol-gameflow/v1/gameflow-phase') {
      this.setPhase(event.data as GamePhase)
    }
    if (event.uri === '/lol-champ-select/v1/session') {
      this.emit('champSelectUpdate', event.data as ChampSelectSession)
    }
  }

  private setPhase(phase: GamePhase): void {
    if (phase !== this.currentPhase) {
      this.currentPhase = phase
      this.emit('phaseChange', phase)
    }
  }

  getPhase(): GamePhase {
    return this.currentPhase
  }
}
