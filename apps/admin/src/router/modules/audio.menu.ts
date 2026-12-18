import type { RouteRecordRaw } from 'vue-router'

function Layout() {
  return import('@/layouts/index.vue')
}

const routes: RouteRecordRaw = {
  path: '/audio',
  component: Layout,
  redirect: '/audio/models',
  name: 'audioMenu',
  meta: {
    title: '音频生成',
    icon: 'Headset',
  },
  children: [
    {
      path: 'models',
      name: 'audioModelManage',
      component: () => import('@/views/suno/audioModels.vue'),
      meta: {
        title: '音频模型配置',
        icon: 'menu-params',
      },
    },
  ],
}

export default routes
