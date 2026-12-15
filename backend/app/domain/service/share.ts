import { eq, inArray } from "drizzle-orm";
import type { FormParser } from "../../lib/framework-ext.js";
import { getCurrent } from "../../lib/local-stroage.js";
import { FileTable } from "../model/db-schema/file.js";
import type { FileTypeEnum } from "../model/enum/file.js";
import { BaseServiceWithoutShare } from "./base.js";
import { v4 as uuidv4 } from "uuid";
import { WorkAttachmentTable, WorkCollectionRelationTable, WorkCommentLikeTable, WorkCommentTable, WorkTable } from "../model/db-schema/work.js";

export class ShareService extends BaseServiceWithoutShare {
    // 写入文件
    // 写入文件统一调用该方法而不是fileStorage,下同
    async writeFileByParser(filePathWithoutExt: string, parser: FormParser, accept: FileTypeEnum[]) {
        const current = getCurrent()
        const fileId = uuidv4()

        // 文件系统写入
        const { filePath, fileType } = await this.fileStorage.writeFileByParser(filePathWithoutExt, parser, accept)
        // 数据库写入
        await current.tx.insert(FileTable).values({
            id: fileId,
            path: filePath,
            type: fileType,
        })

        return {
            fileId: fileId,
        }
    }

    // 删除文件
    async deleteFile(fileIds: string[]) {
        const current = getCurrent()
        await current.tx.delete(FileTable).where(inArray(FileTable.id, fileIds))
        for (const fileId of fileIds) {
            await this.fileStorage.deleteFile(fileId)
        }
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

        // 删除文件
        await this.deleteFile(images.map((item) => item.file_id))

        // 删除附件数据
        await current.tx.
            delete(WorkAttachmentTable).
            where(eq(WorkAttachmentTable.work_id, workId))

        // 删除作品数据
        await current.tx.
            delete(WorkTable).
            where(eq(WorkTable.id, workId))

        // 删除评论数据
        await current.tx.
            delete(WorkCommentTable).
            where(eq(WorkCommentTable.work_id, workId))

        // 删除评论点赞数据
        await current.tx.
            delete(WorkCommentLikeTable).
            where(eq(WorkCommentLikeTable.work_id, workId))

        // 删除该作品相关合集关系
        await current.tx.
            delete(WorkCollectionRelationTable).
            where(eq(WorkCollectionRelationTable.work_id, workId))
    }
    
}