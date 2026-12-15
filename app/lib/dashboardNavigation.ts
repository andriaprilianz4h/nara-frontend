import { z } from 'zod'

export interface NavigationItem {
  public_id: string
  code: string
  label: string
  icon: string | null
  route_name: string | null
  sort_order: number
  children: NavigationItem[]
}

const item: z.ZodType<NavigationItem> = z.lazy(() => z.object({
  public_id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  icon: z.string().nullable(),
  route_name: z.string().nullable(),
  sort_order: z.number().finite(),
  children: z.array(item)
}))

export function parseNavigation(data: unknown): NavigationItem[] {
  function sort(items: NavigationItem[]): NavigationItem[] {
    return items.sort((a, b) => a.sort_order - b.sort_order || a.code.localeCompare(b.code))
      .map(entry => ({ ...entry, children: sort(entry.children) }))
      .filter(entry => entry.route_name !== null || entry.children.length > 0)
  }
  return sort(z.array(item).parse(data))
}

export function navigationRoute(name: string | null, hasRoute: (name: string) => boolean) {
  if (!name || !/^[a-z][a-z0-9-]*$/.test(name)) return undefined
  const resolved = name === 'account' ? 'akun' : name === 'my-stories' ? 'cerita' : name === 'my-reports' ? 'laporan-saya' : name === 'my-consultations' ? 'konsultasi-saya' : name
  return hasRoute(resolved) ? resolved : undefined
}
