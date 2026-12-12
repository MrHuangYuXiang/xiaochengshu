import { z } from "zod/v4";
import type { Response } from "express";

// 获取请求体
export const getRequestBody = <T extends z.ZodObject>(res: Response) => {
    return res.locals.body as z.infer<T>;
}

// 获取分页参数
export function getRequestPage(res: Response) {
    const page = res.locals.body.page ? Number(res.locals.body.page) : 1
    const pageSize = res.locals.body.pageSize ? Number(res.locals.body.pageSize) : 10
    return {
        limit: pageSize,
        offset: (page - 1) * pageSize,
    }
}

// 解析分页参数
export function getPage(body: { page: number, pageSize: number }) {
    return {
        limit: body.pageSize,
        offset: (body.page - 1) * body.pageSize,
    }
}