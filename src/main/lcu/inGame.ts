import * as https from 'https'
import type { LcuConnector } from '../lcu/connector'

interface LivePlayer {
  summonerName: string
  team: 'ORDER' | 'CHAOS'
  puuid?: string
}

function httpsGetLocal(url: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    https.get(url, { rejectUnauthorized: false }, (res) => {
      let data = ''
      res.on('data', (c) => (data += c))
      res.on('end', () => {
        try { resolve(JSON.parse(data)) } catch { reject(new Error('parse error')) }
      })
    }).on('error', reject)
  })
}

export async function getEnemyPuuids(lcu: LcuConnector): Promise<string[]> {
  try {
    // Get active player name from Game Client API (port 2999)
    const activePlayer = (await httpsGetLocal(
      'https://127.0.0.1:2999/liveclientdata/activeplayer'
    )) as { summonerName: string }

    const allPlayers = (await httpsGetLocal(
      'https://127.0.0.1:2999/liveclientdata/playerlist'
    )) as LivePlayer[]

    const myPlayer = allPlayers.find((p) => p.summonerName === activePlayer.summonerName)
    if (!myPlayer) return []

    const myTeam = myPlayer.team
    const enemies = allPlayers.filter((p) => p.team !== myTeam)

    // Resolve puuids via LCU
    const puuids = await Promise.all(
      enemies.map(async (p) => {
        try {
          const result = (await lcu.request(
            'GET',
            `/lol-summoner/v1/summoners?name=${encodeURIComponent(p.summonerName)}`
          )) as { puuid: string }[]
          return result[0]?.puuid ?? null
        } catch {
          return null
        }
      })
    )

    return puuids.filter((p): p is string => p !== null)
  } catch {
    return []
  }
}
