import type { RouteRecordRaw } from "vue-router";

function Layout() {
  return import("@/layouts/index.vue");
}

const routes: RouteRecordRaw = {
  path: "/client",
  component: Layout,
  redirect: "/client/base",
  name: "ClientMenu",
  meta: {
    title: "前台与品牌",
    icon: "sidebar-client",
  },
  children: [
    {
      path: "base",
      name: "ClientBaseConfig",
      component: () => import("@/views/client/base.vue"),
      meta: {
        title: "基础配置",
        icon: "menu-baseconfig",
      },
    },
    {
      path: "downPcConfig",
      name: "downPcConfig",
      component: () => import("@/views/client/downPcConfig.vue"),
      meta: {
        title: "高级配置",
        icon: "menu-baseconfig",
      },
    },
    {
      path: "styleConfig",
      name: "styleConfig",
      component: () => import("@/views/client/styleConfig.vue"),
      meta: {
        title: "样式配置",
        icon: "menu-baseconfig",
      },
    },
    {
      path: "menu",
      name: "ClientMenuConfig",
      component: () => import("@/views/client/menu.vue"),
      meta: {
        title: "动态菜单",
        icon: "menu-menu",
      },
    },
    {
      path: "menu-cate",
      name: "ClientMenuCateConfig",
      component: () => import("@/views/client/menu-cate.vue"),
      meta: {
        title: "菜单分类",
        icon: "menu-menu",
      },
    },
    {
      path: "notice",
      name: "systemMenuNotice",
      component: () => import("@/views/client/notice.vue"),
      meta: {
        title: "公告设置",
        icon: "menu-notice",
      },
    },
    {
      path: "userAgreement",
      name: "userAgreement",
      component: () => import("@/views/client/userAgreement.vue"),
      meta: {
        title: "用户协议",
        icon: "menu-notice",
      },
    },
    {
      path: "privacyAgreement",
      name: "privacyAgreement",
      component: () => import("@/views/client/privacyAgreement.vue"),
      meta: {
        title: "隐私协议",
        icon: "menu-notice",
      },
    },
  ],
};

export default routes;
