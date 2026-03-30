import { getChampionStats } from '../data/stats'
import type { ItemBuildStats } from '../data/stats'

// Adjust situational items based on enemy team composition
function adjustForEnemyComp(
  build: ItemBuildStats,
  enemyChampionIds: number[]
): ItemBuildStats {
  // Simple heuristic: if 3+ AP enemies, suggest magic resist situational
  // Item IDs: Banshee's Veil=3102, Force of Nature=3076, Wit's End=3091
  const apHeavyItems = [3102, 3076, 3091]
  // Item IDs: Thornmail=3075, Randuin's=3143, Frozen Heart=3110
  const adHeavyItems = [3075, 3143, 3110]

  // We don't have champion tags here without dragon data, so return as-is
  // This gets enriched in the UI layer with dragon data
  void enemyChampionIds
  void apHeavyItems
  void adHeavyItems
  return build
}

export interface ItemRecommendation {
  starter: number[]
  core: number[]
  boots: number
  situational: number[]
}

export async function recommendItems(
  championId: number,
  role: string,
  enemyChampionIds: number[]
): Promise<ItemRecommendation | null> {
  const stats = await getChampionStats(championId, role)
  if (!stats || !stats.itemBuilds.length) return null

  const topBuild = stats.itemBuilds[0]
  const adjusted = adjustForEnemyComp(topBuild, enemyChampionIds)

  return {
    starter: adjusted.starter,
    core: adjusted.core,
    boots: adjusted.boots,
    situational: adjusted.situational
  }
}
