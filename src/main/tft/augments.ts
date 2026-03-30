import { getTftData } from '../data/tft'
import type { TftAugment } from '../data/tft'
import type { TftGameState } from './detector'

export interface AugmentRecommendation {
  augment: TftAugment
  score: number       // 0-100
  reason: string
}

// Stage to augment tier mapping: 2-1=Silver, 3-2=Gold, 4-2=Prismatic
const STAGE_TIER: Record<string, 1 | 2 | 3> = {
  '2-1': 1, '2-5': 1,
  '3-2': 2, '3-5': 2,
  '4-2': 3, '4-5': 3
}

function getTierForStage(stage: string): 1 | 2 | 3 {
  if (STAGE_TIER[stage]) return STAGE_TIER[stage]
  const round = parseInt(stage.split('-')[0] ?? '2')
  if (round >= 4) return 3
  if (round >= 3) return 2
  return 1
}

function scoreAugment(
  augment: TftAugment,
  activeTraits: string[],
  board: string[]
): { score: number; reason: string } {
  let score = 50
  const reasons: string[] = []

  // Boost augments that synergize with active traits
  const descLower = augment.desc.toLowerCase()
  const nameLower = augment.name.toLowerCase()

  for (const trait of activeTraits) {
    const traitLower = trait.toLowerCase()
    if (descLower.includes(traitLower) || nameLower.includes(traitLower)) {
      score += 20
      reasons.push(`与${trait}羁绊协同`)
      break
    }
  }

  // Economy augments are generally strong early
  if (descLower.includes('gold') || descLower.includes('金币') || descLower.includes('interest')) {
    score += 10
    reasons.push('经济增益')
  }

  // Combat augments scale with board size
  if (board.length >= 5 && (descLower.includes('attack') || descLower.includes('damage') || descLower.includes('攻击'))) {
    score += 8
    reasons.push('战斗强化')
  }

  // Reroll augments good with small boards
  if (board.length <= 4 && (descLower.includes('reroll') || descLower.includes('refresh') || descLower.includes('刷新'))) {
    score += 10
    reasons.push('适合重骰')
  }

  return {
    score: Math.min(100, score),
    reason: reasons.length ? reasons.join('、') : '通用增益'
  }
}

export async function recommendAugments(
  state: TftGameState,
  offeredIds?: string[]
): Promise<AugmentRecommendation[]> {
  const data = await getTftData()
  const tier = getTierForStage(state.stage)

  // Filter to offered augments if known, otherwise all augments of correct tier
  const candidates = offeredIds?.length
    ? data.augments.filter((a) => offeredIds.includes(a.id))
    : data.augments.filter((a) => a.tier === tier)

  if (!candidates.length) return []

  const scored = candidates
    .map((augment) => {
      const { score, reason } = scoreAugment(augment, state.activeTraits, state.board)
      return { augment, score, reason }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)

  return scored
}
