import { getChampionStats } from '../data/stats'
import type { RunePageStats } from '../data/stats'
import type { LcuConnector } from '../lcu/connector'
import { applyRunePage } from '../lcu/champSelect'

export interface RuneRecommendation {
  primaryStyleId: number
  subStyleId: number
  selectedPerkIds: number[]
  winRate: number
}

export async function recommendRunes(
  championId: number,
  role: string,
  _enemyChampionId?: number
): Promise<RuneRecommendation | null> {
  const stats = await getChampionStats(championId, role)
  if (!stats || !stats.runePages.length) return null

  // Pick highest win rate page
  const best = stats.runePages.reduce<RunePageStats>(
    (a, b) => (b.winRate > a.winRate ? b : a),
    stats.runePages[0]
  )

  return {
    primaryStyleId: best.primaryStyleId,
    subStyleId: best.subStyleId,
    selectedPerkIds: best.selectedPerkIds,
    winRate: best.winRate
  }
}

export async function applyRecommendedRunes(
  lcu: LcuConnector,
  championId: number,
  role: string,
  championName: string
): Promise<boolean> {
  const runes = await recommendRunes(championId, role)
  if (!runes) return false

  await applyRunePage(lcu, {
    name: `[助手] ${championName}`,
    primaryStyleId: runes.primaryStyleId,
    subStyleId: runes.subStyleId,
    selectedPerkIds: runes.selectedPerkIds
  })
  return true
}
