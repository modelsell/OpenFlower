<script setup lang="ts">
import { ElMessage, type FormInstance } from "element-plus"
import apiConfig from "@/api/modules/config"

const formRef = ref<FormInstance>()

const imageConfig = reactive<{
  imgFluxStatus: string
  imgFluxUrl: string
  imgFluxToken: string
  imgFluxPrice: number
  imgGptImagePrice: number
  imgGptImage2Price: number
  imgGptImage2Url: string
  imgGptImage2Token: string
  imgFluxDev11Price: number
  imgFluxPro11Price: number
  imgFluxKontextMaxPrice: number
  imgFluxKontextProPrice: number
  imgQwenImagePrice: number
  imgQwenImageUrl: string
  imgQwenImageToken: string
  imgQwenImage2Price: number
  imgQwenImage2ProPrice: number
  imgSeedream40Price: number
  imgSeedream45Price: number
  imgSeedream50Price: number
  imgSeedream55Price: number
  imgMultiAnglePrice: number
  imgMultiAngleApiKey: string
  imgWanxWatermarkUrl: string
  imgWanxWatermarkApiKey: string
  imgWanxWatermarkPrice: number
  imgNanoBananaPrice: number
  imgNanoBananaProPrice: number
  imgNanoBanana2Price: number
  imgNanoBanana21Price: number
  imgNanoBanana2LitePrice: number
  imgSeedream50LitePrice: number
  imgSeedream50FlashPrice: number
  imgSeedream50ProPrice: number
  imgWan27Price: number
  imgWan26Price: number
  imgWan25Price: number
  imgFlux2KleinPrice: number
  imgZImageTurboPrice: number
  imgNanoBananaStatus: string
  imgNanoBananaUrl: string
  imgNanoBananaToken: string
  imgNanoBananaProStatus: string
  imgNanoBananaProUrl: string
  imgNanoBananaProToken: string
  imgFluxSchnellPrice: number
  imgGptImageUrl: string
  imgGptImageToken: string
  imgSeedreamUrl: string
  imgSeedreamToken: string
  imgMultiAngleUrl: string
  imgFocusSegmentApiKey: string
  imgFocusSegmentVlmUrl: string
  imgFocusSegmentVlmModel: string
  imgFocusSegmentPrice: number
}>({
  imgFluxStatus: "0",
  imgFluxUrl: "",
  imgFluxToken: "",
  imgFluxPrice: 0,
  imgGptImagePrice: 0,
  imgGptImage2Price: 0,
  imgGptImage2Url: "",
  imgGptImage2Token: "",
  imgFluxDev11Price: 0,
  imgFluxPro11Price: 0,
  imgFluxKontextMaxPrice: 0,
  imgFluxKontextProPrice: 0,
  imgQwenImagePrice: 0,
  imgQwenImageUrl: "",
  imgQwenImageToken: "",
  imgQwenImage2Price: 0,
  imgQwenImage2ProPrice: 0,
  imgSeedream40Price: 0,
  imgSeedream45Price: 0,
  imgSeedream50Price: 0,
  imgSeedream55Price: 0,
  imgMultiAnglePrice: 0,
  imgMultiAngleApiKey: "",
  imgWanxWatermarkUrl: "",
  imgWanxWatermarkApiKey: "",
  imgWanxWatermarkPrice: 0,
  imgNanoBananaPrice: 0,
  imgNanoBananaProPrice: 0,
  imgNanoBanana2Price: 0,
  imgNanoBanana21Price: 0,
  imgNanoBanana2LitePrice: 0,
  imgSeedream50LitePrice: 0,
  imgSeedream50FlashPrice: 0,
  imgSeedream50ProPrice: 0,
  imgWan27Price: 0,
  imgWan26Price: 0,
  imgWan25Price: 0,
  imgFlux2KleinPrice: 0,
  imgZImageTurboPrice: 0,
  imgNanoBananaStatus: "0",
  imgNanoBananaUrl: "",
  imgNanoBananaToken: "",
  imgNanoBananaProStatus: "0",
  imgNanoBananaProUrl: "",
  imgNanoBananaProToken: "",
  imgFluxSchnellPrice: 0,
  imgGptImageUrl: "",
  imgGptImageToken: "",
  imgSeedreamUrl: "",
  imgSeedreamToken: "",
  imgMultiAngleUrl: "",
  imgFocusSegmentApiKey: "",
  imgFocusSegmentVlmUrl: "",
  imgFocusSegmentVlmModel: "",
  imgFocusSegmentPrice: 0,
})

