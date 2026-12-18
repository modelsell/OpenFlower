<script setup lang="ts">
import {} from "vue";

import tabPanelComponent1 from "@/views/suno/suno.vue";
import tabPanelComponent2 from "@/views/suno/proxy.vue";
import tabPanelComponent3 from "./musicNotice.vue";
import tabPanelCompoennt4 from "@/views/suno/sunoStyle.vue";
import tabPanelCompoennt5 from "@/views/suno/sunoMood.vue";

const tabPanels = [
  {
    name: "音乐列表",
    component: tabPanelComponent1,
  },
  {
    name: "音乐配置",
    component: tabPanelComponent2,
  },
  {
    name: "音乐单元公告配置",
    component: tabPanelComponent3,
  },
  {
    name: "音乐风格",
    component: tabPanelCompoennt4,
  },
  {
    name: "音乐心情",
    component: tabPanelCompoennt5,
  },
];
const activeName = ref(tabPanels[0].name);
</script>
<template>
  <div class="flex p-4 w-full">
    <el-card shadow="hover" class="!w-full" :body-style="{ padding: '20px' }">
      <!-- <template #header> </template> -->
      <!-- card body -->
      <el-tabs v-model="activeName" tab-position="top">
        <el-tab-pane
          v-for="(line, i) in tabPanels"
          :key="i"
          :label="line.name"
          :name="line.name"
        >
          <component
            v-if="line.component && line.name == activeName"
            :is="line.component"
          />
          <span v-else>没有配置组件嗷~</span>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>
<style scoped lang="less">
//
</style>
