(function() {
    // 重新定义console对象，防止console语句报错
    const originalConsole = window.console || {}
    window.originalConsole = originalConsole
})()
