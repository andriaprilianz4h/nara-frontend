import { z } from 'zod'

type Menu = {
  public_id: string
  label: string
  icon: string
  route_name: string | null
  children: Menu[]
}

const menu: z.ZodType<Menu> = z.lazy(() => z.object({
  public_id: z.string().min(1),
  label: z.string().min(1),
  icon: z.string(),
  route_name: z.string().nullable(),
  children: z.array(menu)
}))

const routes = new Map([
  ['dashboard', { name: 'dashboard', permission: 'dashboard.view' }],
  ['account', { name: 'akun', permission: 'account.self' }]
])

export type DashboardLink = {
  id: string
  label: string
  icon: string
  route?: string
  children: DashboardLink[]
}

export function dashboardNavigation(rawPermissions: unknown, rawMenu: unknown, hasRoute: (name: string) => boolean) {
  const permissions = new Set(z.array(z.string()).parse(rawPermissions))
  function map(items: Menu[]): DashboardLink[] {
    return items.flatMap(item => {
      const destination = item.route_name ? routes.get(item.route_name) : undefined
      const route = destination && permissions.has(destination.permission) && hasRoute(destination.name)
        ? destination.name : undefined
      const children = map(item.children)
      return route || children.length ? [{ id: item.public_id, label: item.label, icon: item.icon, route, children }] : []
    })
  }
  return { permissions, links: map(z.array(menu).parse(rawMenu)) }
}
