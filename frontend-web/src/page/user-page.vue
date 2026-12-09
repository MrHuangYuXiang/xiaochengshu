<template>
  <div class="user-page">
    <div class="user-info" v-if="user">
      <UserAvatar 
        class="avatar"
        type="upload"
        width="10rem" 
        :userId="user.user.id" 
        :imgUrl="user.user.avatar_path"
      />
      <div class="info">
        <div class="name">
          <div class="text">{{ user.user.name }}</div>
          <div class="btn-group" v-if="user.user.id !== storage.initData.value?.user.id">
            <FormButton color="default" text="私信" @click="redirectToChatPage" />
          </div>
        </div>
        <div class="tag">
          <div>{{ user.user.gender === 1 ? "男" : "女" }}</div>
          <div>{{ formatBirthday(user.user.birthday || "") }}</div>
        </div>
        <div style="opacity: 0.5;font-size: 0.95rem;">{{ user?.user.desc }}</div>
        <div class="follow">
          <div
            v-if="user"
            @click="globalFollowModal.show('following', user.user.id)"
          >
            关注 {{ user.followingCount }}
          </div>
          <div
            v-if="user"
            @click="globalFollowModal.show('follower', user.user.id)"
          >
            粉丝 {{ user.followerCount }}
          </div>
        </div>
      </div>
    </div>

    <XcsSegment
      v-model:items="segmentItems"
      @changeItem="changeSegment"
    />

    <WorkMasonryLayout
      v-if="isRenderWorkMasonry"
      class="works"
      v-model:works="works"
      :getWorks="getWorks"
      ref="workMasonryLayoutRef"
    />

    <ScrollContainer
      v-if="currentSegmentKey === 'self-collections'"
      ref="workCollectionsRef"
      :loadMoreCallback="getWorkCollections"
    >
      <div
        class="work-collections"
        v-if="currentSegmentKey === 'self-collections'"
      >
        <WorkCollectionCard
          v-for="collection in workCollections"
          :key="collection.id"
          :collectionId="collection.id"
          :collectionName="collection.name"
          :collectionCreatedAt="collection.created_at"
        />
      </div>
    </ScrollContainer>
  </div>
</template>

