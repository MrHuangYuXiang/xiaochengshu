import z from "zod/v4";
import { AdminUserRole } from "../enum/admin-user.js";

const adminUserRoleRefine = (value: number) => {
    if (!Object.values(AdminUserRole).includes(value)) return false
    else return true
}

// 登录输入
export const adminLoginInput = z.object({
    employee_id: z.string(),
    password: z.string(),   
})

// 登录输出
export const adminLoginOutput = z.object({
    token: z.string(),
})

// 添加新用户输入
export const adminAddUserInput = z.object({
    employee_id: z.string(),
    role: z.number().refine(adminUserRoleRefine, { message: "不存在的角色" }),
    name: z.string(),
    password: z.string(),
})

// 修改员工信息输入
export const adminUpdateUserInput = z.object({
    user_id: z.string(),
    name: z.string(),
    role: z.number().refine(adminUserRoleRefine, { message: "不存在的角色" }),
    password: z.string(),
})