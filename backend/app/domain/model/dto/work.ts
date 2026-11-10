import { WorkCollectionTypeEnum, WorkPermissionEnum } from "../enum/work.js";
import { userSchema, workDetailSchema, workSimpleSchema, workCommentSchema, page, workAttachmentSchema, UserSchemaWithFollow, workCollectionSchema } from "./common.js";
import {
    booleanType,
    numberType,
    arrayType,
    stringType,
    objectType,
} from "./index.js";

// 评论聚合模型
export const workCommentAggregate = {
    user: userSchema,
    comment: objectType(workCommentSchema),
    isLiked: numberType,
    likeCount: numberType,
    replyCount: numberType,
}

// 作品聚合模型
export const workAggregate = {
    user: userSchema,
    work: workDetailSchema,
    coverImage: workAttachmentSchema,
}

// 获取作品详情输入
export const getWorkDetailInput = objectType({
    workId: stringType,
})

// 获取作品详情输出
export const getWorkDetailOutput = objectType({
    work: objectType({
        user: UserSchemaWithFollow,
        work: workDetailSchema,
        attachments: arrayType(workAttachmentSchema),
        likeCount: numberType,
        collectCount: numberType,
        isLiked: numberType,
        isCollected: numberType,
    }).optional(),
})

// 获取用户公共作品输入
export const getPublicWorksInput = objectType({
    ...page,
    // 目标用户id
    targetUserId: stringType,
})

// 获取用户公共作品输出
export const getPublicWorksOutput = objectType({
    works: arrayType(objectType(workAggregate)),
})

// 获取用户私密作品输入
export const getPrivateWorksInput = objectType({
    ...page,
    // 目标用户id
    targetUserId: stringType,
})

// 获取用户私密作品输出
export const getPrivateWorksOutput = objectType({
    works: arrayType(objectType(workAggregate)),
})

// 获取用户点赞作品输入
export const getLikeWorksInput = objectType({
    ...page,
    // 目标用户id
    targetUserId: stringType,
})

// 获取用户点赞作品输出
export const getLikeWorksOutput = objectType({
    works: arrayType(objectType(workAggregate)),
})

// 获取用户收藏作品输入
export const getCollecteWorksInput = objectType({
    ...page,
    // 目标用户id
    targetUserId: stringType,
})

// 获取用户收藏作品输出
export const getCollecteWorksOutput = objectType({
    works: arrayType(objectType(workAggregate)),
})

// 获取指定合集作品输入
export const getWorksByCollectionInput = objectType({
    ...page,
    // 目标合集id
    collectionId: stringType,
})

// 获取指定合集作品输出
export const getWorksByCollectionOutput = objectType({
    works: arrayType(objectType(workAggregate)),
})

// 获取推荐作品输入
export const getRecommendWorksInput = objectType({
    ...page,
})

// 获取推荐作品输出
export const getRecommendWorksOutput = objectType({
    works: arrayType(objectType(workAggregate)),
})

// 删除作品输入
export const deleteWorkInput = objectType({
    workId: stringType,
})

// 创建作品合集输入
export const createWorkCollectionInput = objectType({
    name: stringType.min(1, "合集名称至少为1个字符").max(20, "合集名称最多为20个字符"),
    intro: stringType.min(1, "合集介绍至少为1个字符").max(200, "合集介绍最多为200个字符"),
})

// 获取用户的作品合集输入
export const getUserWorkCollectionsInput = objectType({
    userId: stringType,
    ...page,
})

// 获取用户的作品合集输出
export const getUserWorkCollectionsOutput = objectType({
    collections: arrayType(workCollectionSchema),
})

// 获取作品评论输入
export const getWorkCommentsInput = objectType({
    ...page,
    /**
     * 查询类型
     * "top": 查询作品评论
     * "reply": 查询作品评论回复
     */
    type: stringType,
    workId: stringType,
    rootCommentId: stringType,
})

// 获取作品评论输出
export const getWorkCommentsOutput = objectType({
    comments: arrayType(objectType(workCommentAggregate)),
})

// 创建评论输入
export const createWorkCommentInput = objectType({
    content: stringType.min(1, "内容至少为1个字符").max(200, "内容最多为200个字符"),
    workId: stringType,
})

// 创建评论输出
export const createWorkCommentOutput = objectType({
    comment: objectType(workCommentAggregate).optional(),
})

// 回复评论输入
export const replyWorkCommentInput = objectType({
    content: stringType.min(1, "内容至少为1个字符").max(200, "内容最多为200个字符"),
    workId: stringType,
    rootCommentId: stringType,
    parentId: stringType,
})

// 回复评论输出
export const replyWorkCommentOutput = objectType({
    comment: objectType(workCommentAggregate).optional(),
})

// 作品互动公共输入字段
export const workInteractInputFields = {
    workId: stringType,
    workTitle: stringType,
    workCoverImagePath: stringType,
    workUserId: stringType,
}

// 点赞作品输入
export const likeWorkInput = objectType({
    ...workInteractInputFields,
    isLike: numberType,
})

// 收藏作品输入
export const collectWorkInput = objectType({
    ...workInteractInputFields,
    isCollect: numberType,
})

// 分享作品输入
export const shareWorkInput = objectType({
    ...workInteractInputFields,
    workUserName: stringType,
    workUserAvatarPath: stringType,
    sessionId: stringType,
})

// 点赞/取消点赞作品评论输入
export const likeWorkCommentInput = objectType({
    commentId: stringType,
    workId: stringType,
    isLike: numberType,
})

const createWorkCommonFields = {
    title: stringType.min(1, "请输入作品标题").max(20, "作品标题长度不能超过20"),
    content: stringType.min(1, "请输入作品内容").max(200, "作品内容长度不能超过200"),
    // 作品权限 1: 公开 2: 私有
    permission: numberType.refine((value) => {
        if (Object.values(WorkPermissionEnum).includes(value)) return true
        else return false
    }, { message: "权限无效" }),
    // 加入的合集id
    collectionIds: arrayType(stringType),
}

// 创建视频作品输入
export const createVideoWorkInput = objectType({
    ...createWorkCommonFields,
})

// 创建图片作品输入
export const createImageWorkInput = objectType({
    ...createWorkCommonFields,
    // 附件数量
    attachmentCount: numberType.gte(2, "至少需要两个附件").lte(20, "最多上传20个附件"),
})