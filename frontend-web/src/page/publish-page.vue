<template>
  <div class="publish-page">
    <AppSegment :fields="[{text: '发布图文', key: 'image'}, {text: '发布视频', key: 'video'}]" @change-field="changeField" />
    <div class="publish-form">
      <div class="form-item">
        <div class="item-label">作品标题</div>
        <FormInput ref="titleInputRef" type="textarea" placeholder="请输入文章标题" v-model="form.title" :rule="rules.title"></FormInput>
      </div>
      <div class="form-item">
        <div class="item-label">作品正文</div>
        <FormInput ref="contentInputRef" :rows="20" type="textarea" placeholder="请输入文章正文" v-model="form.content" :rule="rules.content"></FormInput>
      </div>
      <div class="form-item">
        <div class="item-label">作品封面</div>
        <FileUploader
          class="cover-image"
          v-if="!workCoverImage"
          :accept="['image/jpeg', 'image/png']"
          @upload="updateWorkCoverImage"
        />
        <ImageSlider
          v-else
          class="cover-image"
          :src="workCoverImage.url"
          type="local"
          :is-upload-image="false"
          :can-preview="true"
          :can-hover="true"
        />
      </div>
      <div class="form-item" v-if="currentField === 'image'">
        <div class="item-label">上传图片</div>
        <div class="images">
          <ImageSlider
            class="image"
            v-for="(file, index) in workAccatchments"
            type="local"
            :key="index"
            :src="file.url"
            :is-upload-image="false"
            :can-preview="true"
            :can-hover="true"
          >
            <div class="image-options">
              <div class="delete-btn" @click="deleteFile(index)">删除</div>
              <div class="set-cover-btn" @click="updateWorkCoverImage(file.file)">设置封面</div>
            </div>
          </ImageSlider>
          <FileUploader 
            :accept="['image/jpeg', 'image/png']" 
            @upload="addWorkAttachment"
          />
        </div>
      </div>
      <div class="form-item" v-else>
        <div class="item-label">上传视频</div>
        <div class="video">
          <FileUploader :accept="['video/mp4']" @upload="addWorkAttachment" v-if="!workAccatchments[0]" />
          <VideoPlayer 
            :src="workAccatchments[0].url"
            :isUploadFile="false"
            v-else 
          />
        </div>
      </div>
      <div class="form-item">
        <div class="item-label">加入合集</div>
        <FormSelect class="collection-select" :load-more-callback="loadMoreCollection" ref="collectionSelectRef"></FormSelect>
      </div>
      <div class="form-item">
        <div class="item-label">谁可以看</div>
        <div class="form-btn-group">
          <FormRadio v-model="form.permission" text="公开" :value="1"></FormRadio>
          <FormRadio v-model="form.permission" text="仅自己可见" :value="2"></FormRadio>
        </div>
      </div>
      <div class="publish-btn"><FormButton color="orange" text="发布" @click="publish"></FormButton></div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ref, useTemplateRef } from 'vue'
  import FormRadio from '@/component/form/form-radio.vue';
  import FormInput from '@/component/form/form-input.vue';
  import AppSegment from '@/component/common/app-segment.vue';
  import FormButton from '@/component/form/form-button.vue';
  import FileUploader from '@/component/file/file-uploader.vue';
  import ImageSlider from '@/component/file/image-slider.vue';
  import VideoPlayer from '@/component/file/video-player.vue';
  import FormSelect from '@/component/form/form-select.vue';
  import { ElMessage } from 'element-plus';
  import { axiosProxy } from '@/api/axios';
  import type { paths } from '@/api/gen';
  import z from 'zod';
  import { AppError } from '@/error';
  import { storage } from '@/storage';

  const collectionSelectRef = useTemplateRef("collectionSelectRef");
  const titleInputRef = useTemplateRef("titleInputRef");
  const contentInputRef = useTemplateRef("contentInputRef");
  const form = ref({
    title: '',
    content: '',
    permission: 1,
  })
  const rules = {
    title: z.string().min(1, "请输入作品标题").max(20, "作品标题长度不能超过20"),
    content: z.string().min(1, "请输入作品内容").max(200, "作品内容长度不能超过200"),
  }

  // 分段器当前选中项
  const currentField = ref('image')

  // 作品封面图片
  const workCoverImage = ref<{
    file: File,
    url: string,
  }>()

  // 作品附件
  const workAccatchments = ref<{
    file: File,
    url: string,
  }[]>([])

  // 分段器切换
  const changeField = (key: string) => {
    currentField.value = key;
    clear();
  }

  // 清理资源
  const clear = () => {
    form.value.title = '';
    form.value.content = '';
    form.value.permission = 1;
    workAccatchments.value = [];
    workCoverImage.value = undefined;
    collectionSelectRef.value?.clearSelectedOptions();
  }

  // 修改作品封面图片
  const updateWorkCoverImage = (file: File) => {
    workCoverImage.value = {file, url: URL.createObjectURL(file)};
  }

  // 添加作品附件
  const addWorkAttachment = (file: File) => {
      if (!workAccatchments.value.find((item) => item.file.name === file.name)) {
        workAccatchments.value.push({file, url: URL.createObjectURL(file)});
      } else {
        throw new AppError('同名文件已存在')
      }
  }

  // 内存URL对象由子组件释放
  const deleteFile = (index: number) => {
    const file = workAccatchments.value[index];
    if (!file) { return }
    workAccatchments.value.splice(index, 1);
  }

  const publish = async () => {
    if (!collectionSelectRef.value) {
      throw new AppError('未知的collectionSelectRef实例')
    }

    if (
      !titleInputRef.value?.validate() || 
      !contentInputRef.value?.validate()
    ) {
      return
    }

    if (!workCoverImage.value) {
      throw new AppError('请上传作品封面图片')
    }

    if (!workAccatchments.value[0]) {
      throw new AppError('请上传至少一个作品附件')
    }

    if (currentField.value === 'image') {
      const formData = new FormData();
      const jsonData: paths["/create/image/work"]["post"]["requestBody"]["content"]["application/json"] = {
        ...form.value,
        collectionIds: collectionSelectRef.value.getSelectedOptions().map((item) => item.value),
        attachmentCount: workAccatchments.value.length + 1,
      }
      formData.append("json", JSON.stringify(jsonData));
      formData.append("coverImage", workCoverImage.value.file);
      for (const item of workAccatchments.value) {
        formData.append(`workImage`, item.file);
      }
      await axiosProxy.post("/create/image/work", formData, { showLoading: 'circle' })
    } else {
      const formData = new FormData();
      const jsonData: paths["/create/video/work"]["post"]["requestBody"]["content"]["application/json"] = {
        ...form.value,
        collectionIds: [],
      }
      formData.append("json", JSON.stringify(jsonData ));
      formData.append("coverImage", workCoverImage.value.file);
      formData.append("video", workAccatchments.value[0].file);
      await axiosProxy.post("/create/video/work", formData, { showLoading: 'circle' })
    }

    clear();
    ElMessage('发布成功')
  }

  const loadMoreCollection = async (currentPage: number, pageSize: number) => {
    const currentUserId = storage.initData.value?.user.id
    if (!currentUserId) {
      throw new AppError('未知当前用户id')
    }

    const collections = (await axiosProxy.post<
      paths["/get/user/work/collections"]["post"]["requestBody"]["content"]["application/json"],
      paths["/get/user/work/collections"]["post"]["responses"]["200"]["content"]["application/json"]
    >("/get/user/work/collections", {
      userId: currentUserId,
      page: currentPage,
      pageSize: pageSize,
    })).collections

    return collections.map((item) => ({
      label: item.collection.name,
      value: item.collection.id
    }))
  }
