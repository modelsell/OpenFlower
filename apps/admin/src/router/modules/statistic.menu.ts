import type { RouteRecordRaw } from 'vue-router'

function Layout() {
  return import('@/layouts/index.vue')
}

const routes: RouteRecordRaw = {
  path: '/statistic',
  component: Layout,
  redirect: '/statistic/task-failures',
  name: 'StatisticMenu',
  meta: {
    title: '任务监控',
    icon: 'sidebar-client',
  },
  children: [
    {
      path: 'task-failures',
      name: 'StatisticTaskFailures',
      component: () => import('@/views/statistic/task-failures.vue'),
      meta: {
        title: '任务失败详情',
        icon: 'menu-history',
      },
    },
  ],
}

export default routes
