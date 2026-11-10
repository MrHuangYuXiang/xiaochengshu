import { and, eq, SQL, sql } from "drizzle-orm"
import { getCurrent } from "../../lib/local-stroage.js"
import { db } from "../db.js"
        WorkCollectionTable
import { WorkCommentTable, WorkAttachmentTable, WorkTable, WorkCommentLikeTable, WorkCollectionTable, WorkCollectionRelationTable } from "../model/db-schema/work.js"
import { v4 as uuidv4 } from "uuid";
import { UserTable } from "../model/db-schema/user.js";
import { ServerError } from "../../lib/app-error.js";
import { BaseShareService } from "./base.js";
import { WorkAttachmentTypeEnum, WorkCollectionTypeEnum, WorkPermissionEnum, WorkTypeEnum } from "../model/enum/work.js";
import { FormParser, getFormJsonData } from "../../lib/framework-ext.js"
import { createImageWorkInput } from "../model/dto/work.js"
import type { Request } from "express"
import { FileTypeEnum } from "../model/enum/file.js"

export class WorkShareService extends BaseShareService {
    // 作品模块初始化逻辑
    async init() {
        const current = getCurrent()
        const collections = [
            {
                name: "",
                type : WorkCollectionTypeEnum.LIKE,
                intro: "",
                user_id: current.payload.userId,
            },
            {
                name: "",
                type : WorkCollectionTypeEnum.COLLECT,
                intro: "",
                user_id: current.payload.userId,
            },
        ]

        // 创建默认的作品合集
        await current.tx.insert(WorkCollectionTable).values(collections)
    }

    // 点赞子查询
    getLikeSubQuery() {
        const current = getCurrent()

        return db.
            select({
                workId: WorkCollectionRelationTable.work_id,
                likeCount: sql<number>`COUNT(${WorkCollectionRelationTable.id})`.as("likeCount"),
                isLiked: sql<number>`MAX(CASE WHEN ${WorkCollectionTable.user_id} = ${current.payload.userId} THEN 1 ELSE 0 END)`.as("isLiked"),
            }).
            from(WorkCollectionTable).
            innerJoin(WorkCollectionRelationTable, eq(WorkCollectionTable.id, WorkCollectionRelationTable.collection_id)).
            where(eq(WorkCollectionTable.type, WorkCollectionTypeEnum.LIKE)).
            groupBy(WorkCollectionRelationTable.work_id).
            as("likeSubQuery")
    }

    // 创建评论
    async createWorkComment(
        comment: typeof WorkCommentTable.$inferInsert,
    ) {
        const current = getCurrent()
        const commentId = uuidv4()

        await current.tx.insert(WorkCommentTable).values({
            id: commentId,
            ...comment,
        })

        // 查询刚刚发布的评论
        return await current.tx.
            select({
                user: UserTable,
                comment: WorkCommentTable,
                isLiked: sql<number>`0`,
                likeCount: sql<number>`0`,
                replyCount: sql<number>`0`,
            }).
            from(WorkCommentTable).
            innerJoin(UserTable, eq(WorkCommentTable.user_id, UserTable.id)).
            where(eq(WorkCommentTable.id, commentId))
    }

    // 删除作品 
    // TODO: 通过标志位去软删除提高性能
    async deleteWork(workId: string) {
        const current = getCurrent()

        // 删除相关图片文件
        const images = await current.tx.
            select().
            from(WorkAttachmentTable).
            where(eq(WorkAttachmentTable.work_id, workId))

        for (const image of images) {
            await this.fileStorage.deleteFile(image.path)
        }

        // 删除作品数据
        await current.tx.
            delete(WorkTable).
            where(eq(WorkTable.id, workId))

        // 删除作品图片数据
        await current.tx.
            delete(WorkAttachmentTable).
            where(eq(WorkAttachmentTable.work_id, workId))

        // 删除评论数据
        await current.tx.
            delete(WorkCommentTable).
            where(eq(WorkCommentTable.work_id, workId))

        // 删除评论点赞数据
        await current.tx.
            delete(WorkCommentLikeTable).
            where(eq(WorkCommentLikeTable.work_id, workId))
    }

        // 获取作品
    async getWorks(
        whereCond: SQL | undefined,
        offset: number,
        limit: number,
    ) {
        const current = getCurrent()

        return (await current.tx.
            select().
            from(WorkTable)
            .innerJoin(UserTable, eq(WorkTable.user_id, UserTable.id))
            .innerJoin(WorkAttachmentTable, and(
                eq(WorkTable.id, WorkAttachmentTable.work_id),
                eq(WorkAttachmentTable.type, WorkAttachmentTypeEnum.COVER),
            ))
            .where(whereCond)
            .limit(limit)
            .offset(offset)
        ).map((item) => ({
            user: item.user,
            work: item.work,
            coverImage: item.work_attachment,
        }))
    }

    // 获取指定合集的作品
    async getWorksByCollection(
        whereCond: SQL | undefined,
        offset: number,
        limit: number,
    ) {
        const current = getCurrent()

        return (await current.tx.
            select().
            from(WorkCollectionTable)
            .innerJoin(WorkCollectionRelationTable, eq(WorkCollectionTable.id, WorkCollectionRelationTable.collection_id))
            .innerJoin(WorkTable, and(
                eq(WorkCollectionRelationTable.work_id, WorkTable.id),
                eq(WorkTable.permission, WorkPermissionEnum.PUBLIC),
            ))
            .innerJoin(UserTable, eq(WorkTable.user_id, UserTable.id))
            .innerJoin(WorkAttachmentTable, and(
                eq(WorkTable.id, WorkAttachmentTable.work_id),
                eq(WorkAttachmentTable.type, WorkAttachmentTypeEnum.COVER),
            ))
            .where(whereCond)
            .limit(limit)
            .offset(offset)).map((item) => ({
                user: item.user,
                work: item.work,
                coverImage: item.work_attachment,
            })
        )
    }

    async createWork(
        images: Array<typeof WorkAttachmentTable.$inferInsert>,
        workId: string,
        work: typeof WorkTable.$inferInsert,
        collectionIds: Array<string>,
    ) {
        const current = getCurrent()
    
        // 写入附件信息
        await current.tx.insert(WorkAttachmentTable).values(images)
        
        // 写入作品信息
        await current.tx.insert(WorkTable).values({
            ...work,
            id: workId,
        })
        
        // 写入作品合集关联信息
        if (collectionIds.length > 0) {
            await current.tx.insert(WorkCollectionRelationTable).values(
                collectionIds.map((item) => ({
                    collection_id: item,
                    work_id: workId,
                }))
            )
        }
    }
}