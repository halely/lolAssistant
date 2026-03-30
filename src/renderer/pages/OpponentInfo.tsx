import { useState, useEffect, useCallback } from 'react'
import type { MatchSummary } from '../../shared/types'
import type { DragonData } from '../../main/data/dragon'
import type { Platform } from '../../main/api/riot'

interface Props {
  apiKey: string
  platform: Platform
  dragon: DragonData | null
}

export default function OpponentInfo({ apiKey, platform, dragon }: Props): JSX.Element {
  const [summaries, setSummaries] = useState<(MatchSummary | null)[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!apiKey) { setError('请在设置中填写 Riot API Key'); return }
    setLoading(true)
    setError('')
    try {
      const puuids = await window.api.getEnemyPuuids()
      if (!puuids.length) { setError('未检测到对手信息（需在游戏中）'); setLoading(false); return }
      const results = await Promise.all(
        puuids.map((p) => window.api.getMatchSummary(p, apiKey, platform))
      )
      setSummaries(results)
    } catch {
      setError('查询失败，请检查 API Key 和网络')
    }
    setLoading(false)
  }, [apiKey, platform])

  useEffect(() => { load() }, [load])

  const champById = (id: number) =>
    Object.values(dragon?.champions ?? {}).find((c) => Number(c.key) === id)

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontWeight: 'bold', color: '#c89b3c' }}>对手战绩</span>
        <button
          onClick={load}
          disabled={loading}
          style={{ padding: '3px 10px', background: '#1e2a3a', border: '1px solid #333', borderRadius: 4, color: '#ccc', cursor: 'pointer', fontSize: 12 }}
        >
          {loading ? '查询中...' : '刷新'}
        </button>
      </div>

      {error && <div style={{ color: '#f44336', fontSize: 12, marginBottom: 8 }}>{error}</div>}

      {summaries.map((s, i) =>
        s ? <SummaryCard key={i} summary={s} champById={champById} version={dragon?.version ?? ''} />
          : <div key={i} style={{ color: '#666', fontSize: 12, marginBottom: 8 }}>玩家 {i + 1}：数据不可用</div>
      )}

      {!loading && !error && !summaries.length && (
        <div style={{ color: '#666', fontSize: 13 }}>暂无数据</div>
      )}
    </div>
  )
}

function SummaryCard({
  summary, champById, version
}: {
  summary: MatchSummary
  champById: (id: number) => { name: string; id: string } | undefined
  version: string
}): JSX.Element {
  const total = summary.wins + summary.losses
  const wr = total > 0 ? Math.round((summary.wins / total) * 100) : 0
  const isHighThreat = wr >= 60 || summary.recentStreak >= 3

  return (
    <div style={{
      background: '#0d1117',
      border: `1px solid ${isHighThreat ? '#c89b3c' : '#1e2a3a'}`,
      borderRadius: 6,
      padding: '10px 12px',
      marginBottom: 8
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <span style={{ fontWeight: 'bold' }}>
          {summary.summonerName}
          {isHighThreat && <span style={{ color: '#c89b3c', marginLeft: 6, fontSize: 11 }}>⚠ 高威胁</span>}
        </span>
        <span style={{ color: wr >= 55 ? '#f44336' : wr >= 50 ? '#ff9800' : '#4caf50', fontWeight: 'bold' }}>
          {wr}% 胜率
        </span>
      </div>

      <div style={{ display: 'flex', gap: 16, fontSize: 12, color: '#aaa', marginBottom: 6 }}>
        <span>{summary.wins}胜 {summary.losses}负</span>
        <span>KDA {summary.avgKda.toFixed(2)}</span>
        {summary.recentStreak !== 0 && (
          <span style={{ color: summary.recentStreak > 0 ? '#4caf50' : '#f44336' }}>
            {summary.recentStreak > 0 ? `${summary.recentStreak}连胜` : `${Math.abs(summary.recentStreak)}连败`}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', gap: 4 }}>
        {summary.topChampions.map((id) => {
          const champ = champById(id)
          return champ && version ? (
            <img
              key={id}
              src={`https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${champ.id}.png`}
              width={22} height={22}
              title={champ.name}
              style={{ borderRadius: 3 }}
            />
          ) : null
        })}
      </div>
    </div>
  )
}
