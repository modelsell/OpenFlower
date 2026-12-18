import type { RouteRecordRaw } from "vue-router"

function Layout() {
  return import("@/layouts/index.vue")
}

const routes: RouteRecordRaw = {
  path: "/openflower",
  alias: "/openmosaic", // Existing admin bookmarks remain valid.
  component: Layout,
  redirect: "/openflower/proxy-sites",
  name: "OpenFlowerConfig",
  meta: {
    title: "站点授权",
    icon: "sidebar-keys",
  },
  children: [
    {
      path: "proxy-sites",
      name: "OpenFlowerProxySites",
      component: () => import("@/views/openflower/proxy-sites.vue"),
      meta: {
        title: "代理站点授权",
        icon: "menu-key",
      },
    },
  ],
}

export default routes
