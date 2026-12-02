export type SegmentItem = {
    label: string
    key: string
    children: SegmentItem[]
    active: boolean
}