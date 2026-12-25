<template>
    <el-upload
        v-model:file-list="fileList"
        name="file"
        :action="props.url"
        :headers="headers"
        :show-file-list="false"
        :before-upload="beforeUpload"
        :on-success="handleSuccess"
        :on-error="handleError"
    >
        <el-button type="primary" plain>
            <el-icon>
                <Upload />
            </el-icon>
            上传文件
        </el-button>
    </el-upload>
</template>
<script lang="ts" setup>
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Upload } from '@element-plus/icons-vue';

const props = defineProps({
    url: {
        type: String,
        default: "/api/files/upload"
    }
});

const emit = defineEmits(["onUploadSuccess"]);

const headers = ref({
    authorization: 'authorization-text',
    tempfilename: ""
});

/**
 * 上传前把文件名塞进请求头（后端按 tempfilename 落临时文件）。
 * el-upload 在发请求时才读取 headers，所以这里直接改响应式对象即可。
 */
const beforeUpload = (file: any) => {
    headers.value.tempfilename = encodeURIComponent(file.name);
    return true;
}

const handleSuccess = (response: any, uploadFile: any) => {
    try {
        emit("onUploadSuccess", response?.result);
    } catch (error: any) {
        console.error(error?.message);
    }
    ElMessage.success(`${uploadFile?.name} file uploaded successfully`);
}

const handleError = (error: Error, uploadFile: any) => {
    console.error(error?.message);
    ElMessage.error(`${uploadFile?.name} file upload failed.`);
}

const fileList = ref([]);
</script>
