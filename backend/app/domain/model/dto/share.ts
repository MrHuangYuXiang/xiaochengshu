/**
 * 该文件定义基础模型,与数据库实体字段保持一致并做脱敏处理
 */

import { ChatMessageTable, ChatSessionMemberTable, ChatSessionTable, DbChatMessagePayload } from "../db-schema/chat.js";
import z from "zod/v4";
import { createSelectSchema } from 'drizzle-zod';
import { ReportTable } from "../db-schema/report.js";
import { Table } from "drizzle-orm";
import { WorkAttachmentTable, WorkCollectionTable, WorkCommentTable, WorkTable } from "../db-schema/work.js";
import { UserTable } from "../db-schema/user.js";
import { FileTable } from "../db-schema/file.js";
import type { Response } from "express";

// 转换drizzle表为zod对象
const fromDrizzle = <T extends Table>(table: T) => {
    return z.object(createSelectSchema(table).shape)
}

export const page = {
    page: z.coerce.number().meta({ openapiType: "integer" }).min(1, "页码至少为1").default(1),
    pageSize: z.coerce.number().meta({ openapiType: "integer" }).min(1, "每页数量至少为1").max(20, "每页数量最多为20").default(10),
}

const userFields = fromDrizzle(UserTable).omit({
    phone_number: true,
}).shape

// 用户模型
export const userSchema = z.object({
    ...userFields,
})

// 关注关系增强用户模型
export const UserSchemaWithFollow = z.object({
    ...userFields,
    is_follow: z.number(),
    is_followed: z.number(),
})

// 作品简单模型
export const workSimpleSchema = fromDrizzle(WorkTable).omit({
    content: true,
})

// 作品详情模型
export const workDetailSchema = fromDrizzle(WorkTable)

// 作品合集模型
export const workCollectionSchema = fromDrizzle(WorkCollectionTable)

// 作品附件模型
export const workAttachmentSchema = fromDrizzle(WorkAttachmentTable)

// 评论模型
export const workCommentSchema = fromDrizzle(WorkCommentTable)

// 会话模型
export const chatSessionSchema = fromDrizzle(ChatSessionTable)

// 会话成员模型
export const chatSessionMemberSchema = fromDrizzle(ChatSessionMemberTable)

// 聊天消息模型
export const chatMessageSchema = fromDrizzle(ChatMessageTable)

// 举报模型
export const reportSchema = fromDrizzle(ReportTable)

// 文件模型
export const fileSchema = fromDrizzle(FileTable)

// 解析分页参数
export function getPage(body: { page: number, pageSize: number }) {
    return {
        limit: body.pageSize,
        offset: (body.page - 1) * body.pageSize,
    }
}

// 获取请求体
export const getRequestBody = <T extends z.ZodObject>(res: Response) => {
    return res.locals.body as z.infer<T>;
}