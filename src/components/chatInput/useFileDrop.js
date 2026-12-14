import { onBeforeUnmount, onMounted, ref } from 'vue'

const hasFiles = (event) => event.dataTransfer?.types.includes('Files') ?? false

/**
 * 页面任意位置拖入文件时显示遮罩，松手后交给 onDrop
 * @param {(files: File[]) => void} onDrop 文件接收回调
 * @returns {import('vue').Ref<boolean>} 是否正在拖拽文件
 */
export const useFileDrop = (onDrop) => {
    const dragging = ref(false)
    let depth = 0

    const enter = (event) => {
        if (hasFiles(event)) {
            depth += 1
            dragging.value = true
        }
    }

    const leave = (event) => {
        if (hasFiles(event) && --depth <= 0) {
            depth = 0
            dragging.value = false
        }
    }

    const over = (event) => {
        if (hasFiles(event)) {
            event.preventDefault()
        }
    }

    const drop = (event) => {
        if (!hasFiles(event)) {
            return
        }
        event.preventDefault()
        depth = 0
        dragging.value = false
        onDrop(Array.from(event.dataTransfer?.files ?? []))
    }

    onMounted(() => {
        document.addEventListener('dragenter', enter)
        document.addEventListener('dragleave', leave)
        document.addEventListener('dragover', over)
        document.addEventListener('drop', drop)
    })

    onBeforeUnmount(() => {
        document.removeEventListener('dragenter', enter)
        document.removeEventListener('dragleave', leave)
        document.removeEventListener('dragover', over)
        document.removeEventListener('drop', drop)
    })

    return dragging
}
