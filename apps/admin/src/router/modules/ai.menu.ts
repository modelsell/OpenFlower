import type { RouteRecordRaw } from "vue-router";

function Layout() {
  return import("@/layouts/index.vue");
}

const routes: RouteRecordRaw = {
  path: "/ai",
  component: Layout,
  redirect: "/ai/list",
  name: "AiMenu",
  meta: {
    title: "对话管理",
    icon: "sidebar-ai",
  },
  children: [
    {
      path: "gitsConfig",
      name: "gitsConfig",
      component: () => import("@/views/models/gptsConfig.vue"),
      meta: { title: "GPTS配置", icon: "menu-key" },
    },
    {
      path: "list",
      name: "chatMenuList",
      component: () => import("@/views/chat/chat.vue"),
      meta: {
        title: "消息管理",
        icon: "menu-chat",
      },
    },
    {
      path: "chatConfig",
      name: "chatConfig",
      component: () => import("@/views/chat/chatConfig.vue"),
      meta: {
        title: "对话配置",
        icon: "menu-chat",
      },
    },
  ],
};

export default routes;
