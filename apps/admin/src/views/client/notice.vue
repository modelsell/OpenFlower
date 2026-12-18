<route lang="yaml">
meta:
  title: 公告设置
</route>

<script lang="ts" setup>
import { computed, onMounted, reactive, ref } from "vue";
import { ElMessage, ElInput } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";
import { MdEditor } from "md-editor-v3";
import axios from "axios";
import apiConfig from "@/api/modules/config";
import "md-editor-v3/lib/style.css";
import useSettingsStore from "@/store/modules/settings";
import WishEditor from "@/components/WishEditor.vue";
import SettingApi from "@/api/modules/setting";

const settingsStore = useSettingsStore();
const formInline = reactive({
  isAutoOpenNotice: "",
  noticeInfo: "",
  noticeTitle: "",
});

const theme = computed(() => {
  return settingsStore.settings.app.colorScheme;
});

const rules = ref<FormRules>({
  noticeTitle: [{ required: true, trigger: "blur", message: "请填写公告标题" }],
  noticeInfo: [
    { required: true, trigger: "blur", message: "请填写公告具体信息" },
  ],
});
const formRef = ref<FormInstance>();

async function queryAllconfig() {
  const res = await apiConfig.queryConfig({
    keys: ["noticeInfo", "noticeTitle", "isAutoOpenNotice"],
  });
  const { noticeInfo, noticeTitle, isAutoOpenNotice } = res.data;
  noticeInfo &&
    Object.assign(formInline, { noticeInfo, noticeTitle, isAutoOpenNotice });
}

function handlerUpdateConfig() {
  formRef.value?.validate(async (valid) => {
    if (valid) {
      try {
        await apiConfig.setConfig({ settings: fotmatSetting(formInline) });
        ElMessage.success("变更配置信息成功");
      } catch (error) {}
      queryAllconfig();
    } else {
      ElMessage.error("请填写完整信息");
    }
  });
}

const uploadUrl = ref(`${import.meta.env.VITE_APP_API_BASEURL}/upload/file`);

function fotmatSetting(settings: any) {
  return Object.keys(settings).map((key) => {
    return {
      configKey: key,
      configVal: settings[key],
    };
  });
}

onMounted(() => {
  queryAllconfig();
  // getNotice();
});
const noticeTableData = ref<Tp.NoticeRsp[]>([]);
const activeNoticeInfo = ref<Partial<Tp.NoticeRsp>>({});
const isEditNotice = computed(() => {
  const { id } = activeNoticeInfo.value;
  return id ? true : false;
});
const isShowTagInput = ref(false);
const tagInput = ref("");
const tagInputRef = ref<InstanceType<typeof ElInput>>();
const activeNoticeTags = computed(() => {
  return activeNoticeInfo.value.tags?.split(",");
});
const noticeState = reactive({
  page: 1,
});
const noticeCount = ref(0);
const drawShow = ref(false);
const getNotice = async () => {
  const resp = await SettingApi.queryNotice(noticeState.page);
  noticeTableData.value = resp.data.rows;
  noticeCount.value = resp.data.count;
};
watchEffect(() => {
  getNotice();
});
const acNotice = async (
  type: "del" | "edit" | "add",
  info: Partial<Tp.NoticeRsp> = {}
) => {
  activeNoticeInfo.value = {
    ...info,
  };
  if (type == "edit") {
    drawShow.value = true;
  } else if (type == "del" && info.id) {
    await SettingApi.delNotice(info.id);
    getNotice();
    ElMessage.success("删除成功");
  }
  if (type == "add") {
    drawShow.value = true;
    activeNoticeInfo.value = {};
  }
};
const removeTag = (tag: string, index: number) => {
  const tags = activeNoticeTags.value;
  if (!tags) return;
  tags.splice(index, 1);
  activeNoticeInfo.value.tags = tags.join(",");
};
const showTagInput = () => {
  isShowTagInput.value = true;
  tagInputRef.value?.focus();
};
const addTag = () => {
  if (!tagInput.value) {
    return;
  } else {
    const tags = activeNoticeTags.value || [];
    activeNoticeInfo.value.tags = [
      ...tags,
      tagInput.value.replaceAll(",", ""),
    ].join(",");
  }
  tagInput.value = "";
};

