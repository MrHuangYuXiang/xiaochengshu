import { db } from "../db.js";
import { BaseService } from "./base.js";
import { getCurrent } from "../../lib/local-stroage.js";
import { FollowTable, UserTable } from "../model/db-schema/user.js";
import { WorkTable, WorkCommentTable, WorkCommentLikeTable, WorkAttachmentTable, WorkCollectionTable, WorkCollectionRelationTable } from "../model/db-schema/work.js";
import { and, eq, getTableColumns, count, inArray, not, sql, desc, like, asc } from "drizzle-orm";
import type { Request, Response } from "express";
import {
  getWorkDetailInput,
  getWorkDetailOutput,
  createWorkCommentOutput,
  getWorkCommentsInput,
  getWorkCommentsOutput,
  likeWorkInput,
  collectWorkInput,
  likeWorkCommentInput,
  createWorkCommentInput,
  deleteWorkInput,
  shareWorkInput,
  replyWorkCommentInput,
  replyWorkCommentOutput,
  getPublicWorksInput,
  getPublicWorksOutput,
  createVideoWorkInput,
  getPrivateWorksInput,
  getPrivateWorksOutput,
  getLikeWorksInput,
  getLikeWorksOutput,
  getCollecteWorksOutput,
  getCollecteWorksInput,
  getWorksByCollectionInput,
  getWorksByCollectionOutput,
  getRecommendWorksInput,
  getRecommendWorksOutput,
  createWorkCollectionInput,
  getUserWorkCollectionsInput,
  getUserWorkCollectionsOutput,
  createImageWorkInput,
  addWorkToCollectionInput,
  getWorkAttachmentsInput,
  getWorkAttachmentsOutput,
} from "../model/dto/work.js";
import { v4 as uuidv4 } from "uuid";
import { handleRawSqlRes } from "../../helper/sql.js";
import { FormParser } from "../../lib/framework-ext.js";
import { AppError, ServerError, throwServerBusy } from "../../lib/app-error.js";
import { WorkAttachmentTypeEnum, WorkCollectionTypeEnum, WorkPermissionEnum, WorkTypeEnum } from "../model/enum/work.js";
import { FileTypeEnum } from "../model/enum/file.js";
import { getTableConfig } from "drizzle-orm/mysql-core";
import { ClientChatMessageTypeEnum } from "../model/enum/chat.js";
import { getPage, getRequestBody } from "../model/dto/share.js";
import { FileTable } from "../model/db-schema/file.js";

export class WorkService extends BaseService {
  /** 获取作品详情 */
  async getWorkDetail(req: Request, res: Response) {
    const current = getCurrent()
    const body = getRequestBody<typeof getWorkDetailInput>(res)

    const workId = body.workId
    const followRelationSubQuery = this.userShareService.getFollowRelationSubQuery()

    // 点赞聚合数据子查询
    const likeSubQuery = this.workShareService.getLikeSubQuery()

    // 收藏聚合数据子查询
    const collectSubQuery = db
      .select({
        collectWorkId: WorkCollectionRelationTable.work_id,
        collectCount: sql<number>`COUNT(${WorkCollectionRelationTable.id})`.as("collectCount"),
        isCollected: sql<number>`MAX(CASE WHEN ${WorkCollectionTable.user_id} = ${current.payload.userId} THEN 1 ELSE 0 END)`.as("isCollected"),
      })
      .from(WorkCollectionTable)
      .innerJoin(
        WorkCollectionRelationTable,
        eq(WorkCollectionTable.id, WorkCollectionRelationTable.collection_id)
      )
      .where(eq(WorkCollectionTable.type, WorkCollectionTypeEnum.COLLECT))
      .groupBy(WorkCollectionRelationTable.work_id)
      .as("collectSubQuery");

    // 附件聚合数据子查询
    const attachmentSubQuery = db
      .select({
        workId: WorkAttachmentTable.work_id,
        attachmentCount: sql<number>`COUNT(${WorkAttachmentTable.id})`.as("attachmentCount"),
      })
      .from(WorkAttachmentTable)
      .groupBy(WorkAttachmentTable.work_id)
      .as("attachmentSubQuery");

    const work = await db.select({
      user: followRelationSubQuery.user,
      work: {
        ...getTableColumns(WorkTable),
      },
      likeCount: sql<number>`CASE WHEN likeSubQuery.likeCount IS NULL THEN 0 ELSE likeSubQuery.likeCount END`,
      isLiked: sql<number>`CASE WHEN likeSubQuery.isLiked IS NULL THEN 0 ELSE likeSubQuery.isLiked END`,
      collectCount: sql<number>`CASE WHEN collectSubQuery.collectCount IS NULL THEN 0 ELSE collectSubQuery.collectCount END`,
      isCollected: sql<number>`CASE WHEN collectSubQuery.isCollected IS NULL THEN 0 ELSE collectSubQuery.isCollected END`,
      attachmentCount: sql<number>`CASE WHEN attachmentSubQuery.attachmentCount IS NULL THEN 0 ELSE attachmentSubQuery.attachmentCount END`,
    }).
      from(WorkTable).
      where(eq(WorkTable.id, workId)).
      leftJoin(followRelationSubQuery, eq(WorkTable.user_id, followRelationSubQuery.user.id)).
      leftJoin(likeSubQuery, eq(WorkTable.id, likeSubQuery.workId)).
      leftJoin(collectSubQuery, eq(WorkTable.id, collectSubQuery.collectWorkId)).
      leftJoin(attachmentSubQuery, eq(WorkTable.id, attachmentSubQuery.workId))

    res.json(getWorkDetailOutput.parse({
      work: work[0],
    }))
  }

