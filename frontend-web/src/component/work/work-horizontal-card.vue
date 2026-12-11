<template>
    <div 
        class="work-horizontal-card" 
        :class="{'hover': isReading || isHover}"
        @mouseenter="isHover = true"
        @mouseleave="isHover = false"
    >
        <div class="work-cover-image">
            <ImageSlider 
                class="image"
                :class="{ 'active': isReading }"
                type="upload"
                :src="props.workCoverImage"
                object-fit="cover"
            />
            <div v-if="isReading" class="reading-text">浏览中...</div>
        </div>
        <div class="work-info">
            <div class="work-title">{{ props.workTitle }}</div>
            <div class="work-created-at">{{ formatTime(props.workCreatedAt) }}</div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import ImageSlider from '@/component/file/image-slider.vue'
    import { computed, ref } from 'vue'
    import { formatTime } from '@/helper/format'

    const props = withDefaults(defineProps<{
        // 正在浏览中的作品id
        readingWorkId: string
        workId: string
        workTitle: string
        workCoverImage: string
        workCreatedAt: string
    }>(), {
    })
    // 鼠标是否悬浮
    const isHover = ref(false)
    // 当前作品是否正在浏览中
    const isReading = computed(() => props.readingWorkId === props.workId)

</script>

<style scoped>
.work-horizontal-card {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-rows: auto;
    column-gap: 0.7rem;
    border-radius: 0.5rem;
    overflow: hidden;
    cursor: pointer;

    &.hover {
        background-color: var(--root-bg-gray);
        .work-info {
            .work-title {
                font-weight: 500;
                transform: scale(1.01);
            }
        }
    }

    .work-cover-image {
        position: relative;
        .reading-text {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            font-size: 0.8rem;
        }
        .image {
            width:  7rem;
            aspect-ratio: 16 / 9;
            border-radius: 0.5rem;
            &.active {
                filter: blur(3px);
            }
        }
    }

    .work-info {
        height: 100%;
        width: 100%;
        padding: 0.2rem;
        display: grid;
        grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
        grid-template-columns: 100%;
        * {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .work-title {
            font-size: 0.9rem;
        }
        .work-created-at {
            font-size: 0.7rem;
            color: var(--root-gray);
            align-self: end;
        }
    }
}
</style>
