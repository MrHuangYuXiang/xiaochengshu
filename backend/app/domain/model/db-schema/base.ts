import { int, mysqlTable, varchar, date, datetime, tinyint } from 'drizzle-orm/mysql-core';

// 基础表字段
export const baseTable = {
    id: varchar({ length: 255 }).default("0").notNull(),
    created_at: datetime().default(new Date()).notNull(),
    updated_at: datetime().default(new Date()).notNull(),
}

// id字段
export const idType = () => {
    return varchar({ length: 255 }).notNull()
}

// 文件路径字段
export const filePathType = () => {
    return varchar({ length: 200 }).notNull()
}

// json字段
export const jsonType = () => {
    return varchar({ length: 2000 }).notNull()
}