  // 获取作品附件
  async getWorkAttachments(req: Request, res: Response) {
    const current = getCurrent()
    const body = getRequestBody<typeof getWorkAttachmentsInput>(res)
    const { offset, limit } = getPage(body)

    const attachments = await current.tx.
      select({
        attachment: WorkAttachmentTable,
        file: FileTable,
      }).
      from(WorkAttachmentTable).
      leftJoin(FileTable, eq(WorkAttachmentTable.file_id, FileTable.id)).
      where(eq(WorkAttachmentTable.work_id, body.workId)).
      offset(offset).
      limit(limit)

    res.json(getWorkAttachmentsOutput.parse({
      attachments: attachments,
    }))
  }



  /**
   * 获取用户公开作品
   */
  async getPublicWorks(req: Request, res: Response) {
    const current = getCurrent()
    const body = getRequestBody<typeof getPublicWorksInput>(res)
    const { offset, limit } = getPage(body)

    const works = await this.workShareService.getWorks(
      and(
        eq(WorkTable.permission, WorkPermissionEnum.PUBLIC),
        eq(WorkTable.user_id, current.payload.userId),
      ),
      offset,
      limit,
    )

    res.json(getPublicWorksOutput.parse({
      works: works,
    }))
  }

  /** 获取用户私密作品 */
  async getPrivateWorks(req: Request, res: Response) {
    const current = getCurrent()
    const body = getRequestBody<typeof getPrivateWorksInput>(res)
    const { offset, limit } = getPage(body)

    const works = await this.workShareService.getWorks(
      and(
        eq(WorkTable.permission, WorkPermissionEnum.PRIVATE),
        eq(WorkTable.user_id, current.payload.userId),
      ),
      offset,
      limit,
    )

    res.json(getPrivateWorksOutput.parse({
      works: works,
    }))
  }

  /** 获取用户点赞作品 */
  async getLikeWorks(req: Request, res: Response) {
    const current = getCurrent()
    const body = getRequestBody<typeof getLikeWorksInput>(res)
    const { offset, limit } = getPage(body)

    const works = await this.workShareService.getWorksByCollection(
      and(
        eq(WorkCollectionTable.type, WorkCollectionTypeEnum.LIKE),
        eq(WorkCollectionTable.user_id, current.payload.userId),
      ),
      offset,
      limit,
    )

    res.json(getLikeWorksOutput.parse({
      works: works,
    }))
  }

  /** 获取用户收藏作品 */
  async getCollecteWorks(req: Request, res: Response) {
    const current = getCurrent()
    const body = getRequestBody<typeof getCollecteWorksInput>(res)
    const { offset, limit } = getPage(body)

    const works = await this.workShareService.getWorksByCollection(
      and(
        eq(WorkCollectionTable.type, WorkCollectionTypeEnum.COLLECT),
        eq(WorkCollectionTable.user_id, current.payload.userId),
      ),
      offset,
      limit,
    )

    res.json(getCollecteWorksOutput.parse({
      works: works,
    }))
  }

