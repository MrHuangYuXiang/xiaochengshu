<template>
    <div 
        v-if="current !== undefined"
        class="xsc-carousel"
    >
        <slot></slot>
        <div class="bottom-step">
            <div
                v-for="i in stepCount" 
                :key="i"
                :class="{'active': i - 1 === current}"
                class="step-box"
            />
        </div>
        <div
            class="page-tag"   
        >
            {{ current + 1 }} / {{ stepCount }}
        </div>
        <div 
            v-if="current > 0"
            class="left switch-btn"
            @click="switchImage(current - 1)"
        >
            <AppIcon type="chevron-left"/>
        </div>
        <div 
            v-if="current < stepCount - 1"
            class="right switch-btn"
            @click="switchImage(current + 1)"
        >
            <AppIcon type="chevron-right"/>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { onMounted, ref } from 'vue';
    import AppIcon from '@/component/common/AppIcon.vue'

    // 当前已加载数量
    const loadedCount = ref(0)

    const props = defineProps<{
        stepCount: number
        // 加载数据回调,返回新增数量
        loadMoreCallback: () => Promise<number>
        clearCallback: () => Promise<void>
    }>()

    const current = defineModel<number>("current")
    
    const emits = defineEmits<{
        (e: 'switch', index: number): void
    }>()

    // 切换图片
    const switchImage = async (index: number) => {
        emits('switch', index)

        // 如果切换到的图片索引大于等于已加载数量减2,则加载更多数据
        if (index >= loadedCount.value - 2) {
            loadedCount.value += await props.loadMoreCallback()
        }
        current.value = index
    }

    const reset = async () => {
        current.value = 0
        await props.clearCallback()
        loadedCount.value += await props.loadMoreCallback()
    }

    onMounted(async () => {
        loadedCount.value += await props.loadMoreCallback()
    })

    defineExpose({
        reset
    })
</script>

<style scoped lang="scss">
  .xsc-carousel {
    width: 100%;
    height: auto;
    position: relative;
    background-color: var(--root-bg-gray);

    .bottom-step {
        position: absolute;
        bottom: 0;
        left: 0;
        width: 100%;
        height: auto;
        display: flex;
        gap: 2px;
        .step-box {
            height: 8px;
            flex: 1 1 auto;
            border-radius: 8px;
            background-color: var(--root-gray-light);
            transition: background-color 0.3s ease-in-out;
        }
        .step-box.active {
            background-color: var(--root-orange);
        }
    }

    // 右上角页码标签
    .page-tag {
        position: absolute;
        top: 0;
        right: 0;
        padding: 2px 5px;
        background-color: white;
        border-radius: 5px;
        font-size: 0.9rem;
    }

    .switch-btn {
        width: auto;
        height: auto;
        padding: 10px;
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        background-color: white;
        cursor: pointer;
        border-radius: 50%;
    }
    .switch-btn:hover {
    }
    .left {
        left: 5px;
    }
    .right {
        right: 5px;
    }
  }
</style>
