/**
 * 多选图标：按 24×24 网格重绘的双列列表图标
 * 左侧两个圆环、右侧两条横线，线宽与 WashUI 图标保持一致
 */
const line = {
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 1.8,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
}

export const MULTI_SELECT_ICON = [
    ['circle', { cx: 5.5, cy: 8, r: 2.2, ...line }],
    ['path', { d: 'M10.5 8H19', ...line }],
    ['circle', { cx: 5.5, cy: 16, r: 2.2, ...line }],
    ['path', { d: 'M10.5 16H19', ...line }]
]