  /** 获取指定合集作品 */
  async getWorksByCollection(req: Request, res: Response) {
    const body = getRequestBody<typeof getWorksByCollectionInput>(res)
    const { offset, limit } = getPage(body)

    const works = await this.workShareService.getWorksByCollection(
      and(
        eq(WorkCollectionTable.type, WorkCollectionTypeEnum.CUSTOM),
        eq(WorkCollectionTable.id, body.collectionId),
      ),
      offset,
      limit,
    )

    res.json(getWorksByCollectionOutput.parse({
      works: works,
    }))
  }

  /** TODO: 获取推荐作品,未实现推荐系统,当前仅为普通查询 */
  async getRecommendWorks(req: Request, res: Response) {
    const current = getCurrent()
    const body = getRequestBody<typeof getRecommendWorksInput>(res)
    const { offset, limit } = getPage(body)

    const works = await this.workShareService.getWorks(
      and(
        eq(WorkTable.permission, WorkPermissionEnum.PUBLIC),
      ),
      offset,
      limit,
    )

    res.json(getRecommendWorksOutput.parse({
      works: works,
    }))
  }

  // 创建视频作品
  async createVideoWork(req: Request, res: Response) {
    const current = getCurrent()
    const formParser = new FormParser(req)
    const workId = uuidv4()
    const images: Array<typeof WorkAttachmentTable.$inferInsert> = []

    // 解析json数据
    const jsonData = await formParser.execByJson(createVideoWorkInput)
    for (let i = 0; i < 2; i++) {
      const imageId = uuidv4()
      let workType: WorkAttachmentTypeEnum
      
      const { fileId } = await this.shareService.writeFileByParser(
        `/work-attachments/${imageId}`,
        formParser,
        [FileTypeEnum.MP4]
      )

      // 判断附件类型,第一个附件为封面图片
      if (i === 0) {
        workType = WorkAttachmentTypeEnum.COVER
      } else {
        workType = WorkAttachmentTypeEnum.NORMAL
      }

      images.push({
        id: imageId,
        work_id: workId,
        file_id: fileId,
        type: workType,
      })
    }

    await this.workShareService.createWork(
      images,
      workId,
      {
        id: workId,
        user_id: current.payload.userId,
        title: jsonData.title,
        content: jsonData.content,
        type: WorkTypeEnum.VIDEO,
        permission: jsonData.permission,
      },
      jsonData.collectionIds,
    )
  }

  // 创建图片作品
  async createImageWork(req: Request, res: Response) {
    const current = getCurrent()
    const formParser = new FormParser(req)
    const workId = uuidv4()
    const images: Array<typeof WorkAttachmentTable.$inferInsert> = []

    // 解析json数据
    const jsonData = await formParser.execByJson(createImageWorkInput)
    for (let i = 0; i < jsonData.attachmentCount; i++) {
      const imageId = uuidv4()
      let workType: WorkAttachmentTypeEnum
      
      const { fileId } = await this.shareService.writeFileByParser(
        `/work-attachments/${imageId}`,
        formParser,
        [FileTypeEnum.JPG, FileTypeEnum.PNG]
      )

      // 判断附件类型,第一个附件为封面图片
      if (i === 0) {
        workType = WorkAttachmentTypeEnum.COVER
      } else {
        workType = WorkAttachmentTypeEnum.NORMAL
      }

      images.push({
        id: imageId,
        work_id: workId,
        file_id: fileId,
        type: workType,
      })
    }

    await this.workShareService.createWork(
      images,
      workId,
      {
        id: workId,
        user_id: current.payload.userId,
        title: jsonData.title,
        content: jsonData.content,
        type: WorkTypeEnum.IMAGE,
        permission: jsonData.permission,
      },
      jsonData.collectionIds,
    )
  }

  /** 删除作品(级联删除相关资源) */
  async deleteWork(req: Request, res: Response) {
    const body = getRequestBody<typeof deleteWorkInput>(res)
    await this.shareService.deleteWork(body.workId)
  }

