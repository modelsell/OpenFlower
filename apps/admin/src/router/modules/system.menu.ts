import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw = {
  path: '/system',
  component: () => import('@/layouts/index.vue'),
  redirect: '/system/base',
  name: 'systemMenu',
  meta: {
    title: '系统维护',
    icon: 'sidebar-system',
  },
  children: [
    {
      path: 'base',
      name: 'systemMenuBase',
      component: () => import('@/views/system/base.vue'),
      meta: {
        title: '百度统计设置',
        icon: 'menu-baidutongji',
      },
    },
    {
      path: 'copyright',
      name: 'copyrightConfig',
      component: () => import('@/views/system/copyright.vue'),
      meta: {
        title: '后台版权信息',
        icon: 'menu-copyright',
      },
    },
    {
      path: 'upgrade',
      name: 'upgradeConfig',
      component: () => import('@/views/system/upgrade.vue'),
      meta: {
        title: '迁移助手',
        icon: 'menu-qianyizhushou',
      },
    },
  ],
}

export default routes
