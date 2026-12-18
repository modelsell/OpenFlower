<script setup lang="ts">
import {} from "vue";

import tabPanelComponent1 from "@/views/mjDraw/proxy.vue";
import tabPanelComponent2 from "@/views/mjDraw/index.vue";
import tabPanelComponent3 from "@/views/mjDraw/drawNotice.vue";
import tabPanelComponent4 from "@/views/system/baidufanyi.vue";
import tabPanelComponent5 from "@/views/mjDraw/mjBatch.vue";

const tabPanels = [
  {
    name: "账号配置",
    component: tabPanelComponent1,
  },
  {
    name: "消耗配置",
    component: tabPanelComponent2,
  },
  {
    name: "绘画单元公告配置",
    component: tabPanelComponent3,
  },
  {
    name: "翻译配置",
    component: tabPanelComponent4,
  },
  {
    name: "批量任务配置",
    component: tabPanelComponent5,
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
