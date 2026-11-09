import type { FileTypeEnum } from "../domain/model/enum/file.js"
import type { FormParser } from "../lib/framework-ext.js"

export interface FileStoragePort {
    // 通过表单解析器写入,并返回文件路径
    writeFileByParser: (fileNameWithoutExt: string, parser: FormParser, accept: FileTypeEnum[]) => Promise<{
        filePath: string,
        fileType: FileTypeEnum,
    }>
    // 删除
    deleteFile: (fileName: string) => Promise<void>
    // 回滚
    rollback: () => Promise<void>
    // 提交
    commit: () => Promise<void>
}