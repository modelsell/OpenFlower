<script setup lang="ts">
import { reactive } from 'vue'
import { useMessage } from 'naive-ui'
import WishUploadImgs from "@/components/common/WishUpload.vue";
import { useRoute } from 'vue-router'
const route = useRoute()
const ms = useMessage();
import {getPainterApi,getBgChangeApi} from '@/api'//接口
const $emit = defineEmits([ "extendCreate"]);
const props = defineProps<{
    type:String,
}>()
// 扩图
const kt = reactive<{
    prompt: string,
    image:string
}>({
	prompt: "",
	image:""
})

const api= props.type=='extend'?getPainterApi:getBgChangeApi

const createExtend = async () => {
    console.log(44,props.type)
    if(!kt.prompt){
        return ms.error('请输入描述')
    }
    if (!kt.image) {
        return ms.error('请上传图片')
    }
    await api({
        prompt:kt.prompt,
        image:kt.image,
    }).then(res=>{
        console.log('res', res)
        $emit("extendCreate",res);
        ms.success('添加任务成功')
    })
}

defineExpose({
    createExtend
})

const imageUrl = route.query.imageUrl;

onMounted(() => {
  if (typeof imageUrl === 'string' && imageUrl) {
    kt.image = imageUrl  // 正确的赋值方式
  }
})
</script>
<template>
       <div  class="flex bg-[#F5F6F8] dark:bg-[#353944] flex-col primaryRadius">
        <n-input type="textarea" v-model:value="kt.prompt" :placeholder="`请输入描述`" round clearable
        :bordered="false" maxlength="2000" class="min-h-[70px] !bg-[transparent]"
        :autosize="{ minRows: 1, maxRows: 3 }" />
        <WishDrivider />
        <div class="flex items-center text-[#757B86] p-[10px] pt-[0] justify-between text-[12px]">
        <div class="flex items-center space-x-[15px]"></div>
        <div class="flex items-center space-x-[15px]">
            <span class="flex items-center space-x-[5px]">
            {{ kt.prompt.length }}/2000
            </span>
            <span class="flex items-center space-x-[5px] cursor-pointer" @click="kt.prompt = ''">
            清空
            </span>
        </div>
        </div>
    </div>
    <div class="flex flex-col space-y-[15px] mt-[30px]">
        <div class="flex justify-between font-[600] items-start">
            <div class="flex items-center gap-[5px]">
                <div>图片</div>
            </div>
            <div class="flex" >
                <WishUploadImgs :max="1" v-model:url="kt.image" />
            </div>
        </div>
    </div>
</template>