  // 点赞作品
  async likeWork(req: Request, res: Response) {
    const body = getRequestBody<typeof likeWorkInput>(res)
    const current = getCurrent()
    
    // 查询当前用户的点赞合集
    const collection = await current.tx
        .select()
        .from(WorkCollectionTable)
        .where(and(
          eq(WorkCollectionTable.type, WorkCollectionTypeEnum.LIKE),
          eq(WorkCollectionTable.user_id, current.payload.userId),
        ))
    if (!collection[0]) {
      throw ServerError()
    }

    // 点赞作品
    if (body.isLike) {
      await current.tx.insert(WorkCollectionRelationTable).values({
        collection_id: collection[0].id,
        work_id: body.workId,
      })
    
      // 发送互动消息
      await this.chatShareService.sendInteractionMessage(body, ClientChatMessageTypeEnum.WORK_LIKE_NOTICE)
    }

    // 取消点赞作品
    else {
      await current.tx.delete(WorkCollectionRelationTable).where(and(
        eq(WorkCollectionRelationTable.work_id, body.workId),
        eq(WorkCollectionRelationTable.collection_id, collection[0].id),
      ))
    }
  }

  // 收藏作品
  async collectWork(req: Request, res: Response) {
    const body = getRequestBody<typeof collectWorkInput>(res)
    const current = getCurrent()

    const collection = await current.tx
        .select()
        .from(WorkCollectionTable)
        .where(and(
          eq(WorkCollectionTable.type, WorkCollectionTypeEnum.COLLECT),
          eq(WorkCollectionTable.user_id, current.payload.userId),
        ))
    if (!collection[0]) {
      throw ServerError()
    }
    // 收藏作品
    if (body.isCollect) {
      await current.tx.insert(WorkCollectionRelationTable).values({
        collection_id: collection[0].id,
        work_id: body.workId,
      })

      // 发送互动消息
      await this.chatShareService.sendInteractionMessage(body, ClientChatMessageTypeEnum.WORK_COLLECT_NOTICE)
    } else {
      await current.tx.delete(WorkCollectionRelationTable).where(and(
        eq(WorkCollectionRelationTable.work_id, body.workId),
        eq(WorkCollectionRelationTable.collection_id, collection[0].id),
      ))
    }
  }

  // 分享作品
  async shareWork(req: Request, res: Response) {
    const body = getRequestBody<typeof shareWorkInput>(res)
    const current = getCurrent()

    // 向目标会话发送分享消息
    await this.chatShareService.sendChatMessage({
      session_id: body.sessionId,
      user_id: current.payload.userId,
      type: ClientChatMessageTypeEnum.WORK_SHARE,
      content: "",
      payload: "",
    }, {
      [ClientChatMessageTypeEnum.WORK_SHARE]: {
        work_id: body.workId,
        work_title: body.workTitle,
        work_cover_image_path: body.workCoverImagePath,
        work_user_id: body.workUserId,
        work_user_name: body.workUserName,
        work_user_avatar_path: body.workUserAvatarPath,
      }
    })

    // 向作品作者发送互动消息
    await this.chatShareService.sendInteractionMessage(
      body,
      ClientChatMessageTypeEnum.WORK_FORWARD_NOTICE,
    )
  }

  /** 创建作品合集 */
  async createWorkCollection(req: Request, res: Response) {
    const current = getCurrent()
    const formParser = new FormParser(req)
    const collectionId = uuidv4()

    // 解析json数据
    const jsonData = await formParser.execByJson(createWorkCollectionInput)
    // 解析封面文件
    const { fileId } = await this.shareService.writeFileByParser(
      `/work-collection-image/${collectionId}`, 
      formParser, 
      [FileTypeEnum.JPG, FileTypeEnum.PNG],
    )

    await current.tx.insert(WorkCollectionTable).values({
      id: collectionId,
      type: WorkCollectionTypeEnum.CUSTOM,
      name: jsonData.name,
      user_id: current.payload.userId,
      image_id: fileId,
    })
  }

  // 添加作品到合集
  async addWorkToCollection(req: Request, res: Response) {
    const current = getCurrent()
    const body = getRequestBody<typeof addWorkToCollectionInput>(res)
    const relations: typeof WorkCollectionRelationTable.$inferInsert[] = []

    for (const workId of body.workIds) {
      relations.push({
        collection_id: body.collectionId,
        work_id: workId,
      })
    }
    await current.tx.insert(WorkCollectionRelationTable).values(relations)
  }

