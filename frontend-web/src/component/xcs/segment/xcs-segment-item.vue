<template>
    <div class="segment-items">
        <div 
            v-for="item in items" 
            :key="item.key"
            :class="[
                'segment-item',
                { 'active': item.active }
            ]"
            @click="clickItem(item)"
        >{{ item.label }}</div>
    </div>
    <XcsSegmentItem 
        v-if="activeChildren.length > 0" 
        :items="activeChildren"
        @changeItem="changeItem"
    ></XcsSegmentItem>
</template>

<script lang="ts" setup>
    import { computed } from 'vue';
    import type { SegmentItem } from './type'
    import { getActiveItem } from './share';

    // 导出组件名称实现递归调用
    defineOptions({
        name: 'XcsSegmentItem'
    })

    const emits = defineEmits<{
        (e: 'changeItem', key: string): void
    }>()

    const items = defineModel<SegmentItem[]>("items")

    const activeChildren = computed(() => {
        if (!items.value) return []
        for (const item of items.value) {
            if (item.active) {
                return item.children
            }
        }
        return []
    })

    const clickItem = (item: SegmentItem) => {
        // 如果点击项已选中或有子项,则不处理
        if (!items.value || item.active) return

        // 查询新活跃项子树的叶节点
        let activeItem = getActiveItem(item)
        emits('changeItem', activeItem.key)

        // 选中活跃项
        for (const i of items.value) {
            i.active = false
        }
        item.active = true
    }

    // 冒泡传出子树活跃项变化
    const changeItem = (key: string) => {
        emits('changeItem', key)
    }
</script>

<style lang="scss" scoped>
    .segment-items {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.25rem;

        .segment-item {
            position: relative;
            padding: 0.3rem 0.6rem 0.45rem;
            color: black;
            font-size: 0.95rem;
            line-height: 1.4;
            white-space: nowrap;
            user-select: none;
            cursor: pointer;
            transition: color 0.25s ease-in-out;

            /* 底边用伪元素绘制, 避免改动 DOM 结构 */
            &::after {
                content: '';
                position: absolute;
                left: 0;
                right: 0;
                bottom: 0;
                height: 2px;
                background-color: var(--root-orange);
                border-radius: 1px;
                transform: scaleX(0);
                transform-origin: center center;
                opacity: 0;
                transition:
                    transform 0.3s cubic-bezier(0.4, 0, 0.2, 1),
                    opacity 0.25s ease-in-out;
            }

            &:hover {
                color: var(--root-orange-light);

                &::after {
                    transform: scaleX(0.6);
                    opacity: 0.4;
                }
            }

            &.active {
                color: var(--root-orange);
                font-weight: bold;

                &::after {
                    transform: scaleX(1);
                    opacity: 1;
                }
            }
        }
    }
</style>