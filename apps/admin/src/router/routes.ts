import { setupLayouts } from "virtual:meta-layouts";
import generatedRoutes from "virtual:generated-pages";
import type { RouteRecordRaw } from "vue-router";
import UserMenu from "./modules/user.menu";
import SalesMenu from "./modules/sales.menu";
import PackageMenu from "./modules/package.menu";

import OrderMenu from "./modules/order.menu";
import AppMenu from "./modules/app.menu";
import SystemMenu from "./modules/system.menu";
import MjMenu from "./modules/mj.menu";
import AudioMenu from "./modules/audio.menu";
import PayMenu from "./modules/pay.menu";
import ClientMenu from "./modules/client.menu";
import StorageMenu from "./modules/storage.menu";
import SecureMenu from "./modules/secure.menu";
import AiMenu from "./modules/ai.menu";
import LoginMenu from "./modules/login.menu";
import CanvasMenu from "./modules/canvas.menu";
import StatisticMenu from "./modules/statistic.menu";

import type { Route } from "#/global";
import useSettingsStore from "@/store/modules/settings";
import RootMenu from "./modules/root.menu";
import functionMenu from "./modules/function.menu";
import OpenFlowerMenu from "./modules/openflower.menu";

import navigationSections from './navigation.config.json';
import { buildAdminNavigation } from './navigation';

const sidebarMenus = buildAdminNavigation(
  [RootMenu, AiMenu, functionMenu, MjMenu, AudioMenu, CanvasMenu, AppMenu,
    UserMenu, SalesMenu, OrderMenu, PackageMenu, PayMenu, ClientMenu,
    LoginMenu, StorageMenu, SecureMenu, StatisticMenu, OpenFlowerMenu, SystemMenu],
  navigationSections,
  () => import('@/layouts/index.vue'),
);

// 固定路由（默认路由）
export const constantRoutes: RouteRecordRaw[] = [
  {
    path: "/login",
    name: "login",
    component: () => import("@/views/login.vue"),
    meta: {
      title: "登录",
    },
  },
  {
    path: "/:all(.*)*",
    name: "notFound",
    component: () => import("@/views/[...all].vue"),
    meta: {
      title: "找不到页面",
    },
  },
];

// 系统路由
const systemRoutes: RouteRecordRaw[] = [
  {
    path: "/",
    redirect: "/control",
    component: () => import("@/layouts/index.vue"),
    meta: {
      title: () => useSettingsStore().settings.home.title,
      breadcrumb: false,
    },
    children: [
      {
        path: "",
        name: "home",
        redirect: "/control",
        // component: Home,
        // meta: {
        //   title: () => useSettingsStore().settings.home.title,
        //   breadcrumb: false,
        // },
      },
      {
        path: "reload",
        name: "reload",
        component: () => import("@/views/reload.vue"),
        meta: {
          title: "重新加载",
          breadcrumb: false,
        },
      },
      {
        path: "setting",
        name: "personalSetting",
        component: () => import("@/views/personal/setting.vue"),
        meta: {
          title: "个人设置",
          cache: "personalEditPassword",
        },
      },
      {
        path: "edit/password",
        name: "personalEditPassword",
        component: () => import("@/views/personal/edit.password.vue"),
        meta: {
          title: "修改密码",
        },
      },
    ],
  },
];

// 动态路由（异步路由、导航栏路由）
const asyncRoutes: Partial<Route.recordMainRaw>[] = [
  {
    meta: {
      title: "管理后台",
      icon: "sidebar-default",
    },
    children: sidebarMenus,
  },
];

const constantRoutesByFilesystem = generatedRoutes.filter((item) => {
  return item.meta?.enabled !== false && item.meta?.constant === true;
});

const asyncRoutesByFilesystem = setupLayouts(
  generatedRoutes.filter((item) => {
    return (
      item.meta?.enabled !== false &&
      item.meta?.constant !== true &&
      item.meta?.layout !== false
    );
  }),
);

export {
  systemRoutes,
  asyncRoutes,
  constantRoutesByFilesystem,
  asyncRoutesByFilesystem,
};
