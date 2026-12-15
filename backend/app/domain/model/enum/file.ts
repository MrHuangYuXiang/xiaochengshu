export enum FileTypeEnum {
    // 普通字段,非文件
    JSON = 1,
    JPG = 2,
    PNG = 3,
    MP4 = 4,
}

export const convertFileTypeToExt = (fileType: FileTypeEnum) =>{
    switch (fileType) {
        case FileTypeEnum.JSON:
            return '.json'
        case FileTypeEnum.JPG:
            return '.jpg'
        case FileTypeEnum.PNG:
            return '.png'
        case FileTypeEnum.MP4:
            return '.mp4'
        default:
            return ''
    }
}