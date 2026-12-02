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
  import type { SegmentItemType } from './type'
  
  const items = defineModel<SegmentItemType[]>("items")
  const emits = defineEmits(["changeItem"])

  const changeItem = (key: string) => {
    emits("changeItem", key)
  }
</script>

<style scoped lang="scss">
  .segment-box {
    display: flex;
    flex-direction: column;
  }
</style>
