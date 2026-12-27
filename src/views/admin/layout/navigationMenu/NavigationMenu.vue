<template>
    <div class="nav-menu">
        <el-button
            class="nav-front"
            text
            :icon="House"
            @click="goFront"
        >
            跳转到前台
        </el-button>
        <ThemeSetting />
        <el-dropdown trigger="click" @command="onDropdownClick">
            <span class="nav-user">
                <el-icon>
                    <User />
                </el-icon>
                {{ username }}
                <el-icon>
                    <ArrowDown />
                </el-icon>
            </span>
            <template #dropdown>
                <el-dropdown-menu>
                    <el-dropdown-item command="change-password">
                        <el-icon>
                            <Key />
                        </el-icon>
                        修改密码
                    </el-dropdown-item>
                    <el-dropdown-item command="out-system" divided>
                        <el-icon>
                            <SwitchButton />
                        </el-icon>
                        退出登录
                    </el-dropdown-item>
                </el-dropdown-menu>
            </template>
        </el-dropdown>
    </div>
</template>

<script lang="ts" setup>
import { User, Key, SwitchButton, ArrowDown, House } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import ThemeSetting from './ThemeSetting.vue';
import { showModal } from '@/hooks/useModal';
import Password from './password.vue'

const username = ref('');

onMounted(() => {
    // 登录页把用户名写入 sessionStorage；勾选「记住我」时另有 localStorage 副本
    username.value = sessionStorage.getItem('username') || localStorage.getItem('username') || '';
});

const onDropdownClick = (command: string) => {
    switch (command) {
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
        ElMessage.success('密码修改成功，需要重新登录');
        setTimeout(() => onOut(), 3000)
    })
};

const onOut = () => {
    top.location.href = '/logout'
};

const goFront = () => {
    window.open('/app', '_blank')
};
</script>
<style scoped>
/* 顶栏右侧：主题开关 + 用户菜单，整体右对齐 */
.nav-menu {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    min-width: max-content;
    height: 100%;
}

.nav-user {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 0 16px;
    cursor: pointer;
    color: var(--app-text-dim);
    transition: color 0.2s;
}

.nav-user:hover {
    color: var(--app-text);
}

.nav-menu :deep(.nav-front.el-button.is-text) {
    height: 100%;
    padding: 0 12px;
    color: var(--app-text-dim);
}

.nav-menu :deep(.nav-front.el-button.is-text:hover) {
    color: var(--app-primary);
}

:deep(.el-dropdown-menu__item) {
    padding: 10px 20px;
}
</style>
