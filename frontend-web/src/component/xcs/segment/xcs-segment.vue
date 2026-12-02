<!-- 分段器组件 -->

<template>
  <div :class="['segment-box']">
    <XcsSegmentItem
      :items="items"
      @changeItem="changeItem"
    />
  </div>
</template>

<script setup lang="ts">
  import XcsSegmentItem from './xcs-segment-item.vue'
  import type { SegmentItem } from './type'
  import { getActiveItem } from './share'
  import { onMounted } from 'vue'
  
  const items = defineModel<SegmentItem[]>("items")
  const emits = defineEmits(["changeItem"])

  const changeItem = (key: string) => {
    emits("changeItem", key)
  }

  onMounted(() => {
    // 挂载时自动触发一次 changeItem 事件
    if (!items.value) return
    for (const item of items.value) {
      if (item.active) {
        let activeItem = getActiveItem(item)
        emits('changeItem', activeItem.key)
        break
      }
    }
  })
</script>

<style scoped lang="scss">
  .segment-box {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    padding: 0.25rem 0;
  }
</style>