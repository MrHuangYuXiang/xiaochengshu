<!-- 
  必看!!!
  基于BaseModel的组件,如果想实现setup逻辑随isShow变化而重新执行,
  必须由父组件在对应组件中添加v-if,因为BaseModel中的v-if不会影响他们
  的setup执行 
-->

<template>
  <div @click.self="close"  class="modal-background" v-if="isShow">
    <div
      class='modal'
      :style="{ width: props.width, height: props.height }"
    >
      <slot></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
  const props = defineProps({
    // 模态框是否可以关闭
    canClose: {
      type: Boolean,
      default: true
    },
    width: {
      type: String,
      default: 'auto'
    },
    height: {
      type: String,
      default: 'auto'
    },
  })

  const isShow = defineModel<boolean>("show")

  // 点击弹窗外部关闭弹窗
  const close = () => {
    if (props.canClose) isShow.value = false
  }
</script>

<style scoped lang="scss">
  .modal-background {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.2);
    backdrop-filter: blur(5px);
    transition: all 0.5s ease-in-out;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 3;
    .modal {
      white-space: nowrap;
      position: relative;
      background-color: white;
      margin: 5vh auto;
      border-radius: 15px;
      max-height: 100vh;
      max-width: 100vw;
      overflow: hidden;
    }
  }
</style>
