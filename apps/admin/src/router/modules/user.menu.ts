import type { RouteRecordRaw } from 'vue-router'

function Layout() {
  return import('@/layouts/index.vue')
}

const routes: RouteRecordRaw = {
  path: '/user',
  component: Layout,
  redirect: '/user/list',
  name: 'userMenu',
  meta: {
    title: '用户与账户',
    icon: 'sidebar-client',
  },
  children: [
    {
      path: 'list',
      name: 'userMenuList',
      component: () => import('@/views/users/index.vue'),
      meta: {
        title: '用户数据列表',
        icon: 'menu-userlist',
      },
    },
    {
      path: 'account-log',
      name: 'AccountLogMenu',
      component: () => import('@/views/users/accountLog.vue'),
      meta: {
        title: '用户账户明细',
        icon: 'menu-account',
      },
    },
    {
      path: 'consumption-log',
      name: 'ConsumptionLogMenu',
      component: () => import('@/views/users/consumption-log.vue'),
      meta: {
        title: '消费记录',
        icon: 'menu-account',
      },
    },
    {
      path: 'register',
      name: 'systemMenuRegister',
      component: () => import('@/views/system/register.vue'),
      meta: {
        title: '用户注册设置',
        icon: 'menu-register',
      },
    },
    {
      path: 'visitor',
      name: 'systemMenuVisitor',
      component: () => import('@/views/client/visitor.vue'),
      meta: {
        title: '访客设置',
        icon: 'menu-visitor',
      },
    },
    {
      path: 'signIn',
      name: 'SignInMenu',
      component: () => import('@/views/users/signIn.vue'),
      meta: {
        title: '签到奖励赠送',
        icon: 'menu-signIn',
      },
    },
    {
      path: 'activation-code',
      name: 'ActivationCodeMenu',
      component: () => import('@/views/users/activationCode.vue'),
      meta: {
        title: '内测激活码管理',
        icon: 'menu-key',
      },
    },
  ],
}

export default routes
