<template>
  <div class="min-h-screen bg-gradient-to-b from-gray-800 to-gray-900 text-white py-8">
    <div class="max-w-7xl mx-auto px-4">
      <div
            class="flex items-center justify-center"
            :class="[isMobile ? 'text-[30px]' : 'text-[48px]']"
            >
            <h1 class="block font-bold text-gradient  mt-8">
             {{ globalConfig.siteName }}合伙人计划
          </h1>
        </div>
        <div class="max-w-3xl text-center mx-auto">
                  <p class="text-lg text-gray-600 dark:text-neutral-400">
                    合作伙伴是具有的销售咨询和服务能力，与{{ globalConfig.siteName }}平台共同拓展市场，推动更多客户体验AI，拥抱AI，加入AI商业联盟，开启AI赚钱之旅。
                  </p>
        </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pt-10">
        <div v-for="(card, index) in cards" :key="index" class="bg-gray-800 p-6 rounded-lg shadow-lg hover:shadow-xl transition flex flex-col justify-between h-full">
          <h2 class="text-xl font-bold mb-4 text-white">{{ card.title }}</h2>
          <p class="text-2xl font-semibold mb-4 text-gradient">{{ card.price }}</p>
          <p class="mb-4 text-gray-300">{{ card.description }}</p>
          <ul class="space-y-2 mb-6">
            <li v-for="(feature, featureIndex) in card.features" :key="featureIndex" class="flex items-start">
              <span class="text-green-400 mr-2">✓</span>
              <span>{{ feature }}</span>
            </li>
          </ul>
          <n-popover v-if="globalConfig?.vxNumberImg" trigger="hover" placement="bottom">
            <template #trigger>
              <button class="bg-[--primaryColor] py-3 w-full text-center rounded-lg transition mt-auto">立即咨询</button>
            </template>
            <img :src="globalConfig.vxNumberImg" alt="客服微信二维码" class="w-[200px]">
          </n-popover>

        </div>
      </div>
    </div>
    <!-- FAQ 部分，紧跟在上面的代理计划部分之后 -->
    <FAQComponent class="mt-12" />
  </div>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/store'
import { computed, ref } from 'vue'
import FAQComponent from './FAQComponent.vue';

const authStore = useAuthStore();
const globalConfig = computed(() => authStore.globalConfig);
const isMobile = ref(false); // Add this if needed, or implement mobile detection logic

const cards = [
  {
    title: '中级代理会员',
    price: '198.80元',
    description: '享受20%的充值返利',
    features: [
      '邀请好友充值享20%充值返利',
      '赠送基础会员年卡1张（价值149元）',
      'AI平台基础功能使用免费',
      '赠送永久使用积分，200积分',
      '赠送20个1日体验卡(赠送好友)',
      'AI绘图，2个绘画任务同时进行',
      '专属代理客服，一对一培训指导'
    ]
  },
  {
    title: '高级代理会员',
    price: '598.80元',
    description: '享受30%的充值返利',
    features: [
      '邀请好友充值享30%充值返利',
      '赠送高级会员年卡1张（价值299元）',
      'AI平台基础功能使用免费',
      '赠送永久使用积分，1000积分',
      '赠送50个1日体验卡(赠送好友)',
      '专属代理客服，一对一培训指导'
    ]
  },
  {
    title: 'OEM贴牌代理',
    price: '预付5000元',
    description: '自定义贴牌 - 独立运营',
    features: [
      '享受用户充值40%的收益分成',
      '自定义网站域名，品牌名称',
      '自定义网站名称，网站Logo',
      '私域流量，用户续费是自己的',
      '自定义客服，社群，公众号等',
      '自有收款方式：微信，支付宝',
      '专属代理客服，一对一培训指导'
    ]
  },
  {
    title: '私有化部署运营',
    price: '19800元起',
    description: '私有化部署运营',
    features: [
      '私有化的服务器，数据库',
      '数据安全，私密，有保障',
      '独立的品牌，Logo，网站',
      '自主的运营模式和代理政策',
      '自主的客服，社群，公众号',
      'AI聊天和AI绘画的专业运营指导',
      '专属代理客服，一对一培训指导'
    ]
  }
];
</script>

<style scoped>
html {
  scroll-behavior: smooth;
}
</style>
