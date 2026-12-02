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
    import type { SegmentItemType } from './type'

    // 导出组件名称实现递归调用
    defineOptions({
        name: 'XcsSegmentItem'
    })

    const emits = defineEmits<{
        (e: 'changeItem', key: string): void
    }>()

    const items = defineModel<SegmentItemType[]>("items")

    const activeChildren = computed(() => {
        if (!items.value) return []
        for (const item of items.value) {
            if (item.active) {
                return item.children
            }
        }
        return []
    })

    const clickItem = (item: SegmentItemType) => {
        if (!items.value) return

        // 查询新活跃项子树的叶节点
        let current = item
        while (current.children.length > 0) {
            let activeChild = undefined
            for (const child of current.children) {
                if (child.active) {
                    activeChild = child
                }
            }
            if (activeChild) {
                current = activeChild
            } else {
                throw new Error("不存在的活跃节点")
            }
        }
        emits('changeItem', current.key)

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

<style lang="css" scoped>
    .segment-items {
        display: flex;
        gap: 0.5rem;
        .segment-item {
            padding: 0.3rem;
            cursor: pointer;
            transition: padding 0.3s ease-in-out;
        }
        .segment-item.active {
            border-bottom: 0.2rem solid var(--root-orange);
        }
    }
</style>