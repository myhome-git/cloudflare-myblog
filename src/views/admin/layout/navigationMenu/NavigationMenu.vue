<template>
    <a-menu
        mode="horizontal"
        :selectable="false"
        style="min-width: max-content;"
        @click="onClick"
    >
        <ThemeSetting />
        <a-menu-item key="user-info" style="cursor: default; padding: 0 8px;">
            <a-dropdown>
                <span style="display: inline-flex; align-items: center; gap: 6px; padding: 0 16px; cursor: pointer;">
                    <UserOutlined />
                    {{ username }}
                    <DownOutlined />
                </span>
                <template #overlay>
                    <a-menu @click="onDropdownClick">
                        <a-menu-item key="change-password">
                            <template #icon>
                                <KeyOutlined />
                            </template>
                            修改密码
                        </a-menu-item>
                        <a-menu-divider />
                        <a-menu-item key="out-system">
                            <template #icon>
                                <LogoutOutlined />
                            </template>
                            退出登录
                        </a-menu-item>
                    </a-menu>
                </template>
            </a-dropdown>
        </a-menu-item>
    </a-menu>
</template>

<script lang="ts" setup>
import { UserOutlined, KeyOutlined, LogoutOutlined, DownOutlined } from '@ant-design/icons-vue';
import { message } from 'ant-design-vue';
import ThemeSetting from './ThemeSetting.vue';
import { showModal } from '@/hooks/useModal';
import Password from './password.vue'

const username = ref('');

onMounted(() => {
    // 登录页把用户名写入 sessionStorage；勾选「记住我」时另有 localStorage 副本
    username.value = sessionStorage.getItem('username') || localStorage.getItem('username') || '';
});

const onClick = (info: { key: string; keyPath: string[] }) => {
    const key = info.key;
    if (key.startsWith('theme-')) {
        return;
    }
    switch (key) {
        case 'out-system':
            onOut()
            break
        default:
            console.log('Unknown menu item selected');
    }
}

const onDropdownClick = (info: { key: string; keyPath: string[] }) => {
    const key = info.key;
    switch (key) {
        case 'change-password':
            onChangePassword()
            break;
        case 'out-system':
            onOut()
            break;
    }
}

const onChangePassword = () => {
    const userData: Record<string, any> = {};
    const uname = sessionStorage.getItem('username') || localStorage.getItem('username');
    if (uname) userData.username = uname;

    return showModal(
        Password,
        {
            data: { ...userData },
            status: 'edit',
            canEdit: true,
            disabledFields: ['username']
        },
        {
            status: 'edit',
            title: '修改密码',
            width: 500
        }
    ).then(() => {
        message.success('密码修改成功，需要重新登录');
        setTimeout(() => onOut(), 3000)
    })
};

const onOut = () => {
    top.location.href = '/logout'
};
</script>
<style scoped>
.ant-menu-horizontal {
  /* 宽度自适应内容并整体右对齐：
     原先写死 280px，内容撑不满时元素会挤在左侧、右侧留出一段空白。 */
  width: auto;
  min-width: 0;
  border-bottom: 0;
  /* 顶栏菜单右对齐，使「浅色模式 / 用户」两项贴近右侧 */
  justify-content: flex-end;
  background: transparent;
}

/* 横向菜单项：去掉 antd 默认的选中/悬停下划线，
   否则顶部会出现一条与主题不符的短横线 */
:deep(.ant-menu-horizontal > .ant-menu-item),
:deep(.ant-menu-horizontal > .ant-menu-submenu) {
    border-bottom: 2px solid transparent;
}
:deep(.ant-menu-horizontal > .ant-menu-item::after),
:deep(.ant-menu-horizontal > .ant-menu-submenu::after) {
    border-bottom: none !important;
}

/* 悬停/激活背景统一走主题变量。
   antd 横向菜单默认会给出一块高亮底，
   这里显式覆盖成主题的 hover 色，避免与主题撞色。 */
:deep(.ant-menu-horizontal > .ant-menu-item:hover),
:deep(.ant-menu-horizontal > .ant-menu-item-active),
:deep(.ant-menu-horizontal > .ant-menu-item-selected),
:deep(.ant-menu-horizontal > .ant-menu-submenu:hover),
:deep(.ant-menu-horizontal > .ant-menu-submenu-active),
:deep(.ant-menu-horizontal > .ant-menu-submenu-selected) {
    background-color: var(--app-hover) !important;
    color: var(--app-text) !important;
}

/* 下拉里的菜单项 */
:deep(.ant-dropdown-menu-item) {
    padding: 12px 24px !important;
}
</style>
