import * as https from 'https'

// Riot API regions
export type Region = 'asia' | 'americas' | 'europe' | 'sea'
export type Platform = 'kr' | 'na1' | 'euw1' | 'jp1' | 'tw2' | 'sg2'

const PLATFORM_TO_REGION: Record<Platform, Region> = {
  kr: 'asia', jp1: 'asia', tw2: 'asia', sg2: 'sea',
  na1: 'americas', euw1: 'europe'
}

// Token bucket rate limiter: 20/1s, 100/2min
class RateLimiter {
  private shortQueue: number[] = []  // timestamps within 1s
  private longQueue: number[] = []   // timestamps within 2min

  async wait(): Promise<void> {
    const now = Date.now()
    this.shortQueue = this.shortQueue.filter((t) => now - t < 1000)
    this.longQueue = this.longQueue.filter((t) => now - t < 120000)

    if (this.shortQueue.length >= 20) {
      const wait = 1000 - (now - this.shortQueue[0])
      await new Promise((r) => setTimeout(r, wait + 50))
      return this.wait()
    }
    if (this.longQueue.length >= 100) {
      const wait = 120000 - (now - this.longQueue[0])
      await new Promise((r) => setTimeout(r, wait + 50))
      return this.wait()
    }

    this.shortQueue.push(Date.now())
    this.longQueue.push(Date.now())
  }
}

const limiter = new RateLimiter()

function httpsGet(url: string, apiKey: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'X-Riot-Token': apiKey } }, (res) => {
      let data = ''
      res.on('data', (c) => (data += c))
      res.on('end', () => {
        if (res.statusCode === 200) {
          resolve(JSON.parse(data))
        } else if (res.statusCode === 429) {
          const retry = parseInt(res.headers['retry-after'] ?? '1') * 1000
          setTimeout(() => httpsGet(url, apiKey).then(resolve).catch(reject), retry)
        } else {
          reject(new Error(`Riot API ${res.statusCode}: ${url}`))
        }
      })
    }).on('error', reject)
  })
}

export async function riotGet(
  url: string,
  apiKey: string
): Promise<unknown> {
  await limiter.wait()
  return httpsGet(url, apiKey)
}

export function platformUrl(platform: Platform): string {
  return `https://${platform}.api.riotgames.com`
}

export function regionalUrl(platform: Platform): string {
  return `https://${PLATFORM_TO_REGION[platform]}.api.riotgames.com`
}
