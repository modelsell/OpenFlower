<script setup lang="ts">
import { NIcon, NModal, NTabPane, NTabs, TabsInst } from "naive-ui";
import { computed, ref, nextTick } from "vue";
import { CloseOutline } from "@vicons/ionicons5";
import Email from "./Login/Email.vue";
import phoneVerify from "./Login/PhoneVerify.vue"; // 新增手机验证码组件
import { useAuthStore } from "@/store";
import { useBasicLayout } from "@/hooks/useBasicLayout";
import Agreement from "@/views/login/components/Login/Agreement.vue";
import useModelWidth from "@/useHooks/useModelWidth";

defineProps<Props>();
const authStore = useAuthStore();
const tabsRef = ref<TabsInst | null>(null);
const tabName = ref("email");
const { isMobile } = useBasicLayout();

const emailLoginStatus = computed(
  () => Number(authStore.globalConfig.emailLoginStatus) === 1
);
const phoneLoginStatus = computed(
  () => Number(authStore.globalConfig.phoneLoginStatus) === 1
);
const phoneVerifyStatus = ref(1)

/* 没有打开任何登录 */
const disabledReg = computed(() => {
  return (
    !phoneLoginStatus.value &&
    !emailLoginStatus.value &&
    !phoneVerifyStatus.value
  );
});

interface Props {
  visible: boolean;
}

function openDialog() {
  if (renderTabs.value.length) changeLoginType(renderTabs.value[0].name);
}

function changeLoginType(type: string) {
  tabName.value = type;
  nextTick(() => tabsRef.value?.syncBarPosition());
}
const isCheck = ref(true);
const renderTabs = computed(() => {
  const arr = [];
  emailLoginStatus.value &&
    arr.unshift({
      name: "email",
      tab: "用户名/邮箱登录",
      component: Email,
    });
  // phoneLoginStatus.value &&
  //   arr.unshift({
  //     name: "phone",
  //     tab: "手机号登录",
  //     component: Phone,
  //   });
  phoneVerifyStatus.value &&
    arr.unshift({
      name: "phoneVerify",
      tab: "手机号登录",
      component: phoneVerify,
    });
  arr.length && (tabName.value = arr[0].name);
  return arr;
});
const modelWidth = useModelWidth(700);
</script>

<template>
  <NModal
    :style="[
      {
        width: !renderTabs.length ? '400px' : modelWidth,
      },
    ]"
    :mask-closable="true"
    v-model:show="authStore.loginDialog"
    :on-after-enter="openDialog"
  >
    <div
      class="bg-white dark:bg-[#34373c] primaryRadius overflow-hidden flex flex-col pb-[20px]"
    >
      <!-- 顶部关闭按钮 -->
      <div
        class="absolute top-3 right-3 cursor-pointer z-30"
        @click="authStore.setLoginDialog(false)"
      >
        <NIcon size="20" color="#0e7a0d">
          <CloseOutline />
        </NIcon>
      </div>
      <div class="flex flex-col" v-if="!disabledReg">
        <img src="../../assets/Frame 907.png" alt="" />
        <div
          class="flex justify-between items-center"
          :class="[
            isMobile ? 'flex-col' : 'px-[30px] ',
            renderTabs.length ? 'space-x-[20px]' : '',
          ]"
        >
          <div
            :class="[
              renderTabs.length
                ? isMobile
                  ? 'w-[95%]'
                  : 'w-full'
                : 'hidden',
            ]"
          >
            <NTabs
              type="line"
              ref="tabsRef"
              v-model:value="tabName"
              animated
              v-if="renderTabs.length"
            >
              <NTabPane
                v-for="(tar, i) in renderTabs"
                :key="i"
                :name="tar.name"
                :tab="tar.tab"
              >
                <div class="flex justify-center items-center w-full flex-col">
                  <component
                    :is="tar.component"
                    v-model:is-check="isCheck"
                    @changeLoginType="changeLoginType"
                  />
                </div>
              </NTabPane>
            </NTabs>
          </div>
        </div>
        <!-- 同意 -->
        <Agreement v-model:is-check="isCheck" />
      </div>
    </div>
  </NModal>
</template>