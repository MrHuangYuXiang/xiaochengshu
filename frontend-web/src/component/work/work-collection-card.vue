<template>
    <div class="collection-card">
        <ImageSlider
            type="noUpload"  
            src=""
        />
        <div>{{ collectionName }}</div>
    </div>
</template>

<script lang="ts" setup>
    import ImageSlider from '@/component/file/image-slider.vue'

    const props = defineProps<{
        collectionName: string
    }>()
</script>

<style lang="scss" scoped>
    .collection-card {
        display: flex;
        flex-direction: column;
        * {
            flex: 0 0 auto;
        }
    }
</style>