</script>

<style scoped lang="scss">
  .publish-page {
    padding: 2rem;
    display: grid;
    grid-template-columns: 75%;
    justify-content: center;
    align-items: start;
    row-gap: 2rem;
  }

  .publish-form {
    display: flex;
    flex-direction: column;
    gap: 30px;
    .form-item {
      flex: 0 0 auto;
      width: 100%;
      display: grid;
      align-items: start;
      grid-template-columns: auto 1fr;
      column-gap: 1.5rem;
      .item-label {
        font-weight: bold;
      }

      .cover-image {
        width: 8rem;
        height: 10rem;
      }

      .images {
        display: grid;
        grid-template-columns: repeat(auto-fill, 8rem);
        grid-auto-rows: 10rem;
        gap: 1rem;
        .image {
          .image-options {
            transition: all 0.3s ease-in-out;
            opacity: 0;
            visibility: hidden;
            position: absolute;
            bottom: 0;
            left: 0;
            width: 100%;
            height: auto;
            display: grid;
            grid-template-columns: 1fr 1fr;
            div {
              text-align: center;
              padding: 0.2rem;
              cursor: pointer;
              font-size: 0.8rem;
              color: white;
              background-color: black;
            }
            div:hover {
              opacity: 0.8;
            }
          }
        }
      }
      .image:hover {
        .image-options {
          opacity: 1;
          visibility: visible;
        }
      }

      .video {
        width: 20rem;
        height: 12rem;
      }

      .collection-select {
        width: 50%;
      }

      .form-btn-group {
        height: 100%;
        display: flex;
        align-items: center;
        gap: 20px;
      }
    }
    .publish-btn {
      width: 100px;
      align-self: end;
    }
  }
</style>
