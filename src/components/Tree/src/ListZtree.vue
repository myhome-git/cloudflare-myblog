<template>
    <Ztree
        ref="refChild"
        :tree-setting="treeSetting"
        :tree-nodes="treeNodes"
        :type="type"
        :tree-u-u-i-d="treeUUID"
        @on-check="handleCheck"
        @on-click="handleClick"
        @on-destroy="handleDestroy"
        @on-drop="handleDrop"
        @handle-tree-node-remove="handleTreeNodeRemove"
        @on-expand="handleExpand"
    >
    </Ztree>
</template>
<script lang="ts" setup>
import { ref, onMounted, nextTick } from "vue";
import Ztree from "./index.vue";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const props = defineProps({
    treeUUID: String,
    type: {
        type: String,  //普通、复选(check)、单选(radio)
    },
    treeSetting: {
        type: Object
    },
    treeNodes: {
        type: Array
    }
});
const emit = defineEmits(["onExpand", "onClick", "onCheck", "onDestroy", "onDrop"]);

const refChild = ref(null);


const handleExpand = (event: MouseEvent, treeNode: any) => {
    emit("onExpand", event, treeNode);
}
const handleClick = (event: MouseEvent, treeNode: any) => {
    emit("onClick", event, treeNode);
}

const handleCheck = (treeNode: any, selectedNodes: any) => {
    emit("onCheck", treeNode, selectedNodes);
}

const handleTreeNodeUpdate = (array: Array<Object>) => {
    if (refChild.value) {
    // @ts-ignore
        refChild.value?.handleTreeNodeUpdate(array);
    }
}

const handleTreeNodeRemove = (ids: Array<string>) => {
    if (refChild.value) {
    // @ts-ignore
        refChild.value?.handleTreeNodeRemove(ids);
    }
}

const handleDestroy = () => {
    emit("onDestroy");
}

const handleDrop = (treeNodes: any, targetNode: any, moveType: any) => {
    emit("onDrop", treeNodes, targetNode, moveType);
}


onMounted(async () => {
    // 使用 $nextTick 确保 DOM 已经渲染完成
    await nextTick(() => {

    });
});

// 暴露给父组件的方法
defineExpose({ handleTreeNodeUpdate, handleTreeNodeRemove });

</script>
<style scoped></style>