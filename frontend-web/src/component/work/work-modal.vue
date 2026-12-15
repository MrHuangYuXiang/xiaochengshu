<!-- 
  该组件中对于grid布局有一个重要的坑:
  1fr解析为minmax(auto,1fr),如果内层不是滚动容器(overflow: none),那么轨道最小高度等于内层元素实际高度,如果
  内层实际高度大于剩余空间高度,那么轨道高度等于内层实际高度,导致更内层的元素无法正常去滚动;如果内层是滚动元素
  auto默认为0,这种情况不会出现问题.所以最好不要用1fr而是minmax(0, 1fr)
-->

<template>
  <BaseModal 
    v-model:show="globalWorkModal.isShow.value"
    width="60vw"
    height="90vh"
  >
    <div class="work-modal" v-if="work">
      <XscCarousel
        v-if="work.work.type === 1"
        class="image-carousel"
        ref="carouselRef"
        v-model:current="currentImageIndex"
        :step-count="work.attachmentCount"
        :load-more-callback="getMoreWorkAttachments"
        :clear-callback="clearWorkAttachments"
        @switch="switchWorkImage"
      >
        <XcsImage
          class="work-image"
          type="upload"
          :src="workAttachments.getIndex(currentImageIndex)?.file.path || ''"
          :canPreview="true"
        />
      </XscCarousel>
      <VideoPlayer
        v-else-if="work.work.type === 2"
        :src="workAttachments.getIndex(0)?.file.path || ''"
      />

      <div class="right-bar">
        <XcsSegment
          v-model:items="segmentItems"
          @change-item="changeSegment"
        />
        <div 
          v-if="segmentActiveKey === 'detail'"
          class="work-detail"
        >
            <UserFollowCard
              class="user"
              :user-id="work.user.id"
              :user-name="work.user.name"
              :user-avatar-url="work.user.avatar_path"
              :is-follow="work.user.is_follow"
              :is-followed="work.user.is_followed"
              :follow-callback="followCallback"
            />

            <XcsScroller
              class="work"
              :loadMoreCallback="getMoreTopComments"
              :clearCallback="clearTopComments"
              trigger-type="bottom"
            >
              <div class="work-body">
                <div class="title">{{ work?.work.title }}</div>
                <div class="content">{{ work?.work.content }}</div>
                <div class="info">{{ formatTime(work?.work.created_at || '') }}</div>
                <div style="border-top: 1px solid #d4d3d3;margin: 8px 0;" ></div>
                <div class="comment-list">
                  <CommentCard
                    v-for="comment in comments" :key="comment.comment.id"
                    :userId="comment.user.id"
                    :userName="comment.user.name"
                    :userAvatarUrl="comment.user.avatar_path"
                    :commentId="comment.comment.id"
                    :commentContent="comment.comment.content"
                    :commentCreatedAt="comment.comment.created_at"
                    :parentUserName="''"
                    :isLiked="comment.isLiked"
                    :likeCount="comment.likeCount"
                    class="item"
                    v-show="comments.list.length() > 0"
                    @clickReply="triggerFocus({
                      parentId: comment.comment.id,
                      rootCommentId: comment.comment.id,
                      replyContent: comment.comment.content,
                      replyUserName: comment.user.name
                    })"
                    @click-like="likeComment('comment', comment.comment.id, '')"
                  >
                    <template #bottom>
                      <div class="reply" v-show="repliesMap.get(comment.comment.id)!.count() > 0">
                        <CommentCard
                          v-for="reply in repliesMap.get(comment.comment.id)"
                          :key="reply.data.comment.id"
                          class="reply-item"
                          :parentUserName="reply.data.comment.parent_id === comment.comment.id ? '' : reply.parent!.data.user.name"
                          :userName="reply.data.user.name"
                          :userAvatarUrl="reply.data.user.avatar_path"
                          :commentId="reply.data.comment.id"
                          :commentContent="reply.data.comment.content"
                          :commentCreatedAt="reply.data.comment.created_at"
                          :isLiked="reply.data.isLiked"
                          :likeCount="reply.data.likeCount"
                          @clickReply="triggerFocus({
                            parentId: reply.data.comment.id,
                            rootCommentId: comment.comment.id,
                            replyContent: reply.data.comment.content,
                            replyUserName: reply.data.user.name
                          })"
                          @click-like="likeComment('reply', comment.comment.id, reply.data.comment.id)"
                        />
                      </div>
                      <div class="more" v-show="comment.replyCount > 0">
                        <div style="border-bottom: 1.5px solid #d4d3d3;width: 25px;margin-right: 6px;"></div>
                        <div class="more-item" @click="getReplies(comment.comment.id)" v-show="!repliesMap.get(comment.comment.id)!.isEnd">
                          <div v-show="repliesMap.get(comment.comment.id)!.count() === 0">展开 {{ comment.replyCount }} 条回复</div>
                          <div v-show="repliesMap.get(comment.comment.id)!.count() > 0">展开更多</div>
                          <div style="width: 0.8rem; height: 0.8rem;"><AppIcon type="arrow-down-outline" /></div>
                        </div>
                        <div class="more-item" @click="clearReplies(comment.comment.id)" v-show="repliesMap.get(comment.comment.id)!.count() > 0">
                          <div>收起</div>
                          <div style="width: 0.8rem; height: 0.8rem;"><AppIcon type="arrow-up-outline" /></div>
                        </div>
                      </div>
                    </template>
                  </CommentCard>
                </div>
              </div>
            </XcsScroller>

            <div class="publish-form">
              <WorkShareFloating
                v-if="work"
                v-model:show="isShowShareFloating"
                :workId="work.work.id"
                :workTitle="work.work.title"
                :workCoverUrl="''"
                :userId="work.user.id"
                :userName="work.user.name"
                :userAvatarUrl="work.user.avatar_path"
              />
              <div :class="{'reply-content': true, 'focus': isInputFocus && replyTarget !== undefined}">
                回复{{ replyTarget?.replyUserName }} {{ replyTarget?.replyContent }} : 
              </div>
              <div class="publish-input">
                <FormInput 
                  class="textarea"
                  :class="{'focus': isInputFocus}"
                  type="textarea"
                  :rows="1"
                  placeholder="请输入评论内容"
                  ref="textareaRef"
                  @click="triggerFocus()"
                  v-model="inputContent"
                  :rule="rule"
                />
                <div :class="{'focus': isInputFocus, 'interaction': true}">
                  <div class="item" @click="likeWork">
                    <AppIcon v-if="work?.isLiked === 0" type="heart" />
                    <AppIcon v-else type="heart-fill" fill="red" />
                    <div>{{ work?.likeCount }}</div>
                  </div>
                  <div class="item" @click="collectWork">
                    <AppIcon v-if="work?.isCollected === 0" type="star" />
                    <AppIcon v-else type="star-fill" fill="yellow" />
                    <div>{{ work?.collectCount }}</div>
                  </div>
                  <div class="item">
                    <AppIcon type="share" @click="isShowShareFloating = true" />
                  </div>
                </div>
              </div>
              <div :class="{'bottom-btns': true, 'focus': isInputFocus}">
                <div><FormButton text="取消" @click="isInputFocus = false" color="default" /></div>
                <div><FormButton text="发布" @click="publish" color="orange" /></div>
              </div>
            </div>
        </div>

        <!-- 合集作品列表 -->
        <XcsScroller
          class="work-collection"
          :loadMoreCallback="getMoreCollectionWorks"
          :clearCallback="clearCollectionWorks"
          v-else-if="segmentActiveKey === 'collection' && globalWorkModal.collection.value"
        >
          <div class="collection-works">
            <div class="collection-name">{{ globalWorkModal.collection.value?.collection.name }}</div>
            <div class="collection-info">
              <div>创建于{{ formatTime(globalWorkModal.collection.value?.collection.created_at) }}</div>
              <div class="dot" />
              <div>共 {{ globalWorkModal.collection.value?.workCount }} 作品</div>
            </div>
            <WorkHorizontalCard
              v-for="collectionWork in collectionWorks" 
              :key="collectionWork.work.id"
              :readingWorkId="work.work.id"
              :workId="collectionWork.work.id"
              :work-title="collectionWork.work.title"
              :work-cover-image="collectionWork.coverImageFile.path"
              :work-created-at="collectionWork.work.created_at"
              @click="clickCollectionWork(collectionWork.work.id)"
            />
          </div>
        </XcsScroller>
      </div>
    </div>

    <div v-else>
      作品不存在
    </div>
  </BaseModal>
