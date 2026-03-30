import { useState, useEffect } from 'react'
import type { TftGameState } from '../../main/tft/detector'
import type { AugmentRecommendation } from '../../main/tft/augments'

const TIER_COLORS = { 1: '#9e9e9e', 2: '#ffd700', 3: '#b388ff' }
const TIER_LABELS = { 1: '白银', 2: '黄金', 3: '棱彩' }

export default function TftOverlay(): JSX.Element {
  const [data, setData] = useState<{
    state: TftGameState
    recommendations: AugmentRecommendation[]
  } | null>(null)

  useEffect(() => {
    window.api.onTftAugmentChoice(setData)
  }, [])

  if (!data) {
    return (
      <div style={{ padding: 16, color: '#666', fontSize: 13 }}>
        等待海克斯选择...
      </div>
    )
  }

  const { state, recommendations } = data

  return (
    <div style={{
      background: 'rgba(10, 10, 20, 0.92)',
      borderRadius: 8,
      border: '1px solid #1e2a3a',
      padding: 16,
      userSelect: 'none'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ color: '#c89b3c', fontWeight: 'bold', fontSize: 14 }}>
          海克斯推荐 · {state.stage}
        </span>
        <button
          onClick={() => { setData(null); window.api.hideOverlay() }}
          style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer', fontSize: 16, padding: '0 4px' }}
        >
          ×
        </button>
      </div>

      {/* Recommendations */}
      {recommendations.length === 0 && (
        <div style={{ color: '#666', fontSize: 12 }}>暂无推荐数据</div>
      )}

      {recommendations.map((rec, i) => (
        <AugmentCard key={rec.augment.id} rec={rec} rank={i + 1} />
      ))}

      {/* Active traits hint */}
      {state.activeTraits.length > 0 && (
        <div style={{ marginTop: 10, fontSize: 11, color: '#555' }}>
          当前羁绊：{state.activeTraits.slice(0, 5).join('、')}
        </div>
      )}
    </div>
  )
}

function AugmentCard({ rec, rank }: { rec: AugmentRecommendation; rank: number }): JSX.Element {
  const tierColor = TIER_COLORS[rec.augment.tier]
  const tierLabel = TIER_LABELS[rec.augment.tier]

  return (
    <div style={{
      background: rank === 1 ? 'rgba(200, 155, 60, 0.1)' : 'rgba(255,255,255,0.03)',
      border: `1px solid ${rank === 1 ? '#c89b3c44' : '#1e2a3a'}`,
      borderRadius: 6,
      padding: '8px 10px',
      marginBottom: 6
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <span style={{
          width: 20, height: 20, borderRadius: '50%',
          background: rank === 1 ? '#c89b3c' : '#333',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 11, fontWeight: 'bold', color: rank === 1 ? '#000' : '#888',
          flexShrink: 0
        }}>
          {rank}
        </span>
        <span style={{ fontWeight: 'bold', fontSize: 13, flex: 1 }}>{rec.augment.name}</span>
        <span style={{ color: tierColor, fontSize: 11 }}>{tierLabel}</span>
        <span style={{ color: '#c89b3c', fontSize: 12, fontWeight: 'bold' }}>{rec.score}</span>
      </div>
      <div style={{ fontSize: 11, color: '#888', marginLeft: 28 }}>{rec.reason}</div>
      {rec.augment.desc && (
        <div style={{ fontSize: 10, color: '#555', marginLeft: 28, marginTop: 2, lineHeight: 1.4 }}>
          {rec.augment.desc.slice(0, 80)}{rec.augment.desc.length > 80 ? '...' : ''}
        </div>
      )}
    </div>
  )
}
