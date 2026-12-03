(() => {
    'use strict';

    // ============================================================
    // QUICK DESCRIPTION - FINAL IME FIX
    //
    // A     = Open
    // Enter = Close after keyup
    // Esc   = Close
    // Blur  = Close
    //
    // Supports Vietnamese IME
    // ============================================================

    window.__tbQuickDesc?.destroy?.();

    document
        .getElementById('tb-quick-desc-popup')
        ?.remove();

    document
        .getElementById('tb-quick-desc-focus-sink')
        ?.remove();

    const DESC_SELECTOR =
        'textarea[data-testid="label-task-description"]';

    const POPUP_ID =
        'tb-quick-desc-popup';

    const FOCUS_SINK_ID =
        'tb-quick-desc-focus-sink';

    let popup = null;
    let input = null;

    let isComposing = false;
    let pendingCloseKey = null;
    let blurTimer = null;

    // ============================================================
    // CREATE STABLE FOCUS SINK
    //
    // IME context is moved here before textarea is removed.
    // ============================================================

    const focusSink = document.createElement('button');

    focusSink.id = FOCUS_SINK_ID;
    focusSink.type = 'button';
    focusSink.tabIndex = -1;

    Object.assign(focusSink.style, {
        position: 'fixed',
        left: '-99999px',
        top: '-99999px',
        width: '1px',
        height: '1px',
        padding: '0',
        margin: '0',
        border: '0',
        opacity: '0',
        pointerEvents: 'none'
    });

    document.body.appendChild(focusSink);

    // ============================================================
    // REACT-SAFE SETTER
    // ============================================================

    function setReactValue(element, value) {
        if (!element) return;

        const descriptor =
            Object.getOwnPropertyDescriptor(
                HTMLTextAreaElement.prototype,
                'value'
            );

        if (descriptor?.set) {
            descriptor.set.call(
                element,
                value
            );
        } else {
            element.value = value;
        }

        element.dispatchEvent(
            new Event('input', {
                bubbles: true
            })
        );

        element.dispatchEvent(
            new Event('change', {
                bubbles: true
            })
        );
    }

    // ============================================================
    // SYNC DESCRIPTION
    // ============================================================

    function syncDescription() {
        if (!input) return;

        const realDescription =
            document.querySelector(
                DESC_SELECTOR
            );

        if (!realDescription) return;

        setReactValue(
            realDescription,
            input.value
        );
    }

    // ============================================================
    // BLOCK EVENT
    // ============================================================

    function blockEvent(event) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
    }

    // ============================================================
    // RESET KEYBOARD / IME STATE
    // ============================================================

    function resetInputState() {
        isComposing = false;
        pendingCloseKey = null;

        if (blurTimer) {
            clearTimeout(blurTimer);
            blurTimer = null;
        }
    }

    // ============================================================
    // CLOSE
    //
    // Enter / Esc / Blur all call this function.
    // ============================================================

    function closeQuickDesc() {
        if (!popup) return;

        if (blurTimer) {
            clearTimeout(blurTimer);
            blurTimer = null;
        }

        const oldPopup = popup;
        const oldInput = input;

        // Sync the latest visible text before closing.
        if (oldInput) {
            const realDescription =
                document.querySelector(
                    DESC_SELECTOR
                );

            if (realDescription) {
                setReactValue(
                    realDescription,
                    oldInput.value
                );
            }
        }

        // Clear references first so blur cannot close twice.
        popup = null;
        input = null;

        resetInputState();

        /*
         * Important for Vietnamese IME:
         * move focus to a stable connected element before
         * removing the composing textarea.
         */
        try {
            focusSink.focus({
                preventScroll: true
            });
        } catch {
            focusSink.focus();
        }

        oldPopup.remove();

        focusSink.blur();
    }

    // ============================================================
    // OPEN
    // ============================================================

    function openQuickDesc() {
        if (popup) {
            input?.focus({
                preventScroll: true
            });

            return;
        }

        const realDescription =
            document.querySelector(
                DESC_SELECTOR
            );

        if (!realDescription) {
            console.warn(
                '[QuickDesc] Không tìm thấy Task description'
            );

            return;
        }

        resetInputState();

        // --------------------------------------------------------
        // Popup
        // --------------------------------------------------------

        popup =
            document.createElement('div');

        popup.id = POPUP_ID;

        Object.assign(popup.style, {
            position: 'fixed',

            left: '50%',
            bottom: '115px',

            transform:
                'translateX(-50%)',

            width:
                'min(620px, calc(100vw - 40px))',

            padding: '9px',

            background:
                '#111827',

            border:
                '1px solid #334155',

            borderRadius:
                '9px',

            boxShadow:
                '0 10px 35px rgba(0,0,0,.45)',

            zIndex:
                '2147483647'
        });

        // --------------------------------------------------------
        // Header
        // --------------------------------------------------------

        const header =
            document.createElement('div');

        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent:
                'space-between',

            marginBottom: '6px'
        });

        const title =
            document.createElement('div');

        title.textContent =
            'Task description';

        Object.assign(title.style, {
            color: '#94a3b8',
            fontSize: '11px',
            fontWeight: '600'
        });

        const hint =
            document.createElement('div');

        hint.textContent =
            'Enter / Esc / click out = close';

        Object.assign(hint.style, {
            color: '#64748b',
            fontSize: '10px'
        });

        header.append(
            title,
            hint
        );

        // --------------------------------------------------------
        // Textarea
        // --------------------------------------------------------

        input =
            document.createElement(
                'textarea'
            );

        input.rows = 2;

        input.placeholder =
            'verb + object + tool';

        // Load existing description for editing.
        input.value =
            realDescription.value || '';

        input.setAttribute(
            'autocomplete',
            'off'
        );

        input.setAttribute(
            'autocorrect',
            'off'
        );

        input.setAttribute(
            'spellcheck',
            'false'
        );

        Object.assign(input.style, {
            display: 'block',

            width: '100%',
            boxSizing: 'border-box',

            padding: '8px 10px',
            resize: 'none',

            border:
                '1px solid #475569',

            borderRadius: '6px',
            outline: 'none',

            background:
                '#0f172a',

            color:
                '#f8fafc',

            fontFamily:
                'inherit',

            fontSize: '13px',
            lineHeight: '1.45'
        });

        popup.append(
            header,
            input
        );

        document.body.appendChild(
            popup
        );

        // ========================================================
        // LIVE SYNC
        // ========================================================

        input.addEventListener(
            'input',
            syncDescription
        );

        // ========================================================
        // IME COMPOSITION
        // ========================================================

        input.addEventListener(
            'compositionstart',
            event => {
                isComposing = true;

                event.stopPropagation();
                event.stopImmediatePropagation();
            },
            true
        );

        input.addEventListener(
            'compositionupdate',
            event => {
                event.stopPropagation();
                event.stopImmediatePropagation();
            },
            true
        );

        input.addEventListener(
            'compositionend',
            event => {
                isComposing = false;

                event.stopPropagation();
                event.stopImmediatePropagation();

                // Wait for the browser to commit the final IME text.
                queueMicrotask(() => {
                    if (input) {
                        syncDescription();
                    }
                });
            },
            true
        );

        // ========================================================
        // KEYDOWN
        // ========================================================

        input.addEventListener(
            'keydown',
            event => {
                const composing =
                    isComposing ||
                    event.isComposing ||
                    event.keyCode === 229;

                /*
                 * While IME is composing, do not treat Enter
                 * as the popup-close command.
                 */
                if (composing) {
                    event.stopPropagation();
                    event.stopImmediatePropagation();

                    return;
                }

                // ESC may close immediately.
                if (event.key === 'Escape') {
                    blockEvent(event);

                    closeQuickDesc();
                    return;
                }

                /*
                 * ENTER:
                 * prevent newline and remember the key,
                 * but keep the textarea alive until keyup.
                 */
                if (event.key === 'Enter') {
                    blockEvent(event);

                    pendingCloseKey =
                        'Enter';

                    return;
                }

                // Prevent TBrain shortcuts while typing.
                event.stopPropagation();
                event.stopImmediatePropagation();
            },
            true
        );

        // ========================================================
        // KEYPRESS
        // ========================================================

        input.addEventListener(
            'keypress',
            event => {
                event.stopPropagation();
                event.stopImmediatePropagation();

                if (
                    pendingCloseKey ===
                    'Enter'
                ) {
                    event.preventDefault();
                }
            },
            true
        );

        // ========================================================
        // KEYUP
        //
        // Enter closes only after the full key sequence finishes.
        // ========================================================

        input.addEventListener(
            'keyup',
            event => {
                event.stopPropagation();
                event.stopImmediatePropagation();

                const composing =
                    isComposing ||
                    event.isComposing ||
                    event.keyCode === 229;

                if (composing) return;

                if (
                    pendingCloseKey ===
                    'Enter' &&
                    event.key ===
                    'Enter'
                ) {
                    event.preventDefault();

                    pendingCloseKey = null;

                    closeQuickDesc();
                }
            },
            true
        );

        // ========================================================
        // BLUR
        // ========================================================

        input.addEventListener(
            'blur',
            () => {
                if (blurTimer) {
                    clearTimeout(blurTimer);
                }

                blurTimer = setTimeout(
                    () => {
                        blurTimer = null;

                        if (!popup) return;

                        if (
                            popup.contains(
                                document.activeElement
                            )
                        ) {
                            return;
                        }

                        pendingCloseKey = null;

                        closeQuickDesc();
                    },
                    0
                );
            }
        );

        // ========================================================
        // POINTER ISOLATION
        // ========================================================

        for (
            const type of [
                'mousedown',
                'mouseup',
                'click',
                'pointerdown',
                'pointerup'
            ]
        ) {
            popup.addEventListener(
                type,
                event => {
                    event.stopPropagation();
                }
            );
        }

        // ========================================================
        // AUTO FOCUS
        // ========================================================

        requestAnimationFrame(() => {
            if (!input) return;

            input.focus({
                preventScroll: true
            });

            const cursorPosition =
                input.value.length;

            input.setSelectionRange(
                cursorPosition,
                cursorPosition
            );
        });
    }

    // ============================================================
    // CHECK WHETHER USER IS TYPING ELSEWHERE
    // ============================================================

    function isTypingField(element) {
        return Boolean(
            element?.isConnected &&
            (
                element instanceof
                HTMLInputElement ||

                element instanceof
                HTMLTextAreaElement ||

                element.isContentEditable
            )
        );
    }

    // ============================================================
    // DETECT PHYSICAL A KEY
    // ============================================================

    function isAKey(event) {
        return (
            event.code === 'KeyA' ||
            (
                typeof event.key ===
                'string' &&

                event.key.toLowerCase() ===
                'a'
            )
        );
    }

    // ============================================================
    // GLOBAL A HANDLER
    // ============================================================

    function quickDescAHandler(event) {
        if (!isAKey(event)) return;

        /*
         * If QuickDesc is open and its textarea has focus,
         * allow the letter A to be entered normally.
         */
        if (
            popup &&
            event.target === input
        ) {
            return;
        }

        /*
         * Allow A inside other connected text inputs.
         * This also preserves Ctrl+A in normal fields.
         */
        if (
            !popup &&
            isTypingField(
                event.target
            )
        ) {
            return;
        }

        // Block A from other TBrain handlers.
        blockEvent(event);

        /*
         * Only a plain, non-repeated keydown opens the popup.
         * keypress and keyup are blocked but do not open it.
         */
        if (
            event.type ===
            'keydown' &&

            !event.repeat &&

            !event.ctrlKey &&
            !event.altKey &&
            !event.metaKey &&
            !event.shiftKey
        ) {
            openQuickDesc();
        }
    }

    document.addEventListener(
        'keydown',
        quickDescAHandler,
        true
    );

    document.addEventListener(
        'keypress',
        quickDescAHandler,
        true
    );

    document.addEventListener(
        'keyup',
        quickDescAHandler,
        true
    );

    // ============================================================
    // PUBLIC TEST API
    // ============================================================

    window.__tbQuickDesc = {
        open:
            openQuickDesc,

        close:
            closeQuickDesc,

        destroy() {
            if (blurTimer) {
                clearTimeout(blurTimer);
                blurTimer = null;
            }

            document.removeEventListener(
                'keydown',
                quickDescAHandler,
                true
            );

            document.removeEventListener(
                'keypress',
                quickDescAHandler,
                true
            );

            document.removeEventListener(
                'keyup',
                quickDescAHandler,
                true
            );

            document
                .getElementById(
                    POPUP_ID
                )
                ?.remove();

            document
                .getElementById(
                    FOCUS_SINK_ID
                )
                ?.remove();

            popup = null;
            input = null;

            isComposing = false;
            pendingCloseKey = null;

            delete window.__tbQuickDesc;

            console.log(
                '[QuickDesc] Removed'
            );
        }
    };

    console.log(
        '[QuickDesc] Ready | A=open | Enter keyup=close | Esc=close | Blur=close | Vietnamese IME fix active'
    );
})();
