<script setup lang="ts">
import { reactive } from 'vue'
import { useMessage } from 'naive-ui'
import WishUploadImgs from "@/components/common/WishUpload.vue";

const ms = useMessage();
import {getClothApi} from '@/api'//接口
const $emit = defineEmits(["drawSent", "close", "clothCreate"]);
const formState = reactive<{
    face_image:string,
    commerce_image:string,
}>({
    face_image:'',
    commerce_image:'',
})

const createCloth = async ()=>{
    await getClothApi({
        face_image:formState.face_image[0],
        commerce_image:formState.commerce_image[0],
    }).then(res=>{
        console.log('res', res)
        $emit("clothCreate");
        ms.success('添加任务成功')
    })
}

defineExpose({
    createCloth
})
</script>
<template>
         <div class="flex flex-col space-y-[15px] mt-30px]">
                <div class="flex justify-between font-[600] items-start">
                    <div class="flex items-center gap-[5px]">
                        <div>脸部图</div>
                    </div>
                    <div class="flex" >
                        <WishUploadImgs  v-model:url-list="formState.face_image" />
                    </div>
                </div>
            </div>
            <div class="flex flex-col space-y-[15px]  mt-[30px]">
                <div class="flex justify-between font-[600] items-start">
                    <div class="flex items-center gap-[5px]">
                        <div>全身图</div>
                    </div>
                   <div class="flex" >
                        <WishUploadImgs  v-model:url-list="formState.commerce_image" />
                    </div>
                </div>
            </div>
</template>