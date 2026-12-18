import type { RouteRecordRaw } from 'vue-router'

function Layout() {
  return import('@/layouts/index.vue')
}

const routes: RouteRecordRaw = {
  path: '/login',
  component: Layout,
  redirect: '/login/email',
  name: 'RegisterMenu',
  meta: {
    title: '登录与注册',
    icon: 'sidebar-register',
  },
  children: [
    {
      path: 'email',
      name: 'systemMenuEmail',
      component: () => import('@/views/system/email.vue'),
      meta: {
        title: '邮件注册登录',
        icon: 'menu-email',
      },
    },
    {
      path: 'ali-phone',
      name: 'AliPhoneMenu',
      component: () => import('@/views/users/phone.vue'),
      meta: {
        title: '短信验证登录',
        icon: 'menu-message',
      },
    },
  ],
}

export default routes
