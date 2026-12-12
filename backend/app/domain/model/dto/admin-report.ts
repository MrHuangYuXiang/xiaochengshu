import { page, reportSchema, userSchema, workDetailSchema } from "./share.js";
import { ReportStatusEnum } from "../enum/admin-report.js";
import z from "zod/v4";

// 获取举报列表输入
export const getReportsInput = z.object({
    ...page,
})

// 获取举报列表输出
export const getReportsOutput = z.object({
    reports: z.array(z.object({
        report: reportSchema,
        // 发起举报的用户
        reporter: userSchema,
    })),
})

// 处理举报输入
export const handleReportInput = z.object({
    reportId: z.string(),
    status: z.number().refine(
        (val) => Object.values(ReportStatusEnum).filter((item) => item !== ReportStatusEnum.PENDING).includes(val),
        { message: "非法的举报状态" }
    ),
})