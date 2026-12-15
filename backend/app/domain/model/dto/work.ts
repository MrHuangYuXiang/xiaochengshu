import { WorkCollectionTypeEnum, WorkPermissionEnum } from "../enum/work.js";
import { userSchema, workDetailSchema, workSimpleSchema, workCommentSchema, page, workAttachmentSchema, UserSchemaWithFollow, workCollectionSchema, fileSchema } from "./share.js";
import z from "zod/v4";

// 评论聚合模型
export const workCommentAggregate = {
    user: userSchema,
    comment: workCommentSchema,
    isLiked: z.number(),
    likeCount: z.number(),
    replyCount: z.number(),
}

// 作品聚合模型
export const workAggregate = {
    user: userSchema,
    work: workDetailSchema,
    coverImage: workAttachmentSchema,
    coverImageFile: fileSchema,
}

// 获取作品详情输入
export const getWorkDetailInput = z.object({
    workId: z.string(),
})

// 获取作品详情输出
export const getWorkDetailOutput = z.object({
    work: z.object({
        user: UserSchemaWithFollow,
        work: workDetailSchema,
        likeCount: z.number(),
        collectCount: z.number(),
        isLiked: z.number(),
        isCollected: z.number(),
        attachmentCount: z.number(),
    }).optional(),
})

// 获取作品附件输入
export const getWorkAttachmentsInput = z.object({
    ...page,
    workId: z.string(),
})

// 获取作品附件输出
export const getWorkAttachmentsOutput = z.object({
    attachments: z.array(z.object({
        attachment: workAttachmentSchema,
        file: fileSchema,
    })),
})

// 获取用户公共作品输入
export const getPublicWorksInput = z.object({
    ...page,
    // 目标用户id
    targetUserId: z.string(),
})

// 获取用户公共作品输出
export const getPublicWorksOutput = z.object({
    works: z.array(z.object(workAggregate)),
})

// 获取用户私密作品输入
export const getPrivateWorksInput = z.object({
    ...page,
    // 目标用户id
    targetUserId: z.string(),
})

// 获取用户私密作品输出
export const getPrivateWorksOutput = z.object({
    works: z.array(z.object(workAggregate)),
})

// 获取用户点赞作品输入
export const getLikeWorksInput = z.object({
    ...page,
    // 目标用户id
    targetUserId: z.string(),
})

// 获取用户点赞作品输出
export const getLikeWorksOutput = z.object({
    works: z.array(z.object(workAggregate)),
})

// 获取用户收藏作品输入
export const getCollecteWorksInput = z.object({
    ...page,
    // 目标用户id
    targetUserId: z.string(),
})

// 获取用户收藏作品输出
export const getCollecteWorksOutput = z.object({
    works: z.array(z.object(workAggregate)),
})

// 获取指定合集作品输入
export const getWorksByCollectionInput = z.object({
    ...page,
    // 目标合集id
    collectionId: z.string(),
})

// 获取指定合集作品输出
export const getWorksByCollectionOutput = z.object({
    works: z.array(z.object(workAggregate)),
})

// 获取推荐作品输入
export const getRecommendWorksInput = z.object({
    ...page,
})

// 获取推荐作品输出
export const getRecommendWorksOutput = z.object({
    works: z.array(z.object(workAggregate)),
})

// 删除作品输入
export const deleteWorkInput = z.object({
    workId: z.string(),
})

// 创建作品合集输入
export const createWorkCollectionInput = z.object({
    name: z.string().min(1, "合集名称至少为1个字符").max(20, "合集名称最多为20个字符"),
})

// 添加作品到合集输入
export const addWorkToCollectionInput = z.object({
    collectionId: z.string(),
    workIds: z.array(z.string()),
})

// 获取用户的作品合集输入
export const getUserWorkCollectionsInput = z.object({
    userId: z.string(),
    ...page,
})

// 获取用户的作品合集输出
export const getUserWorkCollectionsOutput = z.object({
    collections: z.array(z.object({
        collection: workCollectionSchema,
        work: workSimpleSchema.nullable(),
        imageFile: fileSchema.nullable(),
        workCount: z.number(),
    })),
})

// 获取作品评论输入
export const getWorkCommentsInput = z.object({
    ...page,
    /**
     * 查询类型
     * "top": 查询作品评论
     * "reply": 查询作品评论回复
     */
    type: z.string(),       
    workId: z.string(),
    rootCommentId: z.string(),
})

// 获取作品评论输出
export const getWorkCommentsOutput = z.object({
    comments: z.array(z.object(workCommentAggregate)),
})

// 创建评论输入
export const createWorkCommentInput = z.object({    
    content: z.string().min(1, "内容至少为1个字符").max(200, "内容最多为200个字符"),
    workId: z.string(),
})

// 创建评论输出
export const createWorkCommentOutput = z.object({   
    comment: z.object(workCommentAggregate).optional(),
})

// 回复评论输入
export const replyWorkCommentInput = z.object({
    content: z.string().min(1, "内容至少为1个字符").max(200, "内容最多为200个字符"),
    workId: z.string(),
    rootCommentId: z.string(),
    parentId: z.string(),
})

// 回复评论输出
export const replyWorkCommentOutput = z.object({
    comment: z.object(workCommentAggregate).optional(),
})

// 作品互动公共输入字段
export const workInteractInputFields = {
    workId: z.string(),
    workTitle: z.string(),
    workCoverImagePath: z.string(),
    workUserId: z.string(),
}

// 点赞作品输入
export const likeWorkInput = z.object({
    ...workInteractInputFields,
    isLike: z.number(),
})

// 收藏作品输入
export const collectWorkInput = z.object({
    ...workInteractInputFields,
    isCollect: z.number(),  
})

// 分享作品输入
export const shareWorkInput = z.object({
    ...workInteractInputFields,
    workUserName: z.string(),
    workUserAvatarPath: z.string(),
    sessionId: z.string(),
})

// 点赞/取消点赞作品评论输入
export const likeWorkCommentInput = z.object({
    commentId: z.string(),
    workId: z.string(),
    isLike: z.number(),
})

const createWorkCommonFields = {
    title: z.string().min(1, "请输入作品标题").max(20, "作品标题长度不能超过20"),
    content: z.string().min(1, "请输入作品内容").max(200, "作品内容长度不能超过200"),
    // 作品权限 1: 公开 2: 私有
    permission: z.number().refine((value) => {
        if (Object.values(WorkPermissionEnum).includes(value)) return true
        else return false
    }, { message: "权限无效" }),
    // 加入的合集id
    collectionIds: z.array(z.string()),
}

// 创建视频作品输入
export const createVideoWorkInput = z.object({
    ...createWorkCommonFields,
})

// 创建图片作品输入
export const createImageWorkInput = z.object({
    ...createWorkCommonFields,
    // 附件数量
    attachmentCount: z.number().gte(2, "至少需要两个附件").lte(20, "最多上传20个附件"),
})