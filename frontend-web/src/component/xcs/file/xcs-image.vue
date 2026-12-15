<template>
    <img
        :src="getImageUrl"
        :class="{
            hoverable: props.canHover,
        }"
        @click="clickImage"
    >
</template>

<script setup lang="ts">
    import { computed, onUnmounted, watch } from 'vue';
    import { globalImagePreview } from "@/component/global.ts"

    const uploadUrl = import.meta.env.VITE_UPLOAD_URL
    // 已使用过的url
    const usedUrls: string[] = []
    const props = withDefaults(defineProps<{
        // 图片类型: 上传图片 | 本地图片 | 非上传图片
        type: 'upload' | 'local' | 'noUpload'
        // 图片url
        src: string,
        // 是否有悬停效果
        canHover?: boolean,
        // 是否可大图预览
        canPreview?: boolean,
    }>(), {
        canHover: false,
        canPreview: false,
    })

    // 点击图片
    const clickImage = () => {
        if (props.canPreview && props.src) {
            globalImagePreview.show(getImageUrl.value)
        }
    }

    // 图片url
    const getImageUrl = computed(() => {
        switch (props.type) {
            case 'upload':
                return `${uploadUrl}${props.src}`
            case 'local':
            case 'noUpload':
                return props.src
            default:
                return ''
        }
    })

    onUnmounted(() => {
        clearLocalUrl()
    })

    watch(() => props.src, (newVal) => {
        usedUrls.push(newVal)
    })

    // 清理本地url资源
    const clearLocalUrl = () => {
        for (const url of usedUrls) {
            URL.revokeObjectURL(url)
        }
    }
</script>

<style scoped lang="scss">
    img {
        transition: all 0.3s ease-in-out;
    }
    .hoverable {
        cursor: pointer;
    }
    .hoverable:hover {
        filter: brightness(0.85);
    }
</style>