</template>

<script setup lang="ts">
  import BaseModal from '../common/BaseModal.vue';
  import UserFollowCard from '../user/user-follow-card.vue';
  import AppIcon from '../common/AppIcon.vue';
  import FormButton from '../form/form-button.vue';
  import CommentCard from './comment-card.vue';
  import FormInput from '../form/form-input.vue';
  import VideoPlayer from '../file/video-player.vue';
  import WorkShareFloating from './work-share-floating.vue';
  import XcsSegment from '../xcs/segment/xcs-segment.vue';
  import XcsScroller from '../xcs/scroller/xcs-scroller.vue';
  import XcsImage from '../xcs/file/xcs-image.vue';
  import XscCarousel from '../xcs/carousel/xsc-carousel.vue';
  import WorkHorizontalCard from './work-horizontal-card.vue';
  import { formatTime } from '@/helper/format';
  import { computed, onMounted, ref, useTemplateRef } from 'vue';
  import type { paths } from '@/api/gen';
  import type { WorkAttachmentSchema, workCommentSchema, WorkSchema, WorksSchema } from '@/api/type.ext'
  import { Forest } from '@/lib/structure.ts';
  import { axiosProxy } from '@/api/axios.ts';
  import { EnhancedList } from '@/lib/structure.ts';
  import { ElMessage } from 'element-plus';
  import { globalWorkModal } from '../global.ts';
  import z from 'zod';

  const textareaRef = useTemplateRef('textareaRef')
  const carouselRef = useTemplateRef('carouselRef')
  const work = ref<WorkSchema>()
  // 作品附件
  const workAttachments = ref(
    new EnhancedList<WorkAttachmentSchema>((item: WorkAttachmentSchema) => {
      return item.attachment.id
    }, 10)
  )
  // 合集作品
  const collectionWorks = ref(
    new EnhancedList<WorksSchema>((item: WorksSchema) => {
      return item.work.id
    }, 10)
  )
  const comments = ref(
    new EnhancedList<workCommentSchema>((item: workCommentSchema) => {
      return item.comment.id
    }, 6)
  )
  // 评论回复映射表
  const repliesMap = ref(new Map<string, Forest<workCommentSchema>>())
  // 当前图片索引
  const currentImageIndex = ref(0)

  // 表单相关
  const isInputFocus = ref(false)
  const inputContent = ref('')
  const rule = z.string().min(1, "请输入评论内容").max(200, "评论内容长度不能超过200")

  // 回复的目标评论,仅当回复时有值,评论作品时为undefined
  const replyTarget = ref<{
    parentId: string,
    rootCommentId: string,
    replyContent: string,
    replyUserName: string,
  }>()

  // 显示分享浮动框
  const isShowShareFloating = ref(false)

  // 右侧栏分段器相关变量
  let segmentItems = ref([
      { label: '详情', key: 'detail', children: [], active: true },
    ])
  if (globalWorkModal.collection.value) {
    segmentItems.value.push({ label: '合集', key: 'collection', children: [], active: true })
    segmentItems.value[0]!.active = false
  }
  const segmentActiveKey = ref(globalWorkModal.collection.value ? 'collection' : 'detail')

  // 获取作品详情数据
  const getWorkDetail = async () => {
    // 获取作品信息
    work.value = (await axiosProxy.post<
      paths["/get/work"]["post"]["requestBody"]["content"]["application/json"],
      paths["/get/work"]["post"]["responses"]["200"]["content"]["application/json"]
    >(`/get/work`, {
      workId: globalWorkModal.workId.value
    })).work
  }

  // 获取合集作品
  const getMoreCollectionWorks = async () => {
    return await collectionWorks.value.pagePush(async (currentPage: number, pageSize: number) => {
      if (!globalWorkModal.collection.value) return []
      else return (await axiosProxy.post<
        paths["/get/collection/works"]["post"]["requestBody"]["content"]["application/json"],
        paths["/get/collection/works"]["post"]["responses"]["200"]["content"]["application/json"]
        >(`/get/collection/works`, {
          pageSize: pageSize,
          page: currentPage,
          collectionId: globalWorkModal.collection.value.collection.id,
        })).works
    })
  }

  // 清理合集作品
  const clearCollectionWorks = async () => {
    collectionWorks.value.clear()
  }

  // 切换作品附件
  const switchWorkImage = async (index: number) => {
    currentImageIndex.value = index

    // 如果当前图片索引大于等于已加载附件数量,则请求更多作品附件
    if (index >= workAttachments.value.pageSize - 2) {
      await getMoreWorkAttachments()
    }
  }

  // 获取作品附件
  const getMoreWorkAttachments = async () => {
    let addCount = 0
    await workAttachments.value.pagePush(async (currentPage: number, pageSize: number) => {
      if (!work.value) return []
      const res = await axiosProxy.post<
        paths["/get/work/attachments"]["post"]["requestBody"]["content"]["application/json"],
        paths["/get/work/attachments"]["post"]["responses"]["200"]["content"]["application/json"]
        >(`/get/work/attachments`, {
          page: currentPage,
          pageSize: pageSize,
          workId: work.value.work.id,
        })
      addCount += res.attachments.length
      return res.attachments
    })
    return addCount
  }

  // 清理作品附件
  const clearWorkAttachments = async () => {
    workAttachments.value.clear()
  }

  // 初始化评论回复映射表
  const initRepliesMap = (commentId: string) => {
    repliesMap.value.set(commentId, new Forest<workCommentSchema>(
      3,
      (item: workCommentSchema) => item.comment.id,
      (item: workCommentSchema) => item.comment.parent_id,
    ))
  }

  // 获取更多顶层评论
  const getMoreTopComments = async () => {
    return await comments.value.pagePush(async (currentPage: number, pageSize: number) => {
      if (!work.value) return []
      const res = await axiosProxy.post<
        paths["/get/work/comments"]["post"]["requestBody"]["content"]["application/json"],
        paths["/get/work/comments"]["post"]["responses"]["200"]["content"]["application/json"]
      >(`/get/work/comments`, {
        page: currentPage,
        pageSize: pageSize,
        workId: work.value.work.id,
        type: "top",
        rootCommentId: '',
      })

      // 更新回复映射表
      for (const comment of res.comments) {
        await initRepliesMap(comment.comment.id)
      }

      return res.comments
    })
  }

  const clearTopComments = async () => {
    comments.value.clear()
    repliesMap.value.clear ()
  }

  // 点击评论下方回复按钮或评论作品时触发,设置相关变量
  const triggerFocus = (target?: typeof replyTarget.value) => {
    // 如果当前输入框聚焦,直接忽略这次点击,防止回复过程中被打断的情况
    if (target === undefined && isInputFocus.value) {
      return
    }

    replyTarget.value = target
    isInputFocus.value = true
    textareaRef.value?.focus()
  }

  // 发表作品评论/回复
  const publish = async () => {
    let comment: workCommentSchema | undefined

    if (!work.value) return

    // 表单校验
    if (!textareaRef.value?.validate()) return

    if (!replyTarget.value) {
      comment = (await axiosProxy.post<
        paths["/create/work/comment"]["post"]["requestBody"]["content"]["application/json"],
        paths["/create/work/comment"]["post"]["responses"]["200"]["content"]["application/json"]
      >("/create/work/comment", {
        content: inputContent.value,
        workId: work.value.work.id,
      })).comment
    } else {
      comment = (await axiosProxy.post<
        paths["/reply/work/comment"]["post"]["requestBody"]["content"]["application/json"],
        paths["/reply/work/comment"]["post"]["responses"]["200"]["content"]["application/json"]
      >("/reply/work/comment", {
        content: inputContent.value,
        workId: work.value.work.id,
        parentId: replyTarget.value.parentId,
        rootCommentId: replyTarget.value.rootCommentId,
      })).comment
    }

    if (!comment) return

    // 添加评论
    if (replyTarget.value !== undefined) {
      repliesMap.value.get(replyTarget.value.rootCommentId)?.addChild(comment)
    } else {
      comments.value.unshift(comment)
      initRepliesMap(comment.comment.id)
    }

    // 清理相关资源并显示成功提示
    inputContent.value = ''
    isInputFocus.value = false
    ElMessage("评论成功")
  }

  // 获取评论回复
  const getReplies = (commentId: string) => {
    const reply = repliesMap.value.get(commentId)
    reply?.pageAddChildren(async (currentPage: number, pageSize: number) => {
      const res = await axiosProxy.post<
        paths["/get/work/comments"]["post"]["requestBody"]["content"]["application/json"],
        paths["/get/work/comments"]["post"]["responses"]["200"]["content"]["application/json"]
      >(`/get/work/comments`, {
        page: currentPage,
        pageSize: pageSize,
        type: "reply",
        rootCommentId: commentId,
        workId: work.value!.work.id,
      })
      return res.comments
    })
  }

  // 收起评论回复
  const clearReplies = (commentId: string) => {
    const reply = repliesMap.value.get(commentId)
    reply?.clear()
  }

  // 点赞作品
  const likeWork = async () => {
    // if (!coverAttachment) return
    // if (!work.value) return

    // // 更新点赞状态
    // work.value.isLiked = work.value.isLiked === 1 ? 0 : 1
    // work.value.likeCount = work.value.isLiked === 1 ? work.value.likeCount + 1 : work.value.likeCount - 1

    // await axiosProxy.post<
    //   paths["/like/work"]["post"]["requestBody"]["content"]["application/json"],
    //   paths["/like/work"]["post"]["responses"]["200"]["content"]["application/json"]
    // >("/like/work", {
    //   workId: work.value.work.id,
    //   workTitle: work.value.work.title,
    //   workCoverImagePath: coverAttachment.path,
    //   workUserId: work.value.work.user_id,
    //   isLike: work.value.isLiked,
    // })

    // ElMessage(work.value.isLiked === 1 ? "点赞成功" : "取消点赞成功")
  }

  // 收藏作品
  const collectWork = async () => {
    // if (!coverAttachment) return
    // if (!work.value) return

    // // 更新收藏状态
    // work.value.isCollected = work.value.isCollected === 1 ? 0 : 1
    // work.value.collectCount = work.value.isCollected === 1 ? work.value.collectCount + 1 : work.value.collectCount - 1

    // await axiosProxy.post<
    //   paths["/collect/work"]["post"]["requestBody"]["content"]["application/json"],
    //   paths["/collect/work"]["post"]["responses"]["200"]["content"]["application/json"]
    // >("/collect/work", {
    //   workId: work.value.work.id,
    //   workTitle: work.value.work.title,
    //   workCoverImagePath: coverAttachment.path,
    //   workUserId: work.value.work.user_id,
    //   isCollect: work.value.isCollected,
    // })

    // ElMessage(work.value.isCollected === 1 ? "收藏成功" : "取消收藏成功")
  }

  // 点赞评论
  const likeComment = async (type: "comment" | "reply", commentId: string, replyId: string) => {
    const comment = type === "comment" ? comments.value.get(commentId) : repliesMap.value.get(commentId)?.get(replyId)
    if (!comment) return

    await axiosProxy.post<
      paths["/like/work/comment"]["post"]["requestBody"]["content"]["application/json"],
      paths["/like/work/comment"]["post"]["responses"]["200"]["content"]["application/json"]
    >("/like/work/comment", {
      commentId: comment.comment.id,
      workId: work.value!.work.id,
      isLike: comment.isLiked === 1 ? 0 : 1,
    })

    // 更新点赞状态
    comment.isLiked = comment.isLiked === 1 ? 0 : 1
    comment.likeCount = comment.isLiked === 1 ? comment.likeCount + 1 : comment.likeCount - 1
    ElMessage(comment.isLiked === 1 ? "点赞成功" : "取消点赞成功")
  }

  // 关注用户回调
  const followCallback = () => {
    if (work.value) {
      work.value.user.is_follow = work.value?.user.is_follow === 1 ? 0 : 1
      return work.value?.user.is_follow
    }
    return 0
  }

  // 分段器切换
  const changeSegment = (key: string) => {
    segmentActiveKey.value = key
  }

  // 点击合集作品
  const clickCollectionWork = async (workId: string) => {
    // 点击当前作品,则不处理
    if (workId === work.value?.work.id) return

    globalWorkModal.workId.value = workId
    // 获取作品详情
    await getWorkDetail()
    // 重置轮播组件
    await carouselRef.value?.reset()
  }

  // 挂载后加载作品
  onMounted(async () => {
    await getWorkDetail()
  })
