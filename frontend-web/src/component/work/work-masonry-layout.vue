<template>
  <ScrollContainer
    triggerType="bottom"
    :loadMoreCallback="getWorks"
    ref="scrollRef"
  >
    <div class="masonry-box">
      <WorkCard
        class="work-card"
        v-for="work in works"
        :key="work.work.id"
        :workId="work.work.id"
        :workType="work.work.type"
        :workTitle="work.work.title"
        :workCoverUrl="work.coverImageFile.path"
        :workPermission="work.work.permission"
        :userId="work.user.id"
        :userName="work.user.name"
        :userAvatarUrl="work.user.avatar_path"
        @deleteWork="deleteWork(work.work.id)"
      />
    </div>
  </ScrollContainer>
</template>

<script setup lang="ts">
  import WorkCard from './work-card.vue';
  import ScrollContainer from '../common/scroll-container.vue';
  import { useTemplateRef } from 'vue';
  import { EnhancedList } from '@/lib/structure.ts';
  import type { WorksSchema } from '@/api/type.ext';

  const scrollRef = useTemplateRef('scrollRef')
  const props = withDefaults(defineProps<{
    getWorks: () => Promise<boolean>
  }>(), {
  })

  const works = defineModel<EnhancedList<WorksSchema>>('works')

  // 删除作品
  const deleteWork = async (workId: string) => {
    works.value?.delete(workId)
  }

  // 重置
  const reset = async () => {
    works.value?.clear()
    await scrollRef.value?.reset()
  }

  defineExpose({
    reset
  })
</script>

<style scoped lang="scss">
  .masonry-box {
    display: grid;
    grid-template-columns: repeat(auto-fill, 13rem);
    grid-auto-rows: auto;
    align-items: start;
    align-content: start;
    gap: 0.5rem;
    .work-card {
      width: 100%;
    }
  }
</style>
