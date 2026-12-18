<script setup lang="ts">
import aiImageConfig from './components/aiImage/aiImageConfig.vue';
import aiImageList from './components/aiImage/aiImageList.vue';
import ModelDisplayConfig from './components/modelDisplay/ModelDisplayConfig.vue';
import { ref } from 'vue';

const activeLabel = ref('绘图配置');

const tabPanels = [
    {
        label: '绘图配置',
        content: aiImageConfig
    },
    {
        label: '模型展示与能力',
        content: ModelDisplayConfig,
        props: { scene: 'image' }
    }
    // {
    //     label: '绘图列表',
    //     content: aiImageList
    // }
];
</script>

<template>
    <div class="flex p-4 w-full">
        <el-card shadow="hover" class="!w-full" :body-style="{ padding: '20px' }">
            <template #header>
                <span>AI绘图</span>
            </template>
            <el-tabs v-model="activeLabel" tab-position="top">
                <el-tab-pane
                    v-for="item in tabPanels"
                    :key="item.label"
                    :label="item.label"
                    :name="item.label"
                >
                    <component
                        v-if="item.content && item.label == activeLabel"
                        :is="item.content"
                        v-bind="item.props || {}"
                    />
                </el-tab-pane>
            </el-tabs>
        </el-card>
    </div>
</template>
<script></script>
