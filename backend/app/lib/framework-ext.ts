import type { Request } from "express"
import { sscanf } from "scanf"
import { AppError } from "./app-error.js"
import fs from "fs"
import { clientEvents } from "../domain/model/dto/event.js"
import { getEnv } from '../helper/env.js';
import z from 'zod/v4';
import { convertFileTypeToExt, FileTypeEnum } from "../domain/model/enum/file.js"

// 路由映射表
export class RouteMap {
    map: Map<string, z.ZodObject | undefined>

    constructor() {
        this.map = new Map();
    }

    add(url: string, schema: z.ZodObject | undefined) {
        if (this.map.has(url)) {
            throw new Error(`接口路径已存在 ${url}`);
        }
        this.map.set(url, schema);
    }

    get(url: string) {
        return this.map.get(url);
    }
}

export const routeMap = new RouteMap();

/////////////////////////////////////////////////////////////////////

/**
 * 字段元数据结构
 */
export class FormHeader {
    // 字段名
    name: string

    // 仅对文件字段有值,当字段为普通字段时以下为空字符串
    filename: string
    fileType: FileTypeEnum
    fileExt: string

    constructor() {
        this.name = ""
        this.filename = ""
        this.fileType = FileTypeEnum.JSON
        this.fileExt = ""
    }
}

/**
 * http form-data请求头解析器
 * 注意: 对于每个字段必须顺序解读!
 */
export class FormParser {
    // 缓冲区(Buffer的单位是1byte = 8bit)
    private buf: Buffer

    // 分隔符字符串
    private boundary: Buffer

    // 结束分隔符字符串
    private endBoundary: Buffer

    // 请求对象
    private req: Request

    // 当前writer实例以及provider函数
    private currentWriter: WritableStreamDefaultWriter<Buffer> | undefined
    private writerProvider: undefined | ((fieldType: FormHeader) => Promise<WritableStreamDefaultWriter<Buffer>>)

    // 当前可接受的文件类型
    private accept: FileTypeEnum[] = []

    // reject和resolve对象
    private currentReject: (err: any) => void
    private currentResolve: (value: any) => void

    // 状态: 0: 读取字段头部信息 1: 读取字段内容
    private status: number

    // 标志位
    private isEnd: boolean
    private isExecuting: boolean

    // 字段头部信息
    private currentFieldHeader: FormHeader

    // 当前字段已读大小
    private currentReadSize: number

    /**
     * 构造函数
     * @param req express请求对象
     */
    constructor(req: Request) {
        this.buf = Buffer.from("")
        this.req = req
        this.currentWriter = undefined
        this.writerProvider = undefined

        const contentType = req.get("Content-Type")
        if (!contentType) {
            throw new Error("未设置请求头Content-Type")
        }
        const boundaryString = sscanf(contentType, "multipart/form-data; boundary=%s")
        this.boundary = Buffer.from("--" + boundaryString)
        this.endBoundary = Buffer.from("--" + boundaryString + "--")

        this.req.pause()
        this.req.on("data", async (chunk: Buffer) => {
            await this.parse(chunk)
        })
        this.currentReject = (err: Error) => { }
        this.currentResolve = (value: any) => { }
        this.status = 0
        this.isEnd = false
        this.isExecuting = false
        this.accept = [FileTypeEnum.JSON]
        this.currentFieldHeader = new FormHeader()
        this.currentReadSize = 0
    }

    // 获取文件类型
    private getFileType(contentType: string) {
        switch (contentType) {
            case "image/jpeg":
            case "image/jpg":
                return FileTypeEnum.JPG
            case "image/png":
                return FileTypeEnum.PNG
            case "video/mp4":
                return FileTypeEnum.MP4
            default:
                throw new AppError(`非法的文件类型: ${contentType}`)
        }
    }

    // 文件大小校验
    private checkFileSize(size: number) {
        this.currentReadSize += size
        const mb = this.currentReadSize / 1024 / 1024
        switch (this.currentFieldHeader.fileType) {
            case FileTypeEnum.JSON:
                const maxJsonFileSize = Number(getEnv("MAX_JSON_FILE_SIZE"))
                if (mb > maxJsonFileSize) {
                    throw new AppError(`json文件大小不能超过 ${maxJsonFileSize} mb`)
                }
                break
            case FileTypeEnum.JPG:
            case FileTypeEnum.PNG:
                const maxImageFileSize = Number(getEnv("MAX_IMAGE_FILE_SIZE"))
                if (mb > maxImageFileSize) {
                    throw new AppError(`图片文件大小不能超过 ${maxImageFileSize} mb`)
                }
                break
            case FileTypeEnum.MP4:
                const maxVideoFileSize = Number(getEnv("MAX_VIDEO_FILE_SIZE"))
                if (mb > maxVideoFileSize) {
                    throw new AppError(`视频文件大小不能超过 ${maxVideoFileSize} mb`)
                }
                break
            default:
                throw new AppError(`未知的文件类型: ${this.currentFieldHeader.fileExt}`)
        }
    }

