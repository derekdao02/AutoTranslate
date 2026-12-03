(() => {
    'use strict';

    window.__tbAntiDevTools?.destroy?.();

    function onKeyDown(event) {
        const key = event.key.toLowerCase();
        const isDevToolsShortcut = key === 'f12' ||
            (event.ctrlKey && event.shiftKey && ['i', 'j', 'c', 'k'].includes(key)) ||
            (event.metaKey && event.altKey && ['i', 'j', 'c'].includes(key));

        if (isDevToolsShortcut) event.preventDefault();
    }

    function checkDevTools() {
        const isOpen = window.outerWidth - window.innerWidth > 160 ||
            window.outerHeight - window.innerHeight > 240;

        try {
            const key = 'tb-antidevtools-reloaded';
            if (!isOpen) {
                sessionStorage.removeItem(key);
            } else if (!sessionStorage.getItem(key)) {
                sessionStorage.setItem(key, '1');
                window.location.reload();
            }
        } catch (error) {
            console.warn('[AntiDevTools] Unable to check reload state:', error);
        }
    }

    function checkDebugger() {
        if (document.visibilityState !== 'visible') return;

        const start = performance.now();
        debugger;
        const elapsed = performance.now() - start;
        if (document.visibilityState !== 'visible') return;

        try {
            const key = 'tb-antidevtools-debugger-reloaded';
            if (elapsed > 1000) {
                if (!sessionStorage.getItem(key)) {
                    sessionStorage.setItem(key, '1');
                    window.location.reload();
                }
            } else {
                sessionStorage.removeItem(key);
            }
        } catch (error) {
            console.warn('[AntiDevTools] Unable to check debugger state:', error);
        }
    }

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', checkDevTools);
    const checkTimer = window.setInterval(checkDevTools, 1000);
    const debuggerTimer = window.setInterval(checkDebugger, 1000);
    checkDevTools();

    window.__tbAntiDevTools = {
        destroy() {
            window.removeEventListener('keydown', onKeyDown, true);
            window.removeEventListener('resize', checkDevTools);
            window.clearInterval(checkTimer);
            window.clearInterval(debuggerTimer);
            if (window.__tbAntiDevTools === this) delete window.__tbAntiDevTools;
        }
    };

    checkDebugger();
})();
