import type { RouteRecordRaw } from 'vue-router'

export interface NavigationSection {
  title: string
  groups: Array<{
    key: string
    title: string
    icon: string
    items: Array<{ path: string; title: string }>
  }>
}

/** Regroup existing pages without changing their URLs, names or components. */
export function buildAdminNavigation(
  modules: RouteRecordRaw[],
  sections: NavigationSection[],
  layout: RouteRecordRaw['component'],
): RouteRecordRaw[] {
  const pages = new Map<string, RouteRecordRaw>()
  for (const parent of modules) {
    if (!parent.children?.length) {
      const { children, ...page } = parent
      pages.set(parent.path, page as RouteRecordRaw)
      continue
    }
    for (const child of parent.children) {
      const path = child.path.startsWith('/') ? child.path : `${parent.path}/${child.path}`
      const inheritedAliases = [parent.alias].flat().filter(Boolean)
        .map(alias => `${alias}/${child.path}`)
      pages.set(path, {
        ...child,
        path,
        ...(inheritedAliases.length ? { alias: [...inheritedAliases, ...[child.alias].flat().filter(Boolean)] as string[] } : {}),
        meta: {
          ...child.meta,
          auth: parent.meta?.auth ?? child.meta?.auth,
          ...(inheritedAliases.length ? { activeMenu: child.meta?.activeMenu || path } : {}),
        },
      } as RouteRecordRaw)
    }
  }

  const usedPaths = new Set<string>()
  const navigation = sections.flatMap(section => section.groups.map(group => {
    const children = group.items.map(item => {
      const page = pages.get(item.path)
      if (!page || usedPaths.has(item.path)) throw new Error(`Invalid admin navigation entry: ${item.path}`)
      usedPaths.add(item.path)
      return { ...page, meta: { ...page.meta, title: item.title } } as RouteRecordRaw
    })
    if (children.length === 1 && children[0].path === '/control') {
      return { ...children[0], meta: { ...children[0].meta, menuSection: section.title } }
    }
    return {
      path: `/manage/${group.key}`,
      name: `AdminNavigation_${group.key}`,
      component: layout,
      redirect: children[0].path,
      meta: { title: group.title, icon: group.icon, menuSection: section.title },
      children,
    } as RouteRecordRaw
  }))
  for (const path of pages.keys()) {
    if (!usedPaths.has(path)) throw new Error(`Admin page missing from navigation: ${path}`)
  }

  // Old category bookmarks still redirect to their original first page.
  // /login remains the sign-in route; its settings pages keep /login/* URLs.
  const legacyCategories = modules.filter(route => route.children?.length && route.path !== '/login')
    .map(({ children, component, ...route }) => ({
      ...route,
      meta: { ...route.meta, sidebar: false, breadcrumb: false },
    } as RouteRecordRaw))
  return [...navigation, ...legacyCategories]
}
