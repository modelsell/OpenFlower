<script setup lang="ts">
import { ElInput } from "element-plus";
import {} from "vue";
withDefaults(defineProps<{}>(), {});

const inputValue = defineModel("value", {
  type: String,
  default: "",
});
const isShowTagInput = ref(false);
const tagInput = ref("");
const tagInputRef = ref<InstanceType<typeof ElInput>>();

const acTags = computed(() => {
  if (!inputValue.value) return;
  const arr = inputValue.value.split(",");
  return arr;
});

const addTag = () => {
  if (!tagInput.value) {
    return;
  } else {
    const tags = acTags.value || [];
    inputValue.value = tags.length
      ? [...tags, tagInput.value.replaceAll(",", "")].join(",")
      : [tagInput.value.replaceAll(",", "")].join(",");
  }
  console.log("inputValue.value", tagInput.value, inputValue.value);
  tagInput.value = "";
  tagInputRef.value?.blur();
};
const removeTag = (tag: string, index: number) => {
  const tags = acTags.value;
  if (!tags) return;
  tags.splice(index, 1);
  inputValue.value = tags.join(",");
};

const showTagInput = () => {
  isShowTagInput.value = true;
  tagInputRef.value?.focus();
};
</script>
<template>
  <div class="flex gap-[10px] items-center">
    <el-tag
      v-for="(tag, i) in acTags"
      :key="i"
      type="danger"
      effect="dark"
      closable
      @close="removeTag(tag, i)"
    >
      {{ tag }}
    </el-tag>
    <div v-if="!isShowTagInput">
      <el-button size="small" type="primary" @click="showTagInput">
        <el-icon><Plus /></el-icon>
      </el-button>
    </div>
    <el-input
      ref="tagInputRef"
      v-model="tagInput"
      v-show="isShowTagInput"
      @blur="isShowTagInput = false"
      @keydown.enter.prevent="addTag"
    />
  </div>
</template>
<style scoped lang="less">
//
</style>
