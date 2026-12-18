import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw = {
  path: '/mj',
  component: () => import('@/layouts/index.vue'),
  redirect: '/mj/draw',
  name: 'MjMenu',
  meta: {
    title: '图像生成',
    icon: 'sidebar-mj',
  },
  children: [
    {
      path: 'draw',
      name: 'mjDrawManage',
      component: () => import('@/views/mjDraw/draw.vue'),
      meta: {
        title: '绘图历史',
        icon: 'menu-history',
      },
    },
    {
      path: 'mjDrawConig',
      name: 'mjDrawConig',
      component: () => import('@/views/mjDraw/mjDrawConig.vue'),
      meta: {
        title: '绘画配置',
        icon: 'menu-history',
      },
    },
    {
      path: 'lexiconConig',
      name: 'lexiconConig',
      component: () => import('@/views/mjDraw/lexiconConig.vue'),
      meta: {
        title: '词库配置',
        icon: 'menu-history',
      },
    },
    {
      path: 'galleryConig',
      name: 'galleryConig',
      component: () => import('@/views/mjDraw/galleryConig.vue'),
      meta: {
        title: '画廊配置',
        icon: 'menu-history',
      },
    },
    {
      path: 'midjourney',
      name: 'MjMenuList',
      component: () => import('@/views/chat/midjourney.vue'),
      meta: {
        title: '画廊推荐配置',
        icon: 'menu-midjourney',
      },
    },
  ],
}

export default routes
