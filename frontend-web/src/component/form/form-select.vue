<template>
    <div class="form-select">
        <div class="select" @click.self="isShowFloating = true">
            <div v-if="selectedOption.length === 0" class="option">请选择</div>
            <div v-for="option in selectedOption" :key="option.value" class="selected-option option">
                <div>{{ option.label }}</div>
                <AppIcon type="close" class="close-icon" :can-animate="true" @click="removeOption(option.value)"></AppIcon>
            </div>
        </div>
        <FloatingWindow v-model:show="isShowFloating" v-show="isShowFloating" class="options">
            <ScrollContainer
                :load-more-callback="loadMore"
                class="options-scroll"
            >
                <div v-for="option in options" :key="option.value" class="option" @click="selectOption(option)">
                    {{ option.label }}
                </div>
            </ScrollContainer>
        </FloatingWindow>
    </div>
</template>

<script lang="ts" setup>
    import { ref } from 'vue';
    import FloatingWindow from '@/component/common/floating-window.vue'
    import AppIcon from '@/component/common/AppIcon.vue'
    import ScrollContainer from '../common/scroll-container.vue';

    type Option = {
        label: string
        value: string
    }

    const props = defineProps<{
        loadMoreCallback: (currentPage: number, pageSize: number) => Promise<Option[]>
    }>()
    const isShowFloating = ref<boolean>(false)
    const options = ref<Array<Option>>([])
    const pageSize = 10
    let currentPage = 1
    // 已选择的选项
    const selectedOption = ref<Array<Option>>([])
    const selectedOptionSet = ref<Set<string>>(new Set())

    const loadMore = async () => {
        const data = await props.loadMoreCallback(currentPage, pageSize)
        options.value.push(...data)
        currentPage += 1
        return data.length !== pageSize
    }
        
    const selectOption = (option: Option) => {
        // 未选择该选项时
        if (!selectedOptionSet.value.has(option.value)) {
            selectedOption.value.push(option)
            selectedOptionSet.value.add(option.value)
        }
        isShowFloating.value = false
    }

    const removeOption = (optionValue: string) => {
        selectedOption.value = selectedOption.value.filter((item) => item.value !== optionValue)
        selectedOptionSet.value.delete(optionValue)
    }

    // 获取选中的options
    const getSelectedOptions = () => {
        return selectedOption.value
    }

    // 清空选中的options
    const clearSelectedOptions = () => {
        selectedOption.value = []
        selectedOptionSet.value.clear()
    }

    defineExpose({
        getSelectedOptions,
        clearSelectedOptions,
    })
</script>

<style scoped lang="scss">
  .form-select {
    position: relative;
    font-size: 0.8rem;
    .select {
        cursor: pointer;
        width: 100%;
        padding: 0.5rem;
        border-radius: 0.5rem;
        background-color: var(--root-bg-gray);
        display: flex;
        gap: 0.25rem;
        .option {
            flex: 0 0 auto;
            padding: 0.25rem;
        }
        .selected-option {
            display: flex;
            align-items: center;
            gap: 0.25rem;
            cursor: default;
            background-color: white;
            border-radius: 0.5rem;
            .close-icon {
                width: 0.7rem;
                height: 0.7rem;
                cursor: pointer;
            }
        }
    }
    .select:hover {
        background-color: var(--root-bg-gray-dark);
    }
    .options {
        width: 100%;
        height: 8rem;
        background-color: var(--root-bg-gray);
        border-radius: 0 0 0.5rem 0.5rem; 
        .options-scroll {
            height: 100%;
            .option {
                padding: 0.25rem 0.5rem;
                cursor: pointer;
            }
            .option:hover {
                background-color: var(--root-bg-gray-dark);
            }
        }
    }
  }
</style>