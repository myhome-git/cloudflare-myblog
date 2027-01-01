/**
 * 卡片点击判定：单击延迟派发，短时间内再次点击同一张卡片视为双击
 * 不依赖浏览器原生 dblclick（约 500ms），避免两次较慢的单击被误判成双击
 */
export function createTileClickHandler({ onClick, onDblclick, delay = 250 }) {
    let timer = 0
    let pendingRow = null

    function flush() {
        clearTimeout(timer)
        timer = 0
        const row = pendingRow
        pendingRow = null
        onClick(row)
    }

    function handleClick(row) {
        if (timer && pendingRow === row) {
            clearTimeout(timer)
            timer = 0
            pendingRow = null
            onDblclick(row)
            return
        }
        if (timer) {
            flush()
        }
        pendingRow = row
        timer = setTimeout(() => {
            timer = 0
            pendingRow = null
            onClick(row)
        }, delay)
    }

    function dispose() {
        clearTimeout(timer)
        timer = 0
    }

    return { handleClick, dispose }
}
