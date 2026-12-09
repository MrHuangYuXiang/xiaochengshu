<template>
    <div class="collection-card">
        <ImageSlider
            class="collection-image"
            type="noUpload"
            :src="'/images/image-not-found.png'"
        />
        <div class="collection-info">
            <div class="collection-name">{{ collectionName }}</div>
            <div class="collection-created-at">创建于{{ formatTime(collectionCreatedAt) }}</div>
        </div>
    </div>
</template>

<script lang="ts" setup>
    import ImageSlider from '@/component/file/image-slider.vue'
    import { formatTime } from '@/helper/format'

    const props = defineProps<{
        collectionId: string
        collectionName: string
        collectionCreatedAt: string
    }>()
</script>

<style lang="scss" scoped>
    .collection-card {
        background-color: var(--root-bg-gray);
        border-radius: 0.7rem;
        overflow: hidden;
        display: grid;
        grid-template-columns: auto 1fr;
        cursor: pointer;
        transition:
            transform 0.25s ease,
            background-color 0.25s ease;
        &:hover {
            background-color: var(--root-bg-gray-dark);
            .collection-image {
                :deep(img) {
                    transform: scale(1.06);
                }
            }
        }
        .collection-image {
            width:10rem;
            height: 8rem;
        }
        .collection-info {
            height:100%;
            padding: 1rem;
            display: grid;
            grid-template-rows: 1fr auto;
            .collection-name {
                font-weight: 500;
            }
            .collection-created-at {
                font-size: 0.8rem;
                color: var(--root-gray);
            }
        }
    }
</style>