</script>

<style scoped lang="scss">
  .work-modal {
    width: 100%;
    height: 100%;
    display: grid;
    grid-template-columns: 3fr 2fr;
    grid-template-rows: 100%;

    .image-carousel {
      width: 100%;
      height: 100%;
      .work-image {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
    }

    .right-bar {
      height: 100%;
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
      grid-template-columns: 100%;
      padding: 1.5rem;
      row-gap: 1rem;

      // 作品详情
      .work-detail {
        display: grid;
        height: 100%;
        grid-template-rows: auto 1fr auto;
        grid-template-columns: 100%;
        row-gap: 1rem;
        .user {
          padding-bottom: 1rem;
          border-bottom: 1px solid #e5e5e5;
        }

        .work {
          height: 100%;
          overflow-y: auto;
          .work-body {
            width: 100%;
            display: flex;
            flex-direction: column;
            gap: 10px;
            .title {
              font-size: 1.2rem;
              font-weight: bold;
            }
            .content {
              font-size: 1rem;
              line-height: 1.5;
            }
            .info {
              margin-top: 20px;
              font-size: 0.9rem;
              opacity: 0.5;
            }
            .comment-list {
              margin-top: 20px;
              display: flex;
              flex-direction: column;
              gap: 20px;
              .reply {
                display: flex;
                flex-direction: column;
                gap: 10px;
                padding-top: 20px;
              }
              .more {
                display: flex;
                align-items: center;
                margin-top: 10px;
                font-size: 0.8rem;
                color: var(--root-gray);
                .more-item {
                  display: flex;
                  align-items: center;
                  margin-right: 5px;
                }
                .more-item:hover {
                  cursor: pointer;
                  color: var(--root-gray-light);
                }
                .more-item:active {
                  color: var(--root-gray-dark);
                }
              }
            }
          }
        }

        .publish-form {
          position: relative;
          border-top: 1px solid #e5e5e5;
          background-color: white;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 5px;
          .reply-content {
            margin: 0;
            font-size: 12px;
            color: var(--root-gray);
            height: 0px;
            transition: all 0.2s ease-in-out;
            visibility: hidden;
            opacity: 0;
          }
          .reply-content.focus {
            height: 20px;
            visibility: visible;
            opacity: 1;
            margin-bottom: 5px;
          }
          .publish-input {
            transition: all 0.2s ease-in-out;
            width: 100%;
            display: flex;
            gap: 1rem;
            .interaction {
              flex: 0 0 auto;
              min-width: 0;
              display: flex;
              align-items: center;
              gap: 15px;
              transition: all 0.2s ease-in-out;
              opacity: 1;
              .item {
                transition: all 0.15s ease-in-out;
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 4px;
              }
              .item:hover {
                transform: scale(1.2);
              }
              .item:active {
                transform: scale(0.8);
              }
            }
            .interaction.focus {
              flex-basis: 0;
              opacity: 0;
              transform: translateX(200%);
            }
            .textarea {
              transition: all 0.2s ease-in-out;
              flex: 1 1 auto;
            }
          }
          .bottom-btns {
            transition: all 0.2s ease-in-out;
            display: flex;
            justify-content: end;
            align-items: center;
            gap: 10px;
            height: 0px;
            visibility: hidden;
            overflow: hidden;
          }
          .bottom-btns.focus {
            height: 40px;
            visibility: visible;
            margin-bottom: 5px;
          }
        }
      }

      // 作品合集 
      .work-collection {
        height: 100%;
        .collection-works {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          .collection-name {
            font-weight: 500;
          }
          .collection-info {
            display: flex;
            gap: 0.5rem;
            font-size: 0.8rem;
            color: var(--root-gray);
            margin-bottom: 1rem;
            align-items: center;
            .dot {
              width: 4px;
              height: 4px;
              border-radius: 50%;
              background-color: var(--root-gray);
            }
          }
        }
      }
    }
  }
</style>
