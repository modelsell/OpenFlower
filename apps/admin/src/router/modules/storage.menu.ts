import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw = {
  path: '/storage',
  component: () => import('@/layouts/index.vue'),
  redirect: '/storage/storage',
  name: 'StorageMenu',
  meta: {
    title: '文件存储',
    icon: 'sidebar-storage',
  },
  children: [
    {
      path: 'storage',
      name: 'StorageLocal',
      component: () => import('@/views/storage/storage.vue'),
      meta: {
        title: '存储设置',
        icon: 'menu-folder',
      },
    },
  ],
}

export default routes
