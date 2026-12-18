<script setup lang="ts">
import {} from 'vue'

import tabPanelComponent1 from './repComponents/base.vue'
import tabPanelComponent2 from './repComponents/model.vue'
import tabPanelComponent3 from './repComponents/list.vue'

const tabPanels = [
	{
		name: '基础配置',
		component: tabPanelComponent1,
	},
	{
		name: '模型配置',
		component: tabPanelComponent2,
	},
	{
		name: '创作列表',
		component: tabPanelComponent3,
	},
]
const activeName = ref(tabPanels[0].name)
</script>
<template>
	<div class="flex p-4 w-full">
		<el-card
			shadow="hover"
			class="!w-full"
			:body-style="{ padding: '20px' }">
			<!-- <template #header> </template> -->
			<!-- card body -->
			<el-tabs
				v-model="activeName"
				tab-position="top">
				<el-tab-pane
					v-for="(line, i) in tabPanels"
					:key="i"
					:label="line.name"
					:name="line.name">
					<component
						v-if="line.component && line.name == activeName"
						:is="line.component" />
					<span v-else>没有配置组件嗷~</span>
				</el-tab-pane>
			</el-tabs>
		</el-card>
	</div>
</template>
<style scoped lang="less">
//
</style>
