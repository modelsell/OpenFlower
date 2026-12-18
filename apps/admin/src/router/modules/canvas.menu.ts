import type { RouteRecordRaw } from 'vue-router'

function Layout() {
    return import('@/layouts/index.vue')
}

const routes: RouteRecordRaw = {
    path: '/canvas',
    component: Layout,
    redirect: '/canvas/canvas-list',
    name: 'CanvasMenu',
    meta: {
        title: '项目与画布',
        icon: 'sidebar-app',
    },
    children: [
        {
            path: 'canvas-list',
            name: 'canvasList',
            component: () => import('@/views/function/canvas-list.vue'),
            meta: {
                title: '画布列表',
                icon: 'menu-list',
            },
        },
        {
            path: 'team-list',
            name: 'teamList',
            component: () => import('@/views/function/team-list.vue'),
            meta: {
                title: '团队列表',
                icon: 'menu-userlist',
            },
        },
        {
            path: 'showcase',
            name: 'canvasShowcase',
            component: () => import('@/views/function/canvas-showcase.vue'),
            meta: {
                title: '精选推荐',
                icon: 'menu-model',
            },
        },
        {
            path: 'template-list',
            name: 'canvasTemplateList',
            component: () => import('@/views/canvasTemplate/index.vue'),
            meta: {
                title: '画布模板',
                icon: 'menu-model',
            },
        },
    ],
}

export default routes
