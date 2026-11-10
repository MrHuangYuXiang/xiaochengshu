import { int, mysqlTable, varchar, date, datetime, tinyint, unique } from 'drizzle-orm/mysql-core';
import { baseTable, idType } from './base.js';

// 作品表
export const WorkTable = mysqlTable('work', {
    ...baseTable,
    title: varchar({ length: 20 }).notNull(),
    content: varchar({ length: 200 }).notNull(),
    user_id: idType(),
    type: tinyint().notNull(),
    permission: tinyint().notNull(),
});

// 作品附件表
export const WorkAttachmentTable = mysqlTable('work_attachment', {
    ...baseTable,
    type: tinyint().notNull(),
    work_id: idType(),
    path: varchar({ length: 255 }).notNull(),
});

// 作品合集表
export const WorkCollectionTable = mysqlTable('work_collection', {
    ...baseTable,
    type: tinyint().notNull(),
    name: varchar({ length: 20 }).notNull(),
    intro: varchar({ length: 200 }).notNull(),
    user_id: idType(),
});

// 作品合集关联表
export const WorkCollectionRelationTable = mysqlTable('work_collection_relation', {
    ...baseTable,
    collection_id: idType(),
    work_id: idType(),
}, (t) => [
    unique().on(t.collection_id, t.work_id),
]);

// 评论表
export const WorkCommentTable = mysqlTable('work_comment', {
    ...baseTable,
    content: varchar({ length: 200 }).notNull(),
    work_id: idType(),
    // 父评论id
    parent_id: idType(),
    // 根评论id
    root_comment_id: idType(),
    user_id: idType(),
});

// 评论点赞表
export const WorkCommentLikeTable = mysqlTable('work_comment_like', {
    ...baseTable,
    comment_id: idType(),
    user_id: idType(),
    work_id: idType(),
}, (t) => [
    unique().on(t.comment_id, t.user_id),
]);
