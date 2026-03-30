import type { LcuConnector } from './connector'
import type { ChampSelectSession } from '@shared/types'

export async function getChampSelectSession(
  lcu: LcuConnector
): Promise<ChampSelectSession | null> {
  try {
    return (await lcu.request('GET', '/lol-champ-select/v1/session')) as ChampSelectSession
  } catch {
    return null
  }
}

export async function applyRunePage(
  lcu: LcuConnector,
  page: { name: string; primaryStyleId: number; subStyleId: number; selectedPerkIds: number[] }
): Promise<void> {
  // Get current page id
  const current = (await lcu.request('GET', '/lol-perks/v1/currentpage')) as { id: number }
  await lcu.request('PUT', `/lol-perks/v1/pages/${current.id}`, {
    ...page,
    isActive: true,
    isEditable: true
  })
}