    /**
     * @param provider: 写入流对象提供者回调,在解析字段元数据时调用获取Writer实例
     */
    exec(
        provider: (fieldType: FormHeader) => Promise<WritableStreamDefaultWriter<Buffer>>,
        accept: FileTypeEnum[],
    ) {
        return new Promise(async (resolve, reject) => {
            if (this.isEnd) {
                reject(new Error("表单已解析结束"))
                return
            }
            if (this.isExecuting) {
                reject(new Error("正在解析中"))
                return
            }

            this.status = 0
            this.writerProvider = provider
            this.accept = accept
            this.currentResolve = resolve
            this.currentReject = reject
            this.isExecuting = true
            this.currentFieldHeader = new FormHeader()
            this.currentReadSize = 0

            // 传入空Buffer,先解析缓冲区中剩余碎片,被动触发resume
            this.parse(Buffer.from(""))
        })
    }

    /**
     * 解析主逻辑
     */
    private async parse(chunk: Buffer) {
        try {
            // 由于writer需要异步写入,必须在解析开始时暂停流防止
            // writer乱序写入
            this.req.pause()
            let buffer = Buffer.concat([this.buf, chunk])

            while (true) {
                // 解析字段头部信息
                if (this.status === 0) {
                    const endIndex = buffer.indexOf(Buffer.from("\r\n\r\n"))

                    // 当前chunk不包含"\r\n\r\n",缓存当前buffer并恢复请求流
                    if (endIndex === -1) {
                        this.buf = Buffer.from(buffer)
                        this.req.resume()
                        break
                    }

                    const header = buffer.subarray(0, endIndex)
                    const headerLines = header.toString().split("\r\n")
                    const ContentDispositionLines = headerLines[1]!.split(";")!
                    if (ContentDispositionLines[1]) {
                        this.currentFieldHeader.name = sscanf(ContentDispositionLines[1], " name=\"%s\"")
                    }
                    if (ContentDispositionLines[2]) {
                        this.currentFieldHeader.filename = sscanf(ContentDispositionLines[2], " filename=\"%s\"")
                    }
                    if (headerLines[2]) {
                        this.currentFieldHeader.fileType = this.getFileType(sscanf(headerLines[2], "Content-Type: %s"))
                    } else {
                        this.currentFieldHeader.fileType = FileTypeEnum.JSON
                    }
                    this.currentFieldHeader.fileExt = convertFileTypeToExt(this.currentFieldHeader.fileType)
                    
                    // 验证文件类型是否合法
                    if (!this.accept.includes(this.currentFieldHeader.fileType)) {
                        throw new AppError(`不支持的文件类型: ${this.currentFieldHeader.fileExt}`)
                    }

                    // 执行provider回调,获取当前writer实例
                    if (!this.writerProvider) throw new AppError(`未定义writerProvider`)
                    this.currentWriter = await this.writerProvider(this.currentFieldHeader)
                    buffer = buffer.subarray(endIndex + 4)
                    this.status = 1
                }

                // 解析字段内容
                else if (this.status === 1) {
                    const boundaryIndex = buffer.indexOf(this.boundary)
                    const endBoundaryIndex = buffer.indexOf(this.endBoundary)
                    let content: Buffer = Buffer.from("")

                    // 文件大小校验
                    this.checkFileSize(boundaryIndex === -1 ? buffer.length : boundaryIndex)

                    // 解析字段内容
                    if (boundaryIndex !== -1) {

                        // 解析到表单体结束边界
                        if (boundaryIndex === endBoundaryIndex) {
                            this.isEnd = true
                        }

                        // 写入内容并关闭当前writer
                        content = buffer.subarray(0, boundaryIndex)
                        await this.currentWriter?.write(content)
                        // 缓存剩余内容并resolve
                        this.buf = buffer.subarray(boundaryIndex, buffer.length)
                        this.isExecuting = false
                        this.currentResolve(null)
                    } else {
                        // 同上
                        await this.currentWriter?.write(buffer)
                        this.buf = Buffer.from("")

                        // 恢复请求流
                        this.req.resume()
                    }

                    break
                }

                // 未知状态
                else {
                    throw new Error("表单解析错误: 未知状态")
                }
            }
        } catch (error: unknown) {
            this.req.pause()
            this.currentReject(error)
        }
    }

    // 解析json字段
    async execByJson<T extends z.ZodObject>(schema: T) {
        const stream = new MemoryWritableStream<T>(schema)
        const writer = stream.getWriter()

        try {
            await this.exec(async (fieldHeader: FormHeader) => {
                return writer
            }, [FileTypeEnum.JSON])
            return stream.parse()
        } catch (error) {
            await writer.close()
            throw error
        }
    }
}

// 内存WritableStream实现
class MemoryWritableStream<T extends z.ZodObject> extends WritableStream {
    protected buffer: Buffer
    private schema: T

