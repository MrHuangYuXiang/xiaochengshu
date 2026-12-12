/**
 * 该文件用来定义客户端事件推送模型
 * 所有相关模型需要添加meta: { openapiName: "事件名称" }元数据支持openapi文档生成
 */
import { chatMessageAggregate } from "./chat.js";
import z from "zod/v4";

// 事件枚举定义
export const ClientEventType = {
    // 错误
    error: "error",
    // 心跳
    heartbeat: "heartbeat",
    // 聊天消息推送
    pushChatMessage: "pushChatMessage",
}

export const heartbeatClientEvent = z.object({
    jwt: z.string(),
}).meta({
    openapiName: "heartbeatClientEvent",
})

export const errorClientEvent = z.object({
    msg: z.string(),
}).meta({
    openapiName: "errorClientEvent",
})

export const pushChatMessageClientEvent = z.object(chatMessageAggregate).meta({
    openapiName: "pushChatMessageEvent",
})

export const clientEvents = [
    heartbeatClientEvent,
    errorClientEvent,
    pushChatMessageClientEvent,
]