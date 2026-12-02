import type { SegmentItem } from './type'

export const getActiveItem = (item: SegmentItem): SegmentItem => {
    let current = item
    while (current.children.length > 0) {
        let activeChild = undefined
        for (const child of current.children) {
            if (child.active) {
                activeChild = child
            }
        }
        if (activeChild) {
            current = activeChild
        } else {
            throw new Error("不存在的活跃节点")
        }
    }
    return current
}