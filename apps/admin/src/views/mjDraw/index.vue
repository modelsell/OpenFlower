<route lang="yaml">
meta:
  title: MJ设置
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from "vue"
import { ElMessage } from "element-plus"
import type { FormInstance, FormRules } from "element-plus"
import apiConfig from "@/api/modules/config"

const formInline = reactive({
  fastMjPriceFree: false, // 快速通道免费
  fastDrawingMjPrice: 0, // 绘图
  fastMixedGraphMjPrice: 0, // 混图
  fastZoomInMjPrice: 0, // 放大
  fastReMjPrice: 0, // 重新
  fastArrowMjPrice: 0, // 箭头
  fastFaceChangeMjPrice: 0, // 换脸
  fastVariantsMjPrice: 0, // 变体
  fastZoomMjPrice: 0, // 缩放
  fastLocalRedrawMjPrice: 0, // 局部重绘
  fastSpellParsingMjPrice: 0, // 咒语解析
  relaxMjPriceFree: true, // 普通模式免费
  relaxDrawingMjPrice: 0, // 绘图
  relaxMixedGraphMjPrice: 0, // 混图
  relaxZoomInMjPrice: 0, // 放大
  relaxReMjPrice: 0, // 重新
  relaxArrowMjPrice: 0, // 箭头
  relaxFaceChangeMjPrice: 0, // 换脸
  relaxVariantsMjPrice: 0, // 变体
  relaxZoomMjPrice: 0, // 缩放
  relaxLocalRedrawMjPrice: 0, // 局部重绘
  relaxSpellParsingMjPrice: 0, // 咒语解析
})

const rules = ref<FormRules>({
  fastDrawingMjPrice: [
    { required: true, trigger: "blur", message: "请填写绘图消耗费用" },
  ],
  fastMixedGraphMjPrice: [
    { required: true, trigger: "blur", message: "请填写混图消耗费用" },
  ],
  fastZoomInMjPrice: [
    { required: true, trigger: "blur", message: "请填写放大消耗费用" },
  ],
  fastReMjPrice: [
    { required: true, trigger: "blur", message: "请填写重新消耗费用" },
  ],
  fastArrowMjPrice: [
    { required: true, trigger: "blur", message: "请填写箭头消耗费用" },
  ],
  fastFaceChangeMjPrice: [
    { required: true, trigger: "blur", message: "请填写换脸消耗费用" },
  ],
  fastVariantsMjPrice: [
    { required: true, trigger: "blur", message: "请填写变体消耗费用" },
  ],
  fastZoomMjPrice: [
    { required: true, trigger: "blur", message: "请填写缩放消耗费用" },
  ],
  fastLocalRedrawMjPrice: [
    { required: true, trigger: "blur", message: "请填写局部重绘消耗费用" },
  ],
  fastSpellParsingMjPrice: [
    { required: true, trigger: "blur", message: "请填写咒语解析消耗费用" },
  ],
  relaxMixedGraphMjPrice: [
    { required: true, trigger: "blur", message: "请填写混图消耗费用" },
  ],
  relaxZoomInMjPrice: [
    { required: true, trigger: "blur", message: "请填写放大消耗费用" },
  ],
  relaxReMjPrice: [
    { required: true, trigger: "blur", message: "请填写重新消耗费用" },
  ],
  relaxArrowMjPrice: [
    { required: true, trigger: "blur", message: "请填写箭头消耗费用" },
  ],
  relaxFaceChangeMjPrice: [
    { required: true, trigger: "blur", message: "请填写换脸消耗费用" },
  ],
  relaxVariantsMjPrice: [
    { required: true, trigger: "blur", message: "请填写变体消耗费用" },
  ],
  relaxZoomMjPrice: [
    { required: true, trigger: "blur", message: "请填写缩放消耗费用" },
  ],
  relaxLocalRedrawMjPrice: [
    { required: true, trigger: "blur", message: "请填写局部重绘消耗费用" },
  ],
  relaxSpellParsingMjPrice: [
    { required: true, trigger: "blur", message: "请填写咒语解析消耗费用" },
  ],
  // dall_e2: [{ required: true, trigger: 'blur', message: '请填写Dall.E2消耗费用' }],
  // dall_e3: [{ required: true, trigger: 'blur', message: '请填写Dall.E3消耗费用' }],
})

const formRef = ref<FormInstance>()

async function queryAllconfig() {
  const res = await apiConfig.queryConfig({
    keys: [
      "fastMjPriceFree",
      "fastDrawingMjPrice",
      "fastMixedGraphMjPrice",
      "fastZoomInMjPrice",
      "fastReMjPrice",
      "fastArrowMjPrice",
      "fastFaceChangeMjPrice",
      "fastVariantsMjPrice",
      "fastZoomMjPrice",
      "fastLocalRedrawMjPrice",
      "fastSpellParsingMjPrice",
      "relaxMjPriceFree",
      "relaxDrawingMjPrice",
      "relaxMixedGraphMjPrice",
      "relaxZoomInMjPrice",
      "relaxReMjPrice",
      "relaxArrowMjPrice",
      "relaxFaceChangeMjPrice",
      "relaxVariantsMjPrice",
      "relaxZoomMjPrice",
      "relaxLocalRedrawMjPrice",
      "relaxSpellParsingMjPrice",
      "dall_e2",
      "dall_e3",
    ],
  })
  Object.assign(formInline, res.data)
}

