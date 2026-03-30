import * as fs from 'fs'
import * as path from 'path'
import { app } from 'electron'
import { riotGet, platformUrl, regionalUrl } from '../api/riot'
import type { Platform } from '../api/riot'
import type { MatchSummary } from '@shared/types'

const CACHE_DIR = path.join(app.getPath('userData'), 'match-cache')
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes

interface MatchDto {
  info: {
    participants: {
      puuid: string
      win: boolean
      kills: number
      deaths: number
      assists: number
      championId: number
    }[]
  }
}

function cacheFile(puuid: string): string {
  return path.join(CACHE_DIR, `${puuid.slice(0, 16)}.json`)
}

function isCacheValid(filePath: string): boolean {
  if (!fs.existsSync(filePath)) return false
  return Date.now() - fs.statSync(filePath).mtimeMs < CACHE_TTL_MS
}

export async function getMatchSummary(
  puuid: string,
  apiKey: string,
  platform: Platform = 'kr'
): Promise<MatchSummary | null> {
  if (!apiKey) return null

  fs.mkdirSync(CACHE_DIR, { recursive: true })
  const file = cacheFile(puuid)
  if (isCacheValid(file)) {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as MatchSummary
  }

  try {
    // Get summoner name via account API
    const account = (await riotGet(
      `${platformUrl(platform)}/lol/summoner/v4/summoners/by-puuid/${puuid}`,
      apiKey
    )) as { name: string }

    // Get last 10 match IDs
    const matchIds = (await riotGet(
      `${regionalUrl(platform)}/lol/match/v5/matches/by-puuid/${puuid}/ids?count=10&type=ranked`,
      apiKey
    )) as string[]

    if (!matchIds.length) return null

    // Fetch all matches in parallel (respects rate limiter via sequential await in riotGet)
    const matches = await Promise.all(
      matchIds.map((id) =>
        riotGet(`${regionalUrl(platform)}/lol/match/v5/matches/${id}`, apiKey)
          .catch(() => null)
      )
    ) as (MatchDto | null)[]

    const valid = matches.filter(Boolean) as MatchDto[]
    if (!valid.length) return null

    let wins = 0
    let totalKda = 0
    const champCount: Record<number, number> = {}
    let streak = 0
    let streakBroken = false

    for (const match of valid) {
      const p = match.info.participants.find((x) => x.puuid === puuid)
      if (!p) continue
      if (p.win) wins++
      const deaths = p.deaths || 1
      totalKda += (p.kills + p.assists) / deaths
      champCount[p.championId] = (champCount[p.championId] ?? 0) + 1

      if (!streakBroken) {
        if (streak === 0) streak = p.win ? 1 : -1
        else if (streak > 0 && p.win) streak++
        else if (streak < 0 && !p.win) streak--
        else streakBroken = true
      }
    }

    const topChampions = Object.entries(champCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id]) => Number(id))

    const summary: MatchSummary = {
      puuid,
      summonerName: account.name,
      wins,
      losses: valid.length - wins,
      avgKda: totalKda / valid.length,
      topChampions,
      recentStreak: streak
    }

    fs.writeFileSync(file, JSON.stringify(summary), 'utf8')
    return summary
  } catch {
    return null
  }
}
