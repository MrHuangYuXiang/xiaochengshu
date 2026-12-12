import { reportSchema } from "./share.js"
import z from "zod/v4";

// 举报输入
export const reportWorkInput = z.object({
    workId: z.string(),
    reportType: z.number(),
    reason: z.string().min(1, "请输入举报原因").max(200, "举报原因最多为200个字符"),
})

// 查询举报类型输出
export const getReportTypesOutput = z.object({
    types: z.array(z.object({
        text: z.string(),
        id: z.number(),
    }))
})

// 查询举报详情输入
export const getReportDetailInput = z.object({
    reportId: z.string(),
})

// 查询举报详情输出
export const getReportDetailOutput = z.object({
    report: reportSchema,
})