<script setup lang="ts">
  import UserAvatar from '@/component/user/user-avatar.vue'
  import FormButton from '@/component/form/form-button.vue';
  import WorkMasonryLayout from '@/component/work/work-masonry-layout.vue';
  import XcsSegment from '@/component/xcs/segment/xcs-segment.vue';
  import WorkCollectionCard from '@/component/work/work-collection-card.vue';
  import ScrollContainer from '@/component/common/scroll-container.vue';
  import { computed, onMounted, ref, useTemplateRef } from 'vue'
  import { useRoute } from 'vue-router';
  import { axiosProxy } from '@/api/axios';
  import { formatBirthday } from '@/helper/format'
  import type { paths } from '@/api/gen'
  import { storage } from '@/storage';
  import router from '@/router';
  import { globalFollowModal } from '@/component/global'; 
  import { EnhancedList } from '@/lib/structure.ts';
  import type { WorksSchema, WorkCollectionsSchema } from '@/api/type.ext';

  const workMasonryLayoutRef = useTemplateRef('workMasonryLayoutRef')
  const workCollectionsRef = useTemplateRef('workCollectionsRef')
  const route = useRoute();
  // 分段器字段
  const segmentItems = ref([
    { label: '作品', key: 'self', active: true, children: [
      { label: '作品', key: 'self-public', active: true, children: [] },
      { label: '私密作品', key: 'self-private', active: false, children: [] },
      { label: '合集', key: 'self-collections', active: false, children: [] }
    ] }, 
    { label: '点赞', key: 'like', active: false, children: [] }, 
    { label: '收藏', key: 'collect', active: false, children: [
      { label: '作品', key: 'collect-works', active: true, children: [] },
      { label: '收藏夹', key: 'collect-folder', active: false, children: [] }
    ]}
  ])
  // 当前分段器选中项
  let currentSegmentKey = ref('self-public')
  const user = ref<paths["/get/user"]["post"]["responses"]["200"]["content"]["application/json"]["user"]>()
  const works = ref<EnhancedList<WorksSchema>>(new EnhancedList((item) => {
    return item.work.id
  }, 10))
  const workCollections = ref<EnhancedList<WorkCollectionsSchema>>(new EnhancedList((item) => {
    return item.id
  }, 10))

  // 获取作品
  const getWorks = async () => {
    return await works.value.pagePush(async (currentPage: number, pageSize: number) => {
      const userId = route.params.userId
      if (typeof userId !== "string") return []
      let res: WorksSchema[] = []
      switch (currentSegmentKey.value) {
        // 用户公开作品
        case "self-public":
          res = (await axiosProxy.post<
            paths["/get/public/works"]["post"]["requestBody"]["content"]["application/json"],
            paths["/get/public/works"]["post"]["responses"]["200"]["content"]["application/json"]
          >(`/get/public/works`, {
            page: currentPage,
            pageSize: pageSize,
            targetUserId: userId,
          })).works
          break

        // 用户私密作品
        case "self-private":
          res = (await axiosProxy.post<
            paths["/get/private/works"]["post"]["requestBody"]["content"]["application/json"],
            paths["/get/private/works"]["post"]["responses"]["200"]["content"]["application/json"]
          >(`/get/private/works`, {
            page: currentPage,
            pageSize: pageSize,
            targetUserId: userId,
          })).works
          break

        // 用户点赞作品
        case "like":
          res = (await axiosProxy.post<
            paths["/get/like/works"]["post"]["requestBody"]["content"]["application/json"],
            paths["/get/like/works"]["post"]["responses"]["200"]["content"]["application/json"]
          >(`/get/like/works`, {
            page: currentPage,
            pageSize: pageSize,
            targetUserId: userId,
          })).works
          break

        // 用户收藏作品
        case "collect-works":
          res = (await axiosProxy.post<
            paths["/get/collect/works"]["post"]["requestBody"]["content"]["application/json"],
            paths["/get/collect/works"]["post"]["responses"]["200"]["content"]["application/json"]
          >(`/get/collect/works`, {
            page: currentPage,
            pageSize: pageSize,
            targetUserId: userId,
          })).works
          break

        // 未知键值,返回空数组
        default:
          res = []
      }
      return res
    })
  }

  // 获取作品合集
  const getWorkCollections = async () => {
    return await workCollections.value.pagePush(async (currentPage: number, pageSize: number) => {
      const userId = route.params.userId
      if (typeof userId !== "string") return []
      let res: WorkCollectionsSchema[] = []
      res = (await axiosProxy.post<
        paths["/get/user/work/collections"]["post"]["requestBody"]["content"]["application/json"],
        paths["/get/user/work/collections"]["post"]["responses"]["200"]["content"]["application/json"]
      >(`/get/user/work/collections`, {
        page: currentPage,
        pageSize: pageSize,
        userId: userId,
      })).collections
      return res
    })
  }

  /**
   * 分段器切换
   * 作品合集组件通过条件重新挂载自动触发加载函数,不需要手动触发reset
   * 其他情况需要判断后手动触发组件的reset函数
   */
  const changeSegment = async (key: string) => {
    let isResetWorks = false

    switch (currentSegmentKey.value) {
      case "self-public":
      case "self-private":
      case "like":
      case "collect-works":
        works.value.clear()
        if (key !== "self-collections") {
          isResetWorks = true
        }
        break
      case "self-collections":
        workCollections.value.clear()
        break
    }

    currentSegmentKey.value = key

    if (isResetWorks) {
      await workMasonryLayoutRef.value?.reset()
    }
  }

  // 是否渲染作品瀑布流组件
  const isRenderWorkMasonry = computed(() => {
    return currentSegmentKey.value === "self-public" ||
     currentSegmentKey.value === "self-private" ||
     currentSegmentKey.value === "like" ||
     currentSegmentKey.value === "collect-works"
  })

  // 挂载钩子
  onMounted(async () => {
    // 获取用户数据
    user.value = (await axiosProxy.post<
      paths["/get/user"]["post"]["requestBody"]["content"]["application/json"],
      paths["/get/user"]["post"]["responses"]["200"]["content"]["application/json"]
    >(`/get/user`, {
      userId: route.params.userId as string,
    })).user
  })

  /**
   * 私信用户,重定向到聊天页面
   * 通过url参数传递用户id,由聊天页面调用后端api
   */
  const redirectToChatPage = async () => {
    if (!user.value) return

    // 重定向聊天页面
    router.push({ 
      name: "ChatPage",
      query: {
        // 该参数用于在聊天页面创建会话时对应的用户id
        createOptionUserId: user.value?.user.id,
      }
    })
  }

 </script>

<style scoped lang="scss">
  .user-page {
    height: 100%;
    width: 100%;
    padding: 5rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    .user-info {
      justify-self: start;
      display: flex;
      align-items: center;
      gap: 2.5rem;
      padding-bottom: 3rem;
      .avatar {
        width: 10rem;
        height: 10rem;
      }
      .info {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
        .name {
          display: flex;
          justify-content: space-between;
          .text {
            font-size: 30px;
            font-weight: 600;
          }
          .btn-group {
            display: flex;
            gap: 10px;
          }
        }
        .tag {
          margin-left: 3px;
          font-size: 12px;
          display: flex;
          justify-content: start;
          gap: 10px;
          margin-bottom: 1rem;
        }
        .follow {
          font-size: 0.95rem;
          margin-top: 0.8rem;
          display: flex;
          gap: 1rem;
          div:hover {
            cursor: pointer;
            color: var(--root-orange-light);
          }
          div:active {
            color: var(--root-orange-dark);
          }
        }
      }
    }
    
    .works {
      width: 100%;
    }

    .work-collections {
      width: 100%;
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
  }
</style>
