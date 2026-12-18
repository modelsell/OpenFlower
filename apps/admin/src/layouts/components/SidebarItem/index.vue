<script lang="ts" setup name="SidebarItem">
// import SidebarItem from './index.vue'
import { resolveRoutePath } from "@/utils";
import useSettingsStore from "@/store/modules/settings";
import type { Menu } from "#/global";

const props = defineProps({
  item: {
    type: Object as () => Menu.recordRaw,
    required: true,
  },
  basePath: {
    type: String,
    default: "",
  },
});

const settingsStore = useSettingsStore();

// A category with one visible page is a direct entry, without an extra expand step.
const displayItem = computed(() => {
  const children = props.item.children?.filter(child => child.meta?.sidebar !== false);
  if (children?.length !== 1 || children[0].children?.length) return props.item;
  const child = children[0];
  return {
    ...child,
    path: resolveRoutePath(props.item.path ?? '', child.path),
    meta: { ...props.item.meta, ...child.meta, icon: child.meta?.icon || props.item.meta?.icon },
  };
});

const hasChildren = computed(() => {
  let flag = true;
  if (displayItem.value.children) {
    if (displayItem.value.children.every((item) => item.meta?.sidebar === false)) {
      flag = false;
    }
  } else {
    flag = false;
  }
  return flag;
});
</script>

<template>
  <div class="sidebar-item">
    <router-link
      v-if="!hasChildren"
      v-slot="{ href, navigate, isActive, isExactActive }"
      custom
      :to="resolveRoutePath(basePath, displayItem.path)"
    >
      <a
        :href="displayItem.meta?.link ? displayItem.meta.link : href"
        :class="[
          isActive && 'router-link-active',
          isExactActive && 'router-link-exact-active',
        ]"
        :target="displayItem.meta?.link ? '_blank' : '_self'"
        @click="navigate"
      >
        <el-menu-item
          :title="displayItem.meta?.title ?? '[ 无标题 ]'"
          :index="resolveRoutePath(basePath, displayItem.path || '')"
        >
          <el-icon v-if="displayItem.meta?.icon" class="title-icon">
            <svg-icon :name="displayItem.meta.icon" />
          </el-icon>
          <span class="title">{{ displayItem.meta?.title ?? "[ 无标题 ]" }}</span>
        </el-menu-item>
      </a>
    </router-link>
    <el-sub-menu
      v-else
      :title="displayItem.meta?.title ?? '[ 无标题 ]'"
      :index="
        settingsStore.settings.app.routeBaseOn !== 'filesystem'
          ? resolveRoutePath(basePath, displayItem.path)
          : JSON.stringify(displayItem)
      "
    >
      <template #title>
        <el-icon v-if="displayItem.meta?.icon" class="title-icon">
          <svg-icon :name="displayItem.meta.icon" />
        </el-icon>
        <span class="title">{{ displayItem.meta?.title ?? "[ 无标题 ]" }}</span>
      </template>
      <template v-for="route in displayItem.children">
        <SidebarItem
          v-if="route.meta?.sidebar !== false"
          :key="route.path"
          :item="route"
          :base-path="resolveRoutePath(basePath, displayItem.path)"
        />
      </template>
    </el-sub-menu>
  </div>
</template>

<style lang="scss" scoped>
:deep(.el-menu-item),
:deep(.el-menu-item span.title),
:deep(.el-sub-menu__title),
:deep(.el-sub-menu__title span.title) {
  flex: 1;
  vertical-align: inherit;

  /* stylelint-disable-next-line at-rule-no-unknown */
  @include text-overflow;
}

:deep(.el-menu-item) {
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.el-sub-menu),
:deep(.el-menu-item) {
  .title-icon {
    width: 20px;
    font-size: 20px;
    vertical-align: -0.25em;
    transition: transform 0.3s;
    color: unset;
  }

  .title-icon + .title {
    margin-left: 10px;
  }

  &:hover > .title-icon,
  .el-sub-menu__title:hover > .title-icon {
    transform: scale(1.2);
  }
}

a {
  cursor: pointer;
  color: inherit;
  text-decoration: none;
}

.el-sub-menu__title {
  > .badge {
    &-dot {
      right: 40px;
    }

    &-text {
      right: 40px;
    }
  }
}
</style>

<style lang="scss">
.el-menu--inline {
  background-color: transparent !important;

  .el-menu-item,
  .el-sub-menu > .el-sub-menu__title {
    color: var(--g-sub-sidebar-menu-color);
    background-color: transparent !important;

    &:hover {
      color: var(--g-sub-sidebar-menu-hover-color) !important;
      background-color: var(--g-sub-sidebar-menu-hover-bg) !important;
    }
  }
}

.el-menu-item,
.el-sub-menu__title {
  color: var(--g-sub-sidebar-menu-color) !important;
  background: transparent !important;

  &:hover {
    color: var(--g-sub-sidebar-menu-hover-color) !important;
    background-color: var(--g-sub-sidebar-menu-hover-bg) !important;
  }
}

.el-menu-item.is-active,
.el-menu--collapse .el-sub-menu.is-active > .el-sub-menu__title,
.el-sub-menu .el-menu--inline .el-menu-item.is-active {
  color: var(--g-sub-sidebar-menu-color) !important;
  background-color: var(--g-sub-sidebar-menu-hover-bg) !important;
  font-weight: 600;

  .icon,
  .el-sub-menu__icon-arrow {
    color: unset;
  }
}
</style>
