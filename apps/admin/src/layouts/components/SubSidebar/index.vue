<script lang="ts" setup name="SubSidebar">
import Logo from "../Logo/index.vue";
import SidebarItem from "../SidebarItem/index.vue";
import useSettingsStore from "@/store/modules/settings";
import useMenuStore from "@/store/modules/menu";
import type { Menu } from "#/global";

const settingsStore = useSettingsStore();
const menuStore = useMenuStore();
const currentRoute = useRoute();

const sidebarScrollTop = ref(0);

const menuSections = computed(() => {
  const sections: Array<{
    title: string;
    routes: Menu.recordRaw[];
  }> = [];

  menuStore.sidebarMenus.forEach((route) => {
    if (route.meta?.sidebar === false) {
      return;
    }

    const title = route.meta?.menuSection ?? "";
    const currentSection = sections.at(-1);
    if (!currentSection || currentSection.title !== title) {
      sections.push({
        title,
        routes: [route],
      });
      return;
    }

    currentSection.routes.push(route);
  });

  return sections;
});

function onSidebarScroll(e: Event) {
  sidebarScrollTop.value = (e.target as HTMLElement).scrollTop;
}
</script>

<template>
  <div
    v-if="
      ['side', 'head', 'single'].includes(
        settingsStore.settings.menu.menuMode,
      ) || settingsStore.mode === 'mobile'
    "
    class="sub-sidebar-container"
    :class="{
      'is-collapse':
        settingsStore.mode === 'pc' &&
        settingsStore.settings.menu.subMenuCollapse,
    }"
    @scroll="onSidebarScroll"
  >
    <Logo
      :show-logo="settingsStore.settings.menu.menuMode === 'single'"
      class="sidebar-logo"
      :class="{
        'sidebar-logo-bg': settingsStore.settings.menu.menuMode === 'single',
        shadow: sidebarScrollTop,
      }"
    />
    <!-- 侧边栏模式（无主导航） -->
    <el-menu
      :unique-opened="settingsStore.settings.menu.subMenuUniqueOpened"
      :default-openeds="menuStore.defaultOpenedPaths"
      :default-active="currentRoute.meta.activeMenu || currentRoute.path"
      :collapse="
        settingsStore.mode === 'pc' &&
        settingsStore.settings.menu.subMenuCollapse
      "
      :collapse-transition="false"
      class="admin-menu"
      :class="{
        'is-collapse-without-logo':
          settingsStore.settings.menu.menuMode !== 'single' &&
          settingsStore.settings.menu.subMenuCollapse,
      }"
    >
      <transition-group name="sub-sidebar">
        <section
          v-for="(section, sectionIndex) in menuSections"
          :key="section.title || `section-${sectionIndex}`"
          class="menu-section"
        >
          <div v-if="section.title" class="menu-section__label">
            <span>{{ section.title }}</span>
          </div>
          <SidebarItem
            v-for="(route, routeIndex) in section.routes"
            :key="route.path || routeIndex"
            :item="route"
            :base-path="route.path"
          />
        </section>
      </transition-group>
    </el-menu>
  </div>
</template>

<style lang="scss" scoped>
.sub-sidebar-container {
  overflow: hidden auto;
  overscroll-behavior: contain;
  z-index: 10;

  // firefox隐藏滚动条
  scrollbar-width: none;

  // chrome隐藏滚动条
  &::-webkit-scrollbar {
    display: none;
  }

  width: var(--g-sub-sidebar-width);
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  background-color: var(--g-sub-sidebar-bg);
  box-shadow: 10px 0 10px -10px var(--g-box-shadow-color);
  transition:
    background-color 0.3s,
    var(--el-transition-box-shadow),
    left 0.3s,
    width 0.3s;

  &.is-collapse {
    width: 64px;

    .menu-section__label {
      height: 17px;
      margin: 7px 18px 4px;
      border-bottom: 1px solid var(--g-box-shadow-color);

      span {
        display: none;
      }
    }

    .sidebar-logo {
      &:not(.sidebar-logo-bg) {
        display: none;
      }

      :deep(span) {
        display: none;
      }
    }
  }

  .sidebar-logo {
    transition:
      box-shadow 0.2s,
      background-color 0.3s,
      color 0.3s;
    background-color: var(--g-sub-sidebar-bg);

    &:not(.sidebar-logo-bg) {
      :deep(span) {
        color: var(--g-sub-sidebar-menu-color);
      }
    }

    &.sidebar-logo-bg {
      background-color: var(--g-main-sidebar-bg);
    }

    &.shadow {
      box-shadow: 0 10px 10px -10px var(--g-box-shadow-color);
    }
  }

  .el-menu {
    border-right: 0;
    padding-top: var(--g-sidebar-logo-height);
    transition:
      border-color 0.3s,
      background-color 0.3s,
      color 0.3s,
      padding-top 0.3s;
    background-color: var(--g-sub-sidebar-bg);

    .menu-section {
      padding: 0 6px 6px;

      &:first-child {
        padding-top: 6px;
      }

      & + .menu-section {
        padding-top: 0;
      }
    }

    .menu-section__label {
      height: 24px;
      padding: 6px 12px 2px;
      color: var(--g-sub-sidebar-menu-color);
      font-size: 11px;
      font-weight: 500;
      line-height: 16px;
      letter-spacing: 0.02em;
      opacity: 0.48;
      white-space: nowrap;
      transition:
        height 0.3s,
        margin 0.3s,
        padding 0.3s;
    }

    :deep(.sidebar-item) {
      padding: 0;
    }

    :deep(.el-menu-item),
    :deep(.el-sub-menu__title) {
      height: 40px;
      border-radius: 6px;
      line-height: 40px;
    }

    :deep(.el-menu--inline) {
      margin: 0;
      padding: 2px 0 4px;
      border-radius: 0;
    }

    &:not(.el-menu--collapse) {
      width: inherit;
    }

    &.is-collapse-without-logo {
      padding-top: 0;
    }

    &.el-menu--collapse {
      :deep(.title-icon) {
        margin-right: 0;
      }

      :deep(.el-menu-item),
      :deep(.el-sub-menu__title) {
        span,
        .el-sub-menu__icon-arrow {
          display: none;
        }
      }
    }
  }
}

// 次侧边栏动画
.sub-sidebar-enter-active {
  transition: opacity 0.2s;
}

.sub-sidebar-enter-from,
.sub-sidebar-leave-active {
  opacity: 0;
}

.sub-sidebar-leave-active {
  position: absolute;
}
</style>