  /** 获取用户的作品合集 */
  async getUserWorkCollections(req: Request, res: Response) {
    const current = getCurrent()
    const body = getRequestBody<typeof getUserWorkCollectionsInput>(res)
    const { offset, limit } = getPage(body)

    // TODO: 当前合集id不是按时间自增排序
    const relatedWorkIds = await current.tx.
      select({
        workId: sql<string>`MIN(${WorkCollectionRelationTable.work_id})`.as("workId"),
        collectionId: WorkCollectionRelationTable.collection_id,
        workCount: sql<number>`COUNT(${WorkCollectionRelationTable.work_id})`.as("workCount"),
      }).
      from(WorkCollectionRelationTable).
      groupBy(WorkCollectionRelationTable.collection_id).
      as("relatedWorkIds")

    // 查询用户的作品合集
    const collections = await current.tx.
      select({
        collection: WorkCollectionTable,
        work: WorkTable,
        workCount: sql<number>`COALESCE(${relatedWorkIds.workCount}, 0)`,
        imageFile: FileTable,
      }).
      from(WorkCollectionTable).
      leftJoin(relatedWorkIds, eq(WorkCollectionTable.id, relatedWorkIds.collectionId)).
      leftJoin(WorkTable, eq(relatedWorkIds.workId, WorkTable.id)).
      leftJoin(FileTable, eq(WorkCollectionTable.image_id, FileTable.id)).
      where(eq(WorkCollectionTable.user_id, body.userId)).
      offset(offset).
      limit(limit)

    res.json(getUserWorkCollectionsOutput.parse({
      collections: collections,
    }))
  }

  /**
   * 获取作品评论
   * 该接口将查询评论和回复合并为一个接口,通过type参数区分查询类型
   */
  async getWorkComments(req: Request, res: Response) {
    const body = getRequestBody<typeof getWorkCommentsInput>(res)
    const { offset, limit } = getPage(body)
    let result: any

    switch (body.type) {
      case "top":
        result = await this.queryWorkComments(body.workId, { offset, limit })
        break
      case "reply":
        result = await this.queryWorkCommentReplies(body.rootCommentId, { offset, limit })
        break
      default:
        throw new Error("type参数非法")
    }

    res.json(getWorkCommentsOutput.parse({
      comments: result,
    }))
  }

  /**
   * 查询作品评论子逻辑
   */
  async queryWorkComments(workId: string, page: { limit: number, offset: number }) {
    const current = getCurrent()

    // 点赞子查询
    const likeSubQuery = current.tx.
      select({
        commentId: WorkCommentLikeTable.comment_id,
        likeCount: sql<number>`COUNT(${WorkCommentLikeTable.id})`.as("likeCount"),
        isLiked: sql<number>`MAX(CASE WHEN ${WorkCommentLikeTable.user_id} = ${current.payload.userId} THEN 1 ELSE 0 END)`.as("isLiked"),
      }).
      from(WorkCommentLikeTable).
      groupBy(WorkCommentLikeTable.comment_id).
      as("likeSubQuery")

    // 回复数子查询
    const replySubQuery = current.tx.
      select({
        rootCommentId: WorkCommentTable.root_comment_id,
        replyCount: sql<number>`COUNT(${WorkCommentTable.id})`.as("replyCount"),
      }).
      from(WorkCommentTable).
      groupBy(WorkCommentTable.root_comment_id).
      as("replySubQuery")

    // 查询主逻辑
    const comments = await current.tx.
      select({
        user: {
          ...getTableColumns(UserTable),
        },
        comment: {
          ...getTableColumns(WorkCommentTable),
        },
        likeCount: likeSubQuery.likeCount,
        isLiked: likeSubQuery.isLiked,
        replyCount: replySubQuery.replyCount,
      }).
      from(WorkCommentTable).
      innerJoin(UserTable, eq(WorkCommentTable.user_id, UserTable.id)).
      leftJoin(likeSubQuery, eq(WorkCommentTable.id, likeSubQuery.commentId)).
      leftJoin(replySubQuery, eq(WorkCommentTable.id, replySubQuery.rootCommentId)).
      where(and(
        eq(WorkCommentTable.work_id, workId),
        eq(WorkCommentTable.parent_id, ""),
      )).
      orderBy(desc(WorkCommentTable.created_at)).
      limit(page.limit).
      offset(page.offset)

    return comments.map((item) => ({
      ...item,
      likeCount: item.likeCount || 0,
      isLiked: item.isLiked || 0,
      replyCount: item.replyCount || 0,
    }))
  }