function handlerUpdateConfig() {
  formRef.value?.validate(async (valid) => {
    if (valid) {
      try {
        await apiConfig.setConfig({ settings: fotmatSetting(formInline) })
        ElMessage.success("变更配置信息成功")
      } catch (error) {}
      queryAllconfig()
    } else {
      ElMessage.error("请填写完整信息")
    }
  })
}

function fotmatSetting(settings: any) {
  return Object.keys(settings).map((key) => {
    return {
      configKey: key,
      configVal: settings[key],
    }
  })
}

onMounted(() => {
  queryAllconfig()
})
</script>

<template>
  <div>
    <page-main>
      <el-alert
        :closable="false"
        show-icon
        title="MJ参数说明"
        description="我们对不同动作设置了不同的扣费标准、绘画我们会扣除绘画积分、此处所有设置都是以绘画积分为基础扣除！"
        type="success"
      />
    </page-main>
    <el-card style="margin: 20px">
      <template #header>
        <div class="flex justify-between">
          <b>MJ参数设置</b>
          <el-button class="button" text @click="handlerUpdateConfig">
            保存设置
          </el-button>
        </div>
      </template>
      <el-form
        ref="formRef"
        :inline="true"
        :rules="rules"
        :model="formInline"
        class="demo-form-inline"
      >
        <h4>Midjourney快速模式绘画配置</h4>
        <el-row>
          <el-col :span="8">
            <el-form-item
              label="免费开放"
              prop="fastMjPriceFree"
              label-width="150"
            >
              <el-switch
                v-model="formInline.fastMjPriceFree"
                active-value="1"
                inactive-value="0"
              />
            </el-form-item>
            <el-form-item
              label="放大操作"
              prop="fastZoomInMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.fastZoomInMjPrice"
                placeholder="2"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="换脸操作"
              prop="fastFaceChangeMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.fastFaceChangeMjPrice"
                placeholder="1"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="局部重绘"
              prop="fastLocalRedrawMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.fastLocalRedrawMjPrice"
                placeholder="2"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item
              label="画图操作"
              prop="fastDrawingMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.fastDrawingMjPrice"
                placeholder="2"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="重新绘制"
              prop="fastReMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.fastReMjPrice"
                placeholder="1"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="变体操作"
              prop="fastVariantsMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.fastVariantsMjPrice"
                placeholder="2"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="咒语解析"
              prop="fastSpellParsingMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.fastSpellParsingMjPrice"
                placeholder="1"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item
              label="混图操作"
              prop="fastMixedGraphMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.fastMixedGraphMjPrice"
                placeholder="1"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="箭头操作"
              prop="fastArrowMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.fastArrowMjPrice"
                placeholder="2"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="缩放操作"
              prop="fastZoomMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.fastZoomMjPrice"
                placeholder="1"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>

        <h4>Midjourney普通模式绘画配置</h4>
        <el-row>
          <el-col :span="8">
            <el-form-item
              label="免费开放"
              prop="relaxMjPriceFree"
              label-width="150"
            >
              <el-switch
                v-model="formInline.relaxMjPriceFree"
                active-value="1"
                inactive-value="0"
              />
            </el-form-item>
            <el-form-item
              label="放大操作"
              prop="relaxZoomInMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.relaxZoomInMjPrice"
                placeholder="2"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="换脸操作"
              prop="relaxFaceChangeMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.relaxFaceChangeMjPrice"
                placeholder="1"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="局部重绘"
              prop="relaxLocalRedrawMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.relaxLocalRedrawMjPrice"
                placeholder="2"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item
              label="画图操作"
              prop="relaxDrawingMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.relaxDrawingMjPrice"
                placeholder="2"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="重新绘制"
              prop="relaxReMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.relaxReMjPrice"
                placeholder="1"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="变体操作"
              prop="relaxVariantsMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.relaxVariantsMjPrice"
                placeholder="2"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="咒语解析"
              prop="relaxSpellParsingMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.relaxSpellParsingMjPrice"
                placeholder="1"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item
              label="混图操作"
              prop="relaxMixedGraphMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.relaxMixedGraphMjPrice"
                placeholder="1"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="箭头操作"
              prop="relaxArrowMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.relaxArrowMjPrice"
                placeholder="2"
                clearable
              />
            </el-form-item>
            <el-form-item
              label="缩放操作"
              prop="relaxZoomMjPrice"
              label-width="150"
            >
              <el-input
                v-model="formInline.relaxZoomMjPrice"
                placeholder="1"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>
        <!--        <h4> -->
        <!--          dallE绘画设置 -->
        <!--        </h4> -->
        <!--        <el-row> -->
        <!--          <el-col :span="8"> -->
        <!--            <el-form-item label="Dall.E2" prop="dall_e2" label-width="150"> -->
        <!--              <el-input v-model="formInline.dall_e2" placeholder="1" clearable /> -->
        <!--            </el-form-item> -->
        <!--          </el-col> -->
        <!--          <el-col :span="8"> -->
        <!--            <el-form-item label="Dall.E3" prop=" dall_e3" label-width="150"> -->
        <!--              <el-input v-model="formInline. dall_e3" placeholder="2" clearable /> -->
        <!--            </el-form-item> -->
        <!--          </el-col> -->
        <!--        </el-row> -->
      </el-form>
    </el-card>
  </div>
</template>

<style>
.demo-form-inline .el-input {
  --el-input-width: 220px;
}

.demo-form-inline .el-select {
  --el-select-width: 220px;
}
</style>
