<template>
    <c-grid ref="gridRef" :page-data="pageData" :page-option="pageOption"></c-grid>
</template>

<script setup>
import { ref } from 'vue'
import Setup from './components/page'

const gridRef = ref(null)
const { pageData, pageOption } = Setup({ gridRef })
</script>
