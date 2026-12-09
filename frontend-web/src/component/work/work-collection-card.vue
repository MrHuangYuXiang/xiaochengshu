<template>
    <div class="collection-card">
        <ImageSlider
            type="noUpload"  
            :src="''"
        />
        <div class="collection-info">
            <div>{{ collectionName }}</div>
            <div>{{ collectionCreatedAt }}</div>
        </div>
    </div>
</template>

<script lang="ts" setup>
    import ImageSlider from '@/component/file/image-slider.vue'

    const props = defineProps<{
        collectionId: string
        collectionName: string
        collectionCreatedAt: string
    }>()
</script>

<style lang="scss" scoped>
    .collection-card {
        display: flex;
        .collection-info {
            display: flex;
            flex-direction: column;
        }
    }
</style>