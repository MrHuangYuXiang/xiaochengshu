import type { FormParser } from "../../lib/framework-ext.js";
import { getCurrent } from "../../lib/local-stroage.js";
import { FileTable } from "../model/db-schema/file.js";
import type { FileTypeEnum } from "../model/enum/file.js";
import { BaseServiceWithoutShare } from "./base.js";
import { v4 as uuidv4 } from "uuid";

export class ShareService extends BaseServiceWithoutShare {
    // 服务写入文件统一调用这个方法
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
}