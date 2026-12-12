import {
    userSchema,
    chatSessionSchema,
    chatSessionMemberSchema,
    chatMessageSchema,
} from "./share.js";
import { page } from "./share.js";
import { DbChatMessagePayload } from "../db-schema/chat.js";
import { ClientChatMessageTypeEnum } from "../enum/chat.js";
import z from "zod/v4";

// 会话聚合模型
export const sessionAggregate = {
    session: chatSessionSchema,
    sessionMember: chatSessionMemberSchema,
    user: userSchema,
    // 最新消息
    latestMessage: chatMessageSchema.nullable(),
    // 未读消息数量
    unreadCount: z.number(),
}

// 消息聚合模型
export const chatMessageAggregate = {
    message: chatMessageSchema,
    user: userSchema,
}

// 创建会话输入
export const createSessionInput = z.object({
    userId: z.string(),
});

// 创建会话输出
export const createSessionOutput = z.object(sessionAggregate);

// 查询会话列表输入
export const getSessionsInput = z.object({
    ...page,
});

// 查询会话列表输出
export const getSessionsOutput = z.object({
    sessions: z.array(z.object(sessionAggregate)),
});

// 查询单个会话输入
export const getSessionInput = z.object({
    sessionId: z.string(),
});

// 查询单个会话输出
export const getSessionOutput = z.object({
    session: z.object(sessionAggregate).optional(),
});

// 置顶会话输入
export const pinSessionInput = z.object({
    sessionMemberId: z.string(),
    isPin: z.number(),
});

// 发送消息输入
export const sendMessageInput = z.object({
    sessionId: z.string(),
    content: z.string(),
    type: z.number(),
    payload: DbChatMessagePayload,
}).refine((data) => {
    if (!Object.values(ClientChatMessageTypeEnum).includes(data.type)) {
        return false
    }
    if (!(data.payload as Record<string, unknown>)[data.type]) {
        return false
    }
    return true
}, { message: "类型非法或类型与载荷不匹配" });

// 发送消息输出
export const sendMessageOutput = z.object(chatMessageAggregate);

// 查询消息输入
export const getMessagesInput = z.object({
    ...page,
    sessionId: z.string(),
});

// 查询消息输出
export const getMessagesOutput = z.object({
    messages: z.array(z.object(chatMessageAggregate)),
});