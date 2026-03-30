// Shared types used by both main and renderer processes

export type GamePhase =
  | 'None'
  | 'Lobby'
  | 'Matchmaking'
  | 'ChampSelect'
  | 'InProgress'
  | 'EndOfGame'
  | 'WaitingForStats'

export interface LcuConnectionState {
  connected: boolean
  port?: number
}

export interface ChampSelectSession {
  myTeam: ChampSelectPlayer[]
  theirTeam: ChampSelectPlayer[]
  localPlayerCellId: number
}

export interface ChampSelectPlayer {
  cellId: number
  championId: number
  assignedPosition: string
  puuid?: string
  summonerId?: number
}

export interface RunePage {
  name: string
  primaryStyleId: number
  subStyleId: number
  selectedPerkIds: number[]
}

export interface ItemBuild {
  starter: number[]
  core: number[]
  boots: number
  situational: number[]
}

export interface MatchSummary {
  puuid: string
  summonerName: string
  wins: number
  losses: number
  avgKda: number
  topChampions: number[]
  recentStreak: number // positive = win streak, negative = loss streak
}
