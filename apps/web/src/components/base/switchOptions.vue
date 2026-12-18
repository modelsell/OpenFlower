<script setup lang='ts'>
        interface Props {
            title: any;
            margin?:string|number
        }
    const props = withDefaults(defineProps<Props>(), {
        title:Array,
    });

    let is_recode=ref(1)

    const emit = defineEmits(['changeSwitch'])
    function choose_recode(id:number){
        is_recode.value=id
        emit('changeSwitch',is_recode.value )
    }
</script>
<template>
    <div class="flex flex-col items-center  cursor-pointer !dark:text-[#F7F7FA] "

        :style="{'margin-right': margin||'40px'}"
        :class="[is_recode==item.id ? 'isAct ' :'isNormal text-[#6C7275]']"
            v-for="item in props.title" :key="item.id"
        @click="choose_recode(item.id)">{{ item.tit }}
    </div>
</template>
<style scoped>
.isAct{
	/* color: #141718; */
	font-size:24px;
	margin-bottom:5px
}
.isAct::after{
	content: "";
	display: inline-block;
	width: 58px;
	height: 6px;
	background: #edcf83;
	border-radius: 3px 3px 3px 3px;
}
.isNormal{
font-family: PingFang SC, PingFang SC;
font-weight: 500;
font-size: 14px;
/* color: #6C7275; */
margin-bottom:5px

}
.isNormal::after{
	content: "";
	display: inline-block;
	width: 38px;
	height: 6px;
	background: rgba(108,114,117,0.15);
	border-radius: 3px 3px 3px 3px;
}
</style>
