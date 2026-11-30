<template>
    <div x-list>
        <template v-if="rowData">
            <template v-if="isValidValue(rowData)">
                <div class="x-detail app-unit app-shadow">
                    <div class="x-title">
                        <div class="t-text">
                            {{ rowData.title }}
                            <span v-if="isLocked" class="t-pay-tag">付费</span>
                        </div>
                        <div class="t-other">
                            <span class="t-time">时间：{{ rowData.create_time }}</span>
                            <span class="t-read-count">阅读量：{{ rowData.readCount }}</span>
                        </div>
                    </div>
                    <div class="x-content" :class="{ 'x-content--locked': isLocked }">
                        <c-markdown
                            ref="refMarkdownEditor"
                            type="view"
                            :value="displayContent"
                            :catalog="!isLocked"
                            catalog-top="60px"
                            :catalog-max-depth="3"
                            :scroll-element="`.app-win`"
                        />
                        <!-- 付费墙：预览文末压一张解锁卡 -->
                        <div v-if="isLocked" class="x-paywall">
                            <div class="x-paywall__fade"></div>
                            <div class="x-paywall__card">
                                <div class="x-paywall__title">这是付费文章</div>
                                <div class="x-paywall__desc">
                                    解锁后可阅读全文，一次购买永久有效；同一邮箱在任何设备登录都能看。
                                </div>
                                <div class="x-paywall__price">¥{{ priceText }}</div>
                                <a-button
                                    type="primary"
                                    size="large"
                                    block
                                    class="x-paywall__btn"
                                    @click="handleUnlock"
                                >
                                    {{ reader ? '立即解锁' : '登录后解锁' }}
                                </a-button>
                                <div v-if="reader" class="x-paywall__hint">
                                    已登录：{{ maskedEmail }}
                                </div>
                                <div v-else class="x-paywall__hint">
                                    使用邮箱验证码登录，无需注册密码
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </template>
        </template>
        <template v-else>
            <a-alert message="数据小精灵正在玩捉迷藏，暂时还没有找到它呢~" type="warning" closable />
            <div class="x-detail">
                <div class="x-title">
                    <div class="t-text">
                        信息之海浩瀚无垠，这次可能没有捞到你想要的那条鱼。
                    </div>
                </div>
            </div>
        </template>
        <ReaderLoginModal v-model:open="loginOpen" @success="handleLoginSuccess" />
        <PayModal
            v-model:open="payOpen"
            :article-id="rowData.id"
            :price="Number(rowData.price) || 0"
            @success="handlePaySuccess"
        />
    </div>
</template>
<script lang="ts" setup>
// @ts-ignore
import { ref, computed, onMounted, nextTick, watch } from 'vue';
import { isValidValue, handleDecodemultiple } from "@/utils/utils.js";
// @ts-ignore
import request from "@/utils/request.js";
import { useRoute } from 'vue-router';
import ReaderLoginModal from './components/ReaderLoginModal.vue';
import PayModal from './components/PayModal.vue';
import { getReaderMe } from '../api/reader.js';
// 正文预览用全局注册的 c-markdown（原 componentsPlus 旧件已删除）

// 声明常量
const route = useRoute();

// 数据源
const apiURL = `/api/app/blogs/query`;
const refMarkdownEditor = ref(null);
const rowData = ref(<any>{});
/** 详情接口返回的锁定标记：付费文章未购买时为 true，此时不含正文 */
const locked = ref(false);
/** 当前登录读者（未登录为 null） */
const reader = ref(<any>null);
const loginOpen = ref(false);
const payOpen = ref(false);
const pagination = ref({
    size: 1,
    index: 1,
    total: 0
});

const isLocked = computed(() => locked.value === true);
/** 锁定态只展示服务端下发的试读片段，绝不展示 content */
const displayContent = computed(() => (isLocked.value ? rowData.value.preview || '' : rowData.value.content));
const priceText = computed(() => ((Number(rowData.value.price) || 0) / 100).toFixed(2));
const maskedEmail = computed(() => {
    const email = String(reader.value?.email || '');
    const at = email.indexOf('@');
    if (at < 1) {
        return email;
    }
    const name = email.slice(0, at);
    const shown = name.length <= 2 ? `${name.slice(0, 1)}***` : `${name.slice(0, 2)}***`;
    return `${shown}${email.slice(at)}`;
});

/** 静默探测登录态：未登录会 401，readerRequest 不跳转、不弹提示 */
const loadReader = async () => {
    if (!isLocked.value) {
        reader.value = null;
        return;
    }
    try {
        const res: any = await getReaderMe({ _isShowMessage: false });
        reader.value = res?.result?.reader || null;
    } catch {
        reader.value = null;
    }
};

