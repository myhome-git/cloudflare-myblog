<template>
    <div
        class="c-card-shell"
        :class="{
            'style-enabled': isEnabled,
            'is-no-scroll': !scrollable,
            'no-background': !shellBackground,
            'no-border': !shellBorder,
            'no-shadow': !shellShadow,
            ['padding-' + shellPadding]: isEnabled,
            ['margin-' + shellMargin]: shellMargin !== 'none'
        }"
    >
        <div
            v-for="(_, name) in $slots"
            :key="name"
            class="c-card-shell__section"
            :class="{ 'is-main': name === 'default' }"
        >
            <slot :name="name" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, useAttrs } from 'vue'
import { provideCardShellContext } from './context'
import { providePageCardShell } from '@/hooks/usePageCardShell'

const props = defineProps({
    /**
     * 是否启用卡片薄壳效果；false 时以下属性全部失效：
     * - background-color：卡片背景（--app-surface）
     * - border：1px 边框（--app-border）
     * - border-radius：圆角（--app-radius）
     * - box-shadow：浅阴影（--app-shadow）
     * - padding：内边距（由 padding 档位 large/default/small/none 控制）
     * - gap：插槽区块间距 8px
     * - position：relative
     * - overflow：auto / hidden（scrollable=false 时的外层滚动裁剪）
     * - 滚动条归属：外层卡片自身滚动
     * - 嵌套上下文标记：不视为嵌套 CardShell
     * 保留的布局骨架属性不受控制：box-sizing、display、flex-direction、flex、min-height、height；
     * 插槽区块始终为透明背景、0 圆角、flex 占位。
     * 注意：外边距 margin 不受 enabled 控制，始终按 margin 档位生效。
     */
    enabled: {
        type: Boolean,
        default: true
    },
    /** 是否由外层卡片自身滚动（false 时内容区内部自行滚动） */
    scrollable: {
        type: Boolean,
        default: true
    },
    /** 内边距档位：small=20px / default=20px（同 small） / medium=24px / large=36px / none=0 */
    padding: {
        type: String,
        default: 'default'
    },
    /** 外边距档位：small=12px / default=12px（同 small） / medium=24px / large=36px / none=0；默认不开启，由使用处（如 tabs 页面壳）或子组件单独控制，不受 enabled 影响 */
    margin: {
        type: String,
        default: 'none'
    },
    /** 是否显示卡片背景色；false 时仅取消 background-color，其余卡片样式保留 */
    background: {
        type: Boolean,
        default: true
    },
    /** 是否显示卡片边框；false 时仅取消 border，其余卡片样式保留 */
    border: {
        type: Boolean,
        default: true
    },
    /** 是否显示卡片阴影；false 时仅取消 box-shadow，其余卡片样式保留 */
    shadow: {
        type: Boolean,
        default: true
    }
})

// 本层可被后代组件通过 usePageCardShell 覆盖的状态；null 时回退到自身 props
const pageShell = providePageCardShell()
const isEnabled = computed(() => pageShell.enabled.value ?? props.enabled)
const shellPadding = computed(() => {
    const value = pageShell.padding.value ?? props.padding
    // 兼容 padding=false 的写法，等价于 none
    return value === false ? 'none' : value
})
const shellMargin = computed(() => {
    const value = pageShell.margin.value ?? props.margin
    // 兼容 margin=false 的写法，等价于 none
    return value === false ? 'none' : value
})
const shellBackground = computed(() => pageShell.background.value ?? props.background)
const shellBorder = computed(() => pageShell.border.value ?? props.border)
const shellShadow = computed(() => pageShell.shadow.value ?? props.shadow)

const attrs = useAttrs()
// 布局层页面级 CardShell（tab-page-shell）和已关闭外壳的 CardShell 不算嵌套卡片
provideCardShellContext(isEnabled.value && !String(attrs.class || '').includes('tab-page-shell'))
</script>

<style scoped>
.c-card-shell {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
}

/* enabled=true 时启用卡片外壳样式；false 时这些样式全部不生效 */
.c-card-shell.style-enabled {
    position: relative;
    gap: 8px;
    padding: 24px;
    border-radius: var(--app-radius);
    /* 跟随主题：浅色 #ffffff / 深色 slate-800 */
    background-color: var(--app-surface, #ffffff);
    border: 1px solid var(--app-border, #e5e7eb);
    box-shadow: 0 1px 2px var(--app-shadow, rgba(0, 0, 0, 0.04));
    /* 滚动条归属外层卡片 */
    overflow: auto;
}

/* background=false：仅取消背景色，边框/圆角/阴影/内边距保留 */
.c-card-shell.style-enabled.no-background {
    background-color: transparent;
}

/* border=false：仅取消边框，背景/圆角/阴影/内边距保留 */
.c-card-shell.style-enabled.no-border {
    border: none;
}

/* shadow=false：仅取消阴影，背景/边框/圆角/内边距保留 */
.c-card-shell.style-enabled.no-shadow {
    box-shadow: none;
}

.c-card-shell.style-enabled.padding-large {
    padding: 36px;
}

.c-card-shell.style-enabled.padding-medium {
    padding: 24px;
}

.c-card-shell.style-enabled.padding-default,
.c-card-shell.style-enabled.padding-small {
    padding: 20px;
}

.c-card-shell.style-enabled.padding-none {
    padding: 0;
}

/* 外边距不受 enabled 控制，由 margin 档位独立生效 */
.c-card-shell.margin-large {
    margin: 36px;
}

.c-card-shell.margin-medium {
    margin: 24px;
}

.c-card-shell.margin-default,
.c-card-shell.margin-small {
    margin: 12px;
}

.c-card-shell__section {
    box-sizing: border-box;
    flex: none;
    border-radius: var(--app-radius-none);
    background-color: transparent;
}

/* default 插槽：占据剩余高度；min-height:0 避免内容把外层/父级撑开 */
.c-card-shell__section.is-main {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
}

/* 关闭外层滚动：由内部内容区自行滚动，标题保持固定；enabled=false 时同样失效 */
.c-card-shell.style-enabled.is-no-scroll {
    overflow: hidden;
}
</style>
