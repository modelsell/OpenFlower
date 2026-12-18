<script setup lang="ts">
import {} from "vue";

import { copyText } from "@/utils/format";

const show = defineModel("show", {
  type: Boolean,
  default: false,
});
const props = defineProps<{
  renderState?: {
    html: string;
    css: string;
    js: string;
  };
}>();

const fullHtml = ref("");
watchEffect(() => {
  if (!show.value || !props.renderState) return;
  const { html, css, js } = props.renderState;
  // Build source as text. Only the sandboxed document parses or executes the example.
  const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob: https:; base-uri 'none'; form-action 'none'";
  fullHtml.value = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${policy}"><style>${css}</style>${html}<script>${js}<\/script>`;
});

const cvHtml = () => {
  copyText({
    text: fullHtml.value,
  });
  window.$message?.success("复制成功");
};
</script>
<template>
  <n-modal type="info" v-model:show="show">
    <div class="w-[80%]">
      <n-card>
        <template #header>
          <div class="flex items-center space-x-2">
            <span>预览代码</span>
            <n-button @click="cvHtml" type="primary">复制</n-button>
          </div>
        </template>
        <div class="flex min-h-[500px]">
          <div class="h-full w-[calc(100%-80%)] pr-5">
            <textarea class="w-full min-h-[500px]" v-model="fullHtml" />
          </div>
          <iframe :srcdoc="fullHtml" sandbox="allow-scripts" referrerpolicy="no-referrer" title="代码预览" class="w-[80%] min-h-[500px]"></iframe>
        </div>
      </n-card>
    </div>
  </n-modal>
</template>
<style scoped lang="">
/*  */
</style>