const latestImageModelPrices: Array<{ key: keyof typeof imageConfig; label: string }> = [
  { key: 'imgNanoBanana21Price', label: 'Nano Banana 2.1' },
  { key: 'imgSeedream50FlashPrice', label: 'Seedream 5.0 Flash' },
  { key: 'imgSeedream50ProPrice', label: 'Seedream 5.0 Pro' },
]

const waveSpeedPriceMetadata: Array<{ key: keyof typeof imageConfig; label: string }> = [
  { key: 'imgNanoBanana2Price', label: 'Nano Banana 2' },
  { key: 'imgNanoBanana2LitePrice', label: 'Nano Banana 2 Lite' },
  { key: 'imgSeedream50LitePrice', label: 'Seedream 5 Lite' },
  { key: 'imgWan27Price', label: 'WAN 2.7' },
  { key: 'imgWan26Price', label: 'WAN 2.6' },
  { key: 'imgWan25Price', label: 'WAN 2.5' },
  { key: 'imgFlux2KleinPrice', label: 'FLUX 2 Klein' },
  { key: 'imgZImageTurboPrice', label: 'Z-Image Turbo' },
]

const queryAllconfig = async () => {
  const res = await apiConfig.queryConfig({
    keys: Object.keys(imageConfig),
  })
  Object.assign(imageConfig, res.data)
}

const fotmatSetting = (settings: any) => {
  return Object.keys(settings).map((key) => {
    return {
      configKey: key,
      configVal: settings[key],
    }
  })
}

function updateConfig() {
  formRef.value?.validate(async (valid) => {
    if (valid) {
      try {
        await apiConfig.setConfig({ settings: fotmatSetting(imageConfig) })
        ElMessage.success("变更配置信息成功")
      } catch (error) {}
      queryAllconfig()
    } else {
      ElMessage.error("请填写完整信息")
    }
  })
}

onMounted(() => {
  queryAllconfig()
})

watchEffect(() => {
  console.log("aiImageConfig")
})
</script>

