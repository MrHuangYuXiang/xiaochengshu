<template>
  <div 
    ref="scrollContainerRef"
    class="scroll-container" 
    :style="{
      flexDirection: props.triggerType === 'bottom' ? 'column' : 'column-reverse'
    }"
    @scroll="scrollToBottom"
  >
    <slot></slot>
    <div :class="['tip']" v-if="isEnd">没有更多了^^</div>
    <div :class="['tip']" v-if="isLoading">加载中...</div>
  </div>
</template>

<script setup lang="ts">
  import { nextTick, onMounted, onUnmounted, ref } from 'vue';

  const props = withDefaults(defineProps<{
    // 触发类型 bottom: 底部触发 reverse-top: 逆顶部触发
    triggerType?: 'bottom' | 'reverse-top',
    // 是否启用首次自动触发加载更多
    autoFirstLoad?: boolean,
    // 清理回调函数, 用于重置状态
    clearCallback: () => Promise<void>,
    // 加载更多回调函数, 返回是否还有更多数据
    loadMoreCallback: () => Promise<boolean>
  }>(), {
    triggerType: 'bottom',
    autoFirstLoad: true,
  })

  // 加载中标志位
  const isLoading = ref(false)
  // 无更多数据标志位
  const isEnd = ref(false)

  // 滚动底部加载更多
  const scrollToBottom = async (e: Event) => {
    const target = e.target as HTMLElement
    let diff = 0
    const diffThreshold = 1
    const prevScrollTop = target.scrollTop
    const prevScrollHeight = target.scrollHeight
    const prevClientHeight = target.clientHeight

    // 加载中或无更多数据时, 不触发
    if (isEnd.value || isLoading.value) return
    isLoading.value = true
    switch (props.triggerType) {
      case 'bottom':
        diff = (target.scrollHeight - target.clientHeight) - target.scrollTop
        if (diff <= diffThreshold && diff >= -diffThreshold) {
          await loadMore()
        }
        break

      // 该情况匹配flex-direction: column-reverse时滚动顶部触发,该情况scrollTop为负数
      case 'reverse-top':
        diff = (prevScrollHeight - prevClientHeight) + prevScrollTop
        if (diff <= diffThreshold && diff >= -diffThreshold) {
          await loadMore()
          target.scrollTop = prevScrollTop
        }
        break
    }
    isLoading.value = false
  }

  // 加载更多
  const loadMore = async () => {
    if (isLoading.value || isEnd.value) return
    isLoading.value = true
    isEnd.value = await props.loadMoreCallback()
    isLoading.value = false
  }

  onMounted(async () => {
    if (!props.autoFirstLoad) return
    await loadMore()
  })

  onUnmounted(async () => {
    if (!props.autoFirstLoad) return
    await props.clearCallback()
  })

  // 设置无更多数据标志位
  const setEnd = (flag: boolean = true) => {
    isEnd.value = flag
  }

  // 重置状态
  const reset = async () => {
    isEnd.value = false
    isLoading.value = false
    await props.clearCallback()
    await loadMore()
  }

  defineExpose({
    setEnd,
    reset,
  })
 </script>

<style scoped lang="scss">
  .scroll-container {
    overflow-y: auto;
    overflow-x: hidden;
    display: flex;
    .tip {
      font-size: 0.9rem;
      color: var(--root-gray);
      padding: 1rem 0;
      text-align: center;
    }
  }
</style>
