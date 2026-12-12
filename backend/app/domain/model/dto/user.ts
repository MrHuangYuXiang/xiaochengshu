import { UserGender } from "../enum/user.js";
import { page, userSchema, UserSchemaWithFollow } from "./share.js";
import z from "zod/v4";

// 获取用户详情输入
export const getUserDetailInput = z.object({
    userId: z.string(),
})

// 获取用户详情输出
export const getUserDetailOutput = z.object({
    user: z.object({
        user: UserSchemaWithFollow,
        // 关注数量
        followingCount: z.number(),
        // 粉丝数量
        followerCount: z.number(),
        // 作品数量
        workCount: z.number(),
    }).optional(),
})

// 更新用户信息输入
export const updateUserInput = z.object({
    name: z.string().min(1, "昵称至少为1个字符").max(20, "昵称最多为20个字符"),
    desc: z.string().max(200, "个人介绍最多为200个字符"),
    birthday: z.coerce.date(),
    gender: z.number().refine((val) => UserGender.MALE === val || val === UserGender.FEMALE, { message: "未知的性别类型" }),
    // 是否上传头像
    isUploadAvatar: z.boolean(),
})

// 获取验证码输入
export const smsSendInput = z.object({
    phoneNumber: z.string().min(11, "手机号至少为11个字符").max(11, "手机号最多为11个字符"),
})

// 登录输入
export const loginInput = z.object({
    phoneNumber: z.string().length(11, "手机号必须为11位"),
    code: z.string().length(6, "验证码必须为6位"),
})

// 登录输出
export const loginOutput = z.object({
    token: z.string(),
})

// 获取初始化数据输出
export const getInitDataOutput = z.object({
    user: userSchema,
    unreadMessageCount: z.number(),
})

// 获取用户的关注/粉丝输入
export const getUserFollowsInput = z.object({
    ...page,
    type: z.string().refine((val) => ["following", "follower"].includes(val), { message: "非法的查询类型" }),
    userId: z.string(),
})

// 获取用户的关注/粉丝输出
export const getUserFollowsOutput = z.object({
    users: z.array(UserSchemaWithFollow),
    count: z.number(),
})

// 关注/取关用户输入
export const followUserInput = z.object({
    userId: z.string(),
    isFollow: z.number(),
})

// 移除粉丝输入
export const removeFollowerInput = z.object({
    userId: z.string(),
})