const handleGetList = () => {
    let sendParams = Object.assign({
        id: route.query.id
    }, pagination.value);
    Object.assign(sendParams, route.query);
    request({
        url: `${apiURL}/getBlogReadById`,
        params: sendParams
    }).then((data: any) => {
        locked.value = data.locked === true;
        const result = data.result || [];
        result.forEach((element: any) => {
            try {
                handleDecodemultiple(element, element.key, ["title", "content"]);
            } catch {

            }
        });
        try {
            rowData.value = result[0];
        } catch {

        }
        loadReader();
    }).catch((err: any) => {
        console.log(err);
    });
};

const setValue = (val: string) => {
    const value: any = refMarkdownEditor.value;
    try {
    // @ts-ignore
        value && value.setValue(val);
    } catch (error) {
        console.log(error);
    }
}

watch(displayContent, (newVal) => {
    if (newVal || newVal === '') {
        setValue(newVal);
    }
})
// 监听路由变化，重新获取数据
watch(route, () => {
    locked.value = false;
    reader.value = null;
    payOpen.value = false;
    loginOpen.value = false;
    rowData.value = {};
    handleGetList();
});

/** 点击解锁：未登录先登录；已登录直接打开收银台 */
const handleUnlock = () => {
    if (!reader.value) {
        loginOpen.value = true;
        return;
    }
    payOpen.value = true;
}

/** 登录成功后：已购文章会由接口直接返回全文 */
const handleLoginSuccess = (payload: any) => {
    reader.value = payload || null;
    handleGetList();
}

/** 收银台解锁成功：重新拉详情，服务端此时会下发全文 */
const handlePaySuccess = () => {
    payOpen.value = false;
    handleGetList();
}

// 挂载事件
onMounted(async () => {
    // 使用 $nextTick 确保 DOM 已经渲染完成
    await nextTick(() => {
        handleGetList();
    });
});
</script>

<style scoped>
div[x-list] {
    height: 100%;
}

.x-detail {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: 14px;
    position: relative;
    padding: 20px 40px;
}

.x-detail .x-title .t-text {
  font-size: 22px;
  font-weight: bold;
  color: #666;
  padding: 10px;
}

.x-detail .x-title .t-text .t-pay-tag {
  display: inline-block;
  margin-left: 8px;
  padding: 1px 8px;
  font-size: 12px;
  font-weight: normal;
  color: #FF5722;
  border: 1px solid #FF5722;
  border-radius: 10px;
  vertical-align: middle;
}

.x-detail .x-title .t-other {
  font-size: 14px;
  color: #999;
  padding: 10px;
}

.x-detail .x-title .t-other .t-time {
  margin-right: 10px
}

.x-content {
    flex: 1;
    min-height: 0;
    position: relative;
}

/* ===== 付费墙 =====
   卡片压住预览文末：上方的渐隐层让文字自然淡出，卡片本身可点击 */
.x-paywall {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 5;
    pointer-events: none;
}

.x-paywall__fade {
    height: 96px;
    background: linear-gradient(to bottom, rgba(253, 252, 248, 0), #fdfcf8);
}

.x-paywall__card {
    pointer-events: auto;
    max-width: 520px;
    margin: 0 auto 6px;
    padding: 18px 22px;
    text-align: center;
    background: #fff;
    border: 1px solid #e8e7e3;
    border-radius: 10px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.x-paywall__title {
    font-size: 16px;
    font-weight: 700;
    color: #333;
}

.x-paywall__desc {
    margin-top: 6px;
    font-size: 13px;
    line-height: 1.6;
    color: #999;
}

.x-paywall__price {
    margin: 10px 0 12px;
    font-size: 22px;
    font-weight: 700;
    color: #FF5722;
}

.x-paywall__hint {
    margin-top: 8px;
    font-size: 12px;
    color: #999;
}

:deep(.x-detail .x-content .cherry-previewer) {
  background: none !important;
  padding: 20px !important;
}

/* 平板及以下：收紧正文内边距与标题字号 */
@media (max-width: 991px) {
    .x-detail {
        padding: 16px 20px;
    }

    .x-detail .x-title .t-text {
        font-size: 19px;
    }

    :deep(.x-detail .x-content .cherry-previewer) {
        padding: 12px !important;
    }
}

/* 手机：进一步收紧，避免内容区过窄 */
@media (max-width: 767px) {
    .x-detail {
        padding: 12px;
    }

    .x-detail .x-title .t-text {
        font-size: 17px;
        padding: 6px;
    }

    .x-detail .x-title .t-other {
        font-size: 12px;
        padding: 6px;
    }

    :deep(.x-detail .x-content .cherry-previewer) {
        padding: 4px !important;
    }

    /* 长链接、表格等不允许撑破屏幕 */
    :deep(.x-detail .x-content img) {
        max-width: 100%;
        height: auto;
    }

    :deep(.x-detail .x-content table) {
        display: block;
        overflow-x: auto;
    }

    .x-paywall__card {
        margin: 0 8px 4px;
        padding: 14px 16px;
    }
}
</style>