<template>
  <el-card>
    <el-form :model="imageConfig" label-width="140px" ref="formRef">
      <el-collapse>
        <el-alert
          title="WaveSpeed 图片模型统一通过用户自有 Key 调用；以下积分仅作为管理与展示元数据，不会扣除平台余额。"
          type="info"
          :closable="false"
          show-icon
          style="margin-bottom: 16px"
        />
        <el-collapse-item title="WaveSpeed 模型价格元数据" name="wavespeed">
          <el-row :gutter="20">
            <el-col v-for="item in waveSpeedPriceMetadata" :key="item.key" :span="12">
              <el-form-item :label="item.label" :prop="item.key">
                <el-input v-model="imageConfig[item.key]" type="number" placeholder="展示积分" />
              </el-form-item>
            </el-col>
          </el-row>
        </el-collapse-item>
        <el-collapse-item title="最新图像模型积分配置" name="latest-image-models">
          <el-row :gutter="20">
            <el-col v-for="item in latestImageModelPrices" :key="item.key" :span="12">
              <el-form-item :label="item.label" :prop="item.key">
                <el-input v-model="imageConfig[item.key]" type="number" placeholder="消耗积分数" />
              </el-form-item>
            </el-col>
          </el-row>
        </el-collapse-item>
        <!-- Flux 家族配置 -->
        <el-collapse-item title="Flux 家族配置" name="flux">
          <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
            <h4 style="margin-top: 0; color: #409EFF; margin-bottom: 15px;">通用通道配置 (所有 Flux 模型共用)</h4>
            <el-form-item label="全局状态" prop="imgFluxStatus">
              <el-switch
                v-model="imageConfig.imgFluxStatus"
                active-value="1"
                inactive-value="0"
              />
            </el-form-item>
            <el-form-item label="接口代理地址" prop="imgFluxUrl">
              <el-input
                v-model="imageConfig.imgFluxUrl"
                placeholder="例如：https://api.openai-hk.com"
              />
            </el-form-item>
            <el-form-item label="API Key" prop="imgFluxToken">
              <el-input
                v-model="imageConfig.imgFluxToken"
                placeholder="请输入接口对应的 API Key"
              />
            </el-form-item>
          </div>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="消耗积分" prop="imgFluxPrice">
                <el-input
                  v-model="imageConfig.imgFluxPrice"
                  type="number"
                  placeholder="消耗积分数"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="消耗积分" prop="imgFluxDev11Price">
                <el-input
                  v-model="imageConfig.imgFluxDev11Price"
                  type="number"
                  placeholder="消耗积分数"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="消耗积分" prop="imgFluxPro11Price">
                <el-input
                  v-model="imageConfig.imgFluxPro11Price"
                  type="number"
                  placeholder="消耗积分数"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="消耗积分" prop="imgFluxSchnellPrice">
                <el-input
                  v-model="imageConfig.imgFluxSchnellPrice"
                  type="number"
                  placeholder="消耗积分数"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="消耗积分" prop="imgFluxKontextMaxPrice">
                <el-input
                  v-model="imageConfig.imgFluxKontextMaxPrice"
                  type="number"
                  placeholder="消耗积分数"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="消耗积分" prop="imgFluxKontextProPrice">
                <el-input
                  v-model="imageConfig.imgFluxKontextProPrice"
                  type="number"
                  placeholder="消耗积分数"
                />
              </el-form-item>
            </el-col>
          </el-row>
        </el-collapse-item>

        <!-- Qwen Image 家族配置 -->
        <el-collapse-item title="Qwen Image 家族配置" name="qwen">
          <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
            <h4 style="margin-top: 0; color: #409EFF; margin-bottom: 15px;">通用通道配置 (所有 Qwen 模型共用)</h4>
            <el-form-item label="接口代理地址" prop="imgQwenImageUrl">
              <el-input
                v-model="imageConfig.imgQwenImageUrl"
                placeholder="默认：https://dashscope.aliyuncs.com"
              />
            </el-form-item>
            <el-form-item label="API Key" prop="imgQwenImageToken">
              <el-input
                v-model="imageConfig.imgQwenImageToken"
                placeholder="请输入接口对应的 API Key"
              />
            </el-form-item>
          </div>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="消耗积分" prop="imgQwenImagePrice">
                <el-input
                  v-model="imageConfig.imgQwenImagePrice"
                  type="number"
                  placeholder="消耗积分数"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="消耗积分" prop="imgQwenImage2Price">
                <el-input
                  v-model="imageConfig.imgQwenImage2Price"
                  type="number"
                  placeholder="消耗积分数"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="消耗积分" prop="imgQwenImage2ProPrice">
                <el-input
                  v-model="imageConfig.imgQwenImage2ProPrice"
                  type="number"
                  placeholder="消耗积分数"
                />
              </el-form-item>
            </el-col>
          </el-row>
        </el-collapse-item>

        <!-- GPT Image 家族配置 -->
        <el-collapse-item title="GPT Image 家族配置" name="gpt">
          <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
            <h4 style="margin-top: 0; color: #409EFF; margin-bottom: 15px;">GPT Image 1.5 配置</h4>
            <el-form-item label="接口代理地址" prop="imgGptImageUrl">
              <el-input v-model="imageConfig.imgGptImageUrl" placeholder="例如：https://api.openai-hk.com" />
            </el-form-item>
            <el-form-item label="API Key" prop="imgGptImageToken">
              <el-input v-model="imageConfig.imgGptImageToken" placeholder="请输入 API Key" />
            </el-form-item>
            <el-form-item label="单次消耗积分" prop="imgGptImagePrice">
              <el-input v-model="imageConfig.imgGptImagePrice" type="number" placeholder="消耗积分数" />
            </el-form-item>
          </div>

          <div style="background: #f8f9fa; padding: 15px; border-radius: 8px;">
            <h4 style="margin-top: 0; color: #409EFF; margin-bottom: 15px;">GPT Image 2 / 2.5 / 2.6 配置</h4>
            <p style="color: #606266; margin-bottom: 15px;">Sunburst、Flare 共用此通道与基础积分设置。2.6 任务按输出数量 n × 基础积分扣除；GIF、SVG 能力以通道权限为准。</p>
            <el-form-item label="接口代理地址" prop="imgGptImage2Url">
              <el-input v-model="imageConfig.imgGptImage2Url" placeholder="例如：https://api.modelsell.com" />
            </el-form-item>
            <el-form-item label="API Key" prop="imgGptImage2Token">
              <el-input v-model="imageConfig.imgGptImage2Token" placeholder="请输入 API Key" />
            </el-form-item>
            <el-form-item label="基础消耗积分" prop="imgGptImage2Price">
              <el-input v-model="imageConfig.imgGptImage2Price" type="number" placeholder="消耗积分数" />
            </el-form-item>
          </div>
        </el-collapse-item>

        <!-- Seedream 家族配置 -->
        <el-collapse-item title="Seedream 家族配置" name="seedream">
          <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
            <h4 style="margin-top: 0; color: #409EFF; margin-bottom: 15px;">通用通道配置 (所有 Seedream 模型共用)</h4>
            <el-form-item label="接口代理地址" prop="imgSeedreamUrl">
              <el-input
                v-model="imageConfig.imgSeedreamUrl"
                placeholder="例如：https://api.openai-hk.com"
              />
            </el-form-item>
            <el-form-item label="API Key" prop="imgSeedreamToken">
              <el-input
                v-model="imageConfig.imgSeedreamToken"
                placeholder="请输入接口对应的 API Key"
              />
            </el-form-item>
          </div>

          <el-row :gutter="20">
            <el-col :span="8">
              <el-form-item label="消耗积分" prop="imgSeedream40Price">
                <el-input
                  v-model="imageConfig.imgSeedream40Price"
                  type="number"
                  placeholder="消耗积分数"
                />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="消耗积分" prop="imgSeedream45Price">
                <el-input
                  v-model="imageConfig.imgSeedream45Price"
                  type="number"
                  placeholder="消耗积分数"
                />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="消耗积分" prop="imgSeedream50Price">
                <el-input
                  v-model="imageConfig.imgSeedream50Price"
                  type="number"
                  placeholder="消耗积分数"
                />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="Seedream 5.5 积分" prop="imgSeedream55Price">
            <el-input v-model="imageConfig.imgSeedream55Price" type="number" placeholder="消耗积分数" />
          </el-form-item>
        </el-collapse-item>

        <!-- Nano Banana 家族配置 -->
        <el-collapse-item title="Nano Banana 家族配置" name="nano">
          <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
            <h4 style="margin-top: 0; color: #409EFF; margin-bottom: 15px;">Nano Banana (标准版) 配置</h4>
            <el-form-item label="全局状态" prop="imgNanoBananaStatus">
              <el-switch v-model="imageConfig.imgNanoBananaStatus" active-value="1" inactive-value="0" />
            </el-form-item>
            <el-form-item label="接口代理地址" prop="imgNanoBananaUrl">
              <el-input v-model="imageConfig.imgNanoBananaUrl" placeholder="例如：https://api.openai-hk.com" />
            </el-form-item>
            <el-form-item label="API Key" prop="imgNanoBananaToken">
              <el-input v-model="imageConfig.imgNanoBananaToken" placeholder="请输入 API Key" />
            </el-form-item>
            <el-form-item label="单次消耗积分" prop="imgNanoBananaPrice">
              <el-input v-model="imageConfig.imgNanoBananaPrice" type="number" placeholder="消耗积分数" />
            </el-form-item>
          </div>

          <div style="background: #f8f9fa; padding: 15px; border-radius: 8px;">
            <h4 style="margin-top: 0; color: #409EFF; margin-bottom: 15px;">Nano Banana Pro 配置</h4>
            <el-form-item label="全局状态" prop="imgNanoBananaProStatus">
              <el-switch v-model="imageConfig.imgNanoBananaProStatus" active-value="1" inactive-value="0" />
            </el-form-item>
            <el-form-item label="接口代理地址" prop="imgNanoBananaProUrl">
              <el-input v-model="imageConfig.imgNanoBananaProUrl" placeholder="例如：https://api.openai-hk.com" />
            </el-form-item>
            <el-form-item label="API Key" prop="imgNanoBananaProToken">
              <el-input v-model="imageConfig.imgNanoBananaProToken" placeholder="请输入 API Key" />
            </el-form-item>
            <el-form-item label="单次消耗积分" prop="imgNanoBananaProPrice">
              <el-input v-model="imageConfig.imgNanoBananaProPrice" type="number" placeholder="消耗积分数" />
            </el-form-item>
          </div>
        </el-collapse-item>

        <!-- 其他图像处理与拓展配置 -->
        <el-collapse-item title="图像拓展与处理配置" name="extra">
          <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
            <h4 style="margin-top: 0; color: #67C23A; margin-bottom: 15px;">多角度生成 (Multi-Angle)</h4>
            <el-form-item label="接口代理地址" prop="imgMultiAngleUrl">
              <el-input v-model="imageConfig.imgMultiAngleUrl" placeholder="默认：https://fal.run/fal-ai/qwen-image-edit-2511-multiple-angles" />
            </el-form-item>
            <el-form-item label="API Key" prop="imgMultiAngleApiKey">
              <el-input v-model="imageConfig.imgMultiAngleApiKey" placeholder="请输入接口对应的 API Key" />
            </el-form-item>
            <el-form-item label="单次消耗积分" prop="imgMultiAnglePrice">
              <el-input v-model="imageConfig.imgMultiAnglePrice" type="number" placeholder="消耗积分数" />
            </el-form-item>
          </div>

          <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
            <h4 style="margin-top: 0; color: #67C23A; margin-bottom: 15px;">焦点编辑 (Focus Segment)</h4>
            <el-form-item label="VLM 接口地址" prop="imgFocusSegmentVlmUrl">
              <el-input v-model="imageConfig.imgFocusSegmentVlmUrl" placeholder="默认：https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions" />
            </el-form-item>
            <el-form-item label="VLM 模型名称" prop="imgFocusSegmentVlmModel">
              <el-input v-model="imageConfig.imgFocusSegmentVlmModel" placeholder="默认：qwen2.5-vl-72b-instruct" />
            </el-form-item>
            <el-form-item label="VLM API Key" prop="imgFocusSegmentApiKey">
              <el-input v-model="imageConfig.imgFocusSegmentApiKey" placeholder="请输入 API Key" />
            </el-form-item>
            <el-form-item label="单次消耗积分" prop="imgFocusSegmentPrice">
              <el-input v-model="imageConfig.imgFocusSegmentPrice" type="number" placeholder="消耗积分数" />
            </el-form-item>
          </div>

          <div style="background: #f8f9fa; padding: 15px; border-radius: 8px;">
            <h4 style="margin-top: 0; color: #67C23A; margin-bottom: 15px;">Wanx 去水印</h4>
            <el-form-item label="接口代理地址" prop="imgWanxWatermarkUrl">
              <el-input v-model="imageConfig.imgWanxWatermarkUrl" placeholder="默认：https://dashscope.aliyuncs.com" />
            </el-form-item>
            <el-form-item label="API Key" prop="imgWanxWatermarkApiKey">
              <el-input v-model="imageConfig.imgWanxWatermarkApiKey" placeholder="请输入 API Key" />
            </el-form-item>
            <el-form-item label="单次消耗积分" prop="imgWanxWatermarkPrice">
              <el-input v-model="imageConfig.imgWanxWatermarkPrice" type="number" placeholder="消耗积分数" />
            </el-form-item>
          </div>
        </el-collapse-item>
      </el-collapse>
      <el-form-item>
        <el-button style="margin-top: 15px" type="primary" @click="updateConfig">保存配置</el-button>
      </el-form-item>
    </el-form>
  </el-card>
</template>
<style scoped>
code {
  background-color: #f4f4f4;
  color: #fb4787;
  font-size: 0.85em;
  padding: 3px 6px;
  border-radius: 4px;
  margin: 1px 2px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}
</style>
