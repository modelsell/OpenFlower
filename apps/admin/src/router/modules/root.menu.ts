import type { RouteRecordRaw } from "vue-router";

const routes: RouteRecordRaw = {
  path: "/control",
  name: "control",
  meta: {
    title: "控制台",
    icon: "sidebar-client",
  },
  component: () => import("@/views/index.vue"),
  children: [],
};

export default routes;