const saveNoticeInfo = async () => {
  if (isEditNotice.value) {
    const { id } = activeNoticeInfo.value;
    id && (await SettingApi.upNotice(id, activeNoticeInfo.value));
  } else {
    await SettingApi.addNotice(activeNoticeInfo.value);
  }
  ElMessage.success("操作成功");
  getNotice();
  drawShow.value = false;
};
</script>

<template>
  <div>
    <page-main>
      <el-alert
        :closable="false"
        show-icon
        title="公告设置说明"
        description="这里的公告设置是对应用户端的公告页面的、你可以使用MD语法或直接使用Html标签进行发布、您也可以直接粘贴上传图片、作为图床使用、其他地方比如上传商品等地方的图片也可以暂时在此作为临时方案。"
        type="success"
      />
    </page-main>
    <el-card style="margin: 20px">
      <template #header>
        <div class="flex justify-between">
          <b>公共公告设置</b>
          <div class="flex">
            <el-button class="button" text @click="handlerUpdateConfig">
              保存设置
            </el-button>
            <el-button type="primary" class="button" @click="acNotice('add')">
              新增公告
            </el-button>
          </div>
        </div>
      </template>
      <el-form
        ref="formRef"
        :rules="rules"
        :model="formInline"
        label-width="120px"
      >
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="10">
            <el-form-item label="公告标题" prop="noticeTitle">
              <el-input
                v-model="formInline.noticeTitle"
                :rows="1"
                placeholder="公告标题"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :offset="2" :xs="24" :md="20" :lg="15" :xl="10">
            <el-form-item label="自动打开公告" prop="isAutoOpenNotice">
              <el-tooltip
                content="设为自动打开则网站初始化会打开、用户仍可以选择24小时不再查看、选择关闭则不会主动打开！"
                placement="top"
                :show-after="500"
              >
                <el-switch
                  v-model="formInline.isAutoOpenNotice"
                  active-value="1"
                  inactive-value="0"
                />
              </el-tooltip>
            </el-form-item>
            <el-col :xs="24" :md="20" :lg="15" :xl="12" />
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24"> </el-col>
        </el-row>
      </el-form>
      <el-table :data="noticeTableData" border>
        <el-table-column label="id" prop="id" />
        <el-table-column label="排序" prop="order" />
        <el-table-column label="标题" prop="title" />
        <el-table-column label="标签" prop="tags" />
        <el-table-column label="创建时间" prop="createdAt" />
        <el-table-column label="操作" prop="id" fixed="right">
          <template #default="scope">
            <el-popconfirm
              title="确认删除本条公告吗？"
              @confirm="acNotice('del', scope.row)"
            >
              <template #reference>
                <el-button type="danger" size="small">
                  删除
                  <!-- scope.row -->
                </el-button>
              </template>
            </el-popconfirm>
            <el-button
              type="primary"
              size="small"
              @click="acNotice('edit', scope.row)"
              >修改</el-button
            >
          </template>
        </el-table-column>
      </el-table>
      <div class="flex justify-end">
        <el-pagination
          layout="prev, pager, next"
          :page-size="10"
          :total="noticeCount"
          @change="
            (n) => {
              noticeState.page = n;
            }
          "
        />
      </div>
    </el-card>
    <el-drawer v-model="drawShow" title="公告" :size="800">
      <div class="flex flex-col w-full overflow-hidden">
        <el-form :model="activeNoticeInfo">
          <el-form-item label="标题">
            <el-input v-model="activeNoticeInfo.title" />
          </el-form-item>
          <el-form-item label="排序">
            <el-input v-model="activeNoticeInfo.order" />
          </el-form-item>
          <el-form-item label="标签">
            <div class="flex space-x-[15px] items-center flex-wrap">
              <el-tag
                v-for="(tag, i) in activeNoticeTags"
                :key="i"
                type="danger"
                effect="dark"
                closable
                @close="removeTag(tag, i)"
              >
                {{ tag }}
              </el-tag>
              <div class="flex items-center">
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
            </div>
          </el-form-item>
          <el-form-item label="内容">
            <WishEditor v-model:html="activeNoticeInfo.content" />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button type="primary" @click="saveNoticeInfo">{{
          isEditNotice ? "更新" : "创建"
        }}</el-button>
      </template>
    </el-drawer>
  </div>
</template>
