import type { RouteRecordRaw } from "vue-router";

const routes: RouteRecordRaw = {
  path: "/function",
  name: "function",
  redirect: "/function/musicConfig",
  meta: {
    title: "多媒体创作",
    icon: "sidebar-client",
  },
  component: () => import("@/layouts/index.vue"),
  children: [
    {
      path: "musicConfig",
      name: "musicConfig",
      component: () => import("@/views/function/musicConfig.vue"),
      meta: {
        title: "音乐生成",
        icon: "menu-history",
      },
    },
    {
      path: "imgManage",
      name: "imgManage",
      component: () => import("@/views/function/imgManage.vue"),
      meta: {
        title: "图像处理",
        icon: "menu-history",
      },
    },
    {
      path: "aiVideo",
      name: "aiVideo",
      component: () => import("@/views/function/aiVideConfig.vue"),
      meta: {
        title: "视频生成配置",
        icon: "menu-history",
      },
    },
    {
      path: "video-list",
      name: "videoList",
      component: () => import("@/views/function/video-list.vue"),
      meta: {
        title: "视频任务",
        icon: "menu-history",
      },
    },
    {
      path: "aiImage",
      name: "aiImage",
      component: () => import("@/views/function/aiImageConfig.vue"),
      meta: {
        title: "图像生成配置",
        icon: "menu-history",
      },
    },
    {
      path: "replicate",
      name: "replicate",
      component: () => import("@/views/function/Replicate.vue"),
      meta: {
        title: "图像增强",
        icon: "menu-history",
      },
    },
    {
      path: "modeling",
      name: "modeling",
      component: () => import("@/views/function/Modeling.vue"),
      meta: {
        title: "3D 建模",
        icon: "menu-history",
      },
    },
  ],
};

export default routes;