  /* 
   * 查询作品评论回复子逻辑
   * 通过mysql CTE递归查询评论树,避免在应用层递归查询
   */
  async queryWorkCommentReplies(rootCommentId: string, page: { limit: number, offset: number }) {
    const current = getCurrent()

    // 注意不同表的字段,需要用comment_和user_前缀区分
    const commentTreeCol = Object.
      keys(getTableColumns(WorkCommentTable)).
      map((key) => `ct.${key} AS comment$${key}`).
      join(', ')

    const userCol = Object.
      keys(getTableColumns(UserTable)).
      map((key) => `${getTableConfig(UserTable).name}.${key} AS user$${key}`).
      join(', ')

    // 用户是否点赞评论子查询
    const isLikedSubQuery = sql`
      (SELECT COUNT(*)
      FROM ${WorkCommentLikeTable}
      WHERE ${WorkCommentLikeTable.comment_id} = ct.id
      AND ${WorkCommentLikeTable.user_id} = ${current.payload.userId})
    `

    // 评论点赞数子查询
    const likeCountSubQuery = sql`
      (SELECT COUNT(*)
      FROM ${WorkCommentLikeTable}
      WHERE ${WorkCommentLikeTable.comment_id} = ct.id)
    `

    /* CTE默认广度遍历, 需要用path字段模拟深度遍历结果
     * sql.raw防止框架转义
    */
    const execRes = await current.tx.execute(sql
      `
        WITH RECURSIVE comment_tree AS (
          SELECT *, 1 AS level, ${WorkCommentTable.id} AS path
          FROM ${WorkCommentTable}
          WHERE ${WorkCommentTable.id} = ${rootCommentId}
          UNION ALL

          SELECT wc.*, comment_tree.level + 1 AS level, CONCAT(comment_tree.path, '.', wc.id) AS path
          FROM ${WorkCommentTable} AS wc
          INNER JOIN comment_tree
          ON wc.parent_id = comment_tree.id
        )

        SELECT ${sql.raw(commentTreeCol)}, ${sql.raw(userCol)}, ${isLikedSubQuery} AS isLiked, ${likeCountSubQuery} AS likeCount, 0 AS replyCount
        FROM comment_tree AS ct
        INNER JOIN ${UserTable}
        ON ct.user_id = ${UserTable.id}
        WHERE ct.parent_id != ''
        ORDER BY ct.path
        LIMIT ${page.limit}
        OFFSET ${page.offset}
      `
    )

    return handleRawSqlRes(execRes[0] as unknown as Record<string, any>[])
  }

  // 创建作品顶层评论
  async createWorkComment(req: Request, res: Response) {
    const body = getRequestBody<typeof createWorkCommentInput>(res)
    const current = getCurrent()

    const comment = await this.workShareService.createWorkComment({
      work_id: body.workId,
      root_comment_id: "",
      parent_id: "",
      content: body.content,
      user_id: current.payload.userId,
    })

    res.json(createWorkCommentOutput.parse({
      comment: comment[0],
    }))
  }

  // 回复评论
  async replyWorkComment(req: Request, res: Response) {
    const body = getRequestBody<typeof replyWorkCommentInput>(res)
    const current = getCurrent()

    const comment = await this.workShareService.createWorkComment({
      work_id: body.workId,
      root_comment_id: body.rootCommentId,
      parent_id: body.parentId,
      content: body.content,
      user_id: current.payload.userId,
    })

    res.json(replyWorkCommentOutput.parse({
      comment: comment[0],
    }))
  }

  // 点赞评论
  async likeWorkComment(req: Request, res: Response) {
    const body = getRequestBody<typeof likeWorkCommentInput>(res)
    const current = getCurrent()
    if (body.isLike) {
      await current.tx.insert(WorkCommentLikeTable).values({
        comment_id: body.commentId,
        user_id: current.payload.userId,
        work_id: body.workId,
      })
    } else {
      await current.tx.delete(WorkCommentLikeTable).where(and(
        eq(WorkCommentLikeTable.comment_id, body.commentId),
        eq(WorkCommentLikeTable.user_id, current.payload.userId),
      ))
    }
  }
}