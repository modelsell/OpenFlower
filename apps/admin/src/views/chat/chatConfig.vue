<script setup lang="ts">
import {} from "vue";

import tabPanelComponent1 from "@/views/models/key.vue";
import tabPanelComponent2 from "@/views/ai/aiCate.vue";
import tabPanelComponent3 from "@/views/system/interface.vue";
import tabPanelComponent4 from "@/views/ai/globalPre.vue";
import tabPanelComponent5 from "@/views/client/chatBox.vue";
import tabPanelComponent6 from "@/views/client/chatPre.vue";
import ModelDisplayConfig from "@/views/function/components/modelDisplay/ModelDisplayConfig.vue";

const tabPanels = [
  {
    name: "模型展示与能力",
    component: ModelDisplayConfig,
    props: { scene: "chat" },
  },
  {
    name: "渠道配置",
    component: tabPanelComponent1,
  },
  {
    name: "渠道模型分类",
    component: tabPanelComponent2,
  },
  {
    name: "全局配置",
    component: tabPanelComponent3,
  },
  {
    name: "默认预设",
    component: tabPanelComponent4,
  },
  {
    name: "九宫格预设",
    component: tabPanelComponent5,
  },
  {
    name: "快问预设",
    component: tabPanelComponent6,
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
          <component :is="line.component" v-bind="line.props || {}" />
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>
<style scoped lang="less">
//
</style>
