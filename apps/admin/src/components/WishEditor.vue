<script setup lang="ts">
import { IEditorConfig, IToolbarConfig } from "@wangeditor/editor";
import { Toolbar, Editor } from "@wangeditor/editor-for-vue";
import useUserStore from "@/store/modules/user";

const userStore = useUserStore();

const editorRef = shallowRef();
const valueHtml = defineModel("html", {
  type: String,
});
const toolbarConfig = ref<Partial<IToolbarConfig>>({});
const mode = "default";
type InsertFnType = (url: string, alt: string, href: string) => void;
const editorConfig: Partial<IEditorConfig> = {
  MENU_CONF: {
    uploadImage: {
      server: import.meta.env.VITE_APP_API_BASEURL + "/upload/file",
      fieldName: "file",
      headers: {
        Authorization: `Bearer ${userStore.token}`,
      },
      customInsert(res: any, insertFn: InsertFnType) {
        insertFn(res.data, "图片", res.data);
      },
    },
  },
};
const handleCreated = (editor: any) => {
  editorRef.value = editor;
};
</script>

<template>
  <div style="border: 1px solid #ccc">
    <Toolbar
      style="border-bottom: 1px solid #ccc"
      :editor="editorRef"
      :defaultConfig="toolbarConfig"
      :mode="mode"
    />
    <Editor
      style="height: 500px; overflow-y: hidden"
      v-model="valueHtml"
      :defaultConfig="editorConfig"
      :mode="mode"
      @onCreated="handleCreated"
    />
  </div>
</template>