    constructor(schema: T) {
        super({
            write: (chunk) => {
                this.buffer = Buffer.concat([this.buffer, chunk])
            }
        })
        this.schema = schema
        this.buffer = Buffer.from("")
    }

    parse(): z.infer<T> {
        return this.schema.parse(JSON.parse(this.buffer.toString()))
    }
}

//////////////////////////////////////////////////////////////////////////////

/** openapi文档生成类 */
class DocGen {
    private doc: {
        openapi: string
        info: {
            title: string
            description: string
            version: string
        }
        paths: any
        components: {
            schemas: any
        }
    }

    private currentPath: string

    constructor() {
        this.doc = {
            openapi: "3.0.0",
            info: {
                title: "小橙书",
                description: "小橙书官方openapi文档",
                version: "1.0.0",
            },
            paths: {},
            components: {
                schemas: {},
            },
        }
        this.currentPath = ""
    }

    // 创建openapi对象
    private createOpenApiObject(key: string, begin: any, obj: any) {
        let current = begin //  标记当前位置
        this.createOpenApiObjectMain(key, obj, current)
    }

    // 创建openapi对象主逻辑
    private createOpenApiObjectMain(key: string, obj: any, current: any): {
        optional: boolean,
        nullable: boolean,
    } {
        // 获取zod原始类型
        const { obj: originObj, optional, nullable } = this.getOriginalType(obj)

        // 对象类型处理逻辑
        if (originObj instanceof z.ZodObject) {
            current[key] = {
                type: "object",
                required: [],
                properties: {},
            }
            for (const propKey in originObj.shape) {
                const { optional: sonOptional, nullable: sonNullable } = this.createOpenApiObjectMain(propKey, originObj.shape[propKey], current[key].properties)
                // 设置对象的required属性
                if (!sonOptional) {
                    current[key].required.push(propKey)
                }
            }
        } else if (originObj instanceof z.ZodArray) {
            current[key] = {
                type: "array",
            }
            // 对于Array类型需要通过unwrap拿到内部类型
            this.createOpenApiObjectMain("items", originObj.unwrap(), current[key])
        } else if (originObj instanceof z.ZodString || originObj instanceof z.ZodDate) {
            current[key] = {
                type: "string",
            }
        } else if (originObj instanceof z.ZodNumber) {
            current[key] = {
                type: "number",
            }
        } else if (originObj instanceof z.ZodBoolean) {
            current[key] = {
                type: "boolean",
            }
        } else {
            throw new Error(`未知类型: ${typeof originObj} url路径: ${this.currentPath}`)
        }
        // 设置对象的nullable属性
        current[key].nullable = nullable
        return { optional, nullable }
    }

    /** 
     * 获取schema原始类型
     * isRequired 是否必填项
     */
    private getOriginalType(obj: any, optional: boolean = false, nullable: boolean = false): {
        obj: any,
        optional: boolean,
        nullable: boolean,
    } {
        if (obj instanceof z.ZodPipe) {
            return this.getOriginalType(obj.in)
        } else if (
            obj instanceof z.ZodDefault
        ) {
            return this.getOriginalType(obj.unwrap())
        } else if (obj instanceof z.ZodNullable) {
            return this.getOriginalType(obj.unwrap(), false, true)
        } else if (obj instanceof z.ZodOptional) {
            return this.getOriginalType(obj.unwrap(), true)
        } else {
            return { obj, optional: optional, nullable: nullable }
        }
    }

    registerPath(path: string, inputSchema: z.ZodObject | undefined, outputSchema: z.ZodObject | undefined) {
        this.currentPath = path

        // FIX: 重复路径的不同方法时防止覆盖
        this.doc.paths[path] ||= {}
        this.doc.paths[path]["post"] = {
            parameters: [],
            responses: {
                "200": {
                    description: "响应模型",
                    content: {
                        "application/json": {}
                    },
                },
            },
        }

        // 设置请求体
        if (inputSchema) {
            this.doc.paths[path]["post"].requestBody = {
                description: "请求体参数",
                required: true,
                content: {
                    "application/json": {
                    },
                },
            }
            const begin = this.doc.paths[path]["post"].requestBody.content["application/json"]
            if (inputSchema) { this.createOpenApiObject("schema", begin, inputSchema) }
            else { this.createOpenApiObject("schema", begin, z.object({})) }
        }

        // 设置响应体
        const begin = this.doc.paths[path]["post"].responses["200"].content["application/json"]
        if (outputSchema) {
            this.createOpenApiObject("schema", begin, outputSchema)
        }
        else {
            this.createOpenApiObject("schema", begin, z.object({}))
        }
    }

    // 导出openapi文档字符串
    exportDoc() {
        console.log("生成openapi文档中...")
        for (const item of clientEvents) {
            const begin = this.doc.components.schemas
            this.createOpenApiObject(item.meta()!.openapiName as string, begin, item)
        }

        fs.writeFileSync("/opt/xiaochengshu/openapi.json", JSON.stringify(this.doc, null, 2))
        console.log("openapi文档生成完毕!")
    }
}

export const doc = new DocGen()