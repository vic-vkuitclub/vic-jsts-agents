// Lucian UX/UI Prompt #435 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#435
export function createLucianToastDeck(root) {
    root.className = 'ux u435';
    root.replaceChildren();
    const region = document.createElement('section');
    region.className = 'u435-rg';
    region.setAttribute('aria-label', 'Thông báo giỏ hàng');
    root.append(region);
    const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const H = 58;
    const GAP = 8;
    const LIFE = 4200;
    const MAX = 3;
    const toasts = [];
    let open = false;
    let paused = false;
    let leaveTimer = 0;
    function layout() {
        const live = toasts.filter((t) => !t.gone);
        const count = live.length;
        live.forEach((t, idx) => {
            const i = count - 1 - idx;
            const y = open ? -i * (H + GAP) : -i * 11;
            const s = open ? 1 : 1 - i * 0.055;
            t.el.style.setProperty('--y', `${y}px`);
            t.el.style.setProperty('--s', s.toFixed(3));
            t.el.style.setProperty('--o', i < MAX ? '1' : '0');
            t.el.style.zIndex = String(20 - i);
            t.el.classList.toggle('is-back', !open && i > 0);
        });
        if (count === 0) {
            region.style.height = '0px';
        }
        else {
            region.style.height = `${open && count > 1 ? count * H + (count - 1) * GAP : H + 22}px`;
        }
    }
    function startTimer(t) {
        window.clearTimeout(t.tm);
        t.t0 = Date.now();
        if (!paused) {
            t.tm = window.setTimeout(() => {
                if (root.isConnected)
                    dismiss(t, 0, false);
            }, t.left);
        }
    }
    function startBar(t, ms) {
        const pb = t.el.querySelector('.u435-pb');
        if (pb) {
            pb.innerHTML = `<i style="animation-duration:${ms}ms"></i>`;
        }
        t.left = ms;
        startTimer(t);
    }
    function dismiss(t, dir, quiet) {
        if (t.gone)
            return;
        t.gone = true;
        window.clearTimeout(t.tm);
        const el = t.el;
        el.style.pointerEvents = 'none';
        const done = () => {
            el.remove();
            const idx = toasts.indexOf(t);
            if (idx >= 0)
                toasts.splice(idx, 1);
            layout();
        };
        layout();
        if (reducedMotion() || typeof el.animate !== 'function') {
            done();
            return;
        }
        const y = el.style.getPropertyValue('--y') || '0px';
        const s = Number(el.style.getPropertyValue('--s') || '1');
        if (dir !== 0) {
            const velocity = Math.max(1.2, Math.abs(t.v || 0));
            const dist = 380;
            const dur = Math.max(160, Math.min(320, dist / velocity));
            el.classList.add('is-drag');
            el.animate([
                { transform: `translate3d(${t.dx || 0}px,${y},0) scale(${s})`, opacity: 1 },
                {
                    transform: `translate3d(${dir * dist}px,${y},0) scale(${s}) rotate(${dir * 6}deg)`,
                    opacity: 0,
                },
            ], { duration: dur, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }).onfinish = done;
        }
        else {
            el.animate([
                { opacity: quiet ? 0 : 1 },
                { transform: `translate3d(0,calc(${y} + 14px),0) scale(${(s * 0.94).toFixed(3)})`, opacity: 0 },
            ], { duration: 260, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = done;
        }
    }
    function bindSwipe(t) {
        const el = t.el;
        let dragging = false;
        let x0 = 0;
        let samples = [];
        el.addEventListener('pointerdown', (event) => {
            const target = event.target;
            if (event.button !== 0 || target?.closest('button') || t.gone)
                return;
            dragging = true;
            x0 = event.clientX;
            t.dx = 0;
            t.v = 0;
            samples = [[event.clientX, event.timeStamp]];
            el.classList.add('is-drag');
            try {
                el.setPointerCapture(event.pointerId);
            }
            catch {
                // Không bắt buộc khi pointer capture không khả dụng.
            }
        });
        el.addEventListener('pointermove', (event) => {
            if (!dragging)
                return;
            t.dx = event.clientX - x0;
            samples.push([event.clientX, event.timeStamp]);
            if (samples.length > 5)
                samples.shift();
            el.style.setProperty('--x', `${t.dx.toFixed(1)}px`);
            el.style.opacity = String(Math.max(0.35, 1 - Math.abs(t.dx) / 320));
        });
        const finishDrag = () => {
            if (!dragging)
                return;
            dragging = false;
            const first = samples[0];
            const last = samples[samples.length - 1];
            t.v = first && last && last[1] > first[1] ? (last[0] - first[0]) / (last[1] - first[1]) : 0;
            el.style.opacity = '';
            if (Math.abs(t.dx) > 80 || Math.abs(t.v) > 0.6) {
                const dir = (Math.abs(t.v) > 0.6 ? t.v : t.dx) > 0 ? 1 : -1;
                dismiss(t, dir, false);
                return;
            }
            el.classList.remove('is-drag');
            el.style.setProperty('--x', '0px');
            t.dx = 0;
        };
        el.addEventListener('pointerup', finishDrag);
        el.addEventListener('pointercancel', finishDrag);
    }
    function setOpen(nextOpen) {
        if (open === nextOpen)
            return;
        open = nextOpen;
        paused = nextOpen;
        region.classList.toggle('is-paused', nextOpen);
        toasts.forEach((t) => {
            if (t.gone)
                return;
            if (nextOpen) {
                window.clearTimeout(t.tm);
                t.left = Math.max(500, t.left - (Date.now() - t.t0));
            }
            else {
                startTimer(t);
            }
        });
        layout();
    }
    region.addEventListener('pointerenter', () => {
        window.clearTimeout(leaveTimer);
        setOpen(true);
    });
    region.addEventListener('pointerleave', () => {
        window.clearTimeout(leaveTimer);
        leaveTimer = window.setTimeout(() => {
            if (!region.contains(document.activeElement))
                setOpen(false);
        }, 120);
    });
    region.addEventListener('focusin', () => setOpen(true));
    region.addEventListener('focusout', (event) => {
        if (!region.contains(event.relatedTarget))
            setOpen(false);
    });
    region.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape')
            return;
        const target = event.target;
        const toastEl = target?.closest('.u435-t');
        const item = toasts.find((x) => x.el === toastEl);
        if (item && !item.gone) {
            event.preventDefault();
            event.stopPropagation();
            dismiss(item, 0, false);
        }
    });
    return {
        push({ message, undoneMessage = 'Đã hoàn tác', onUndo }) {
            const el = document.createElement('div');
            el.className = 'u435-t';
            el.setAttribute('role', 'status');
            el.innerHTML =
                '<span class="u435-ic" aria-hidden="true">' +
                    '<span class="ok"><svg viewBox="0 0 24 24"><path d="m6 12.5 4 4 8-9"/></svg></span>' +
                    '<span class="bk"><svg viewBox="0 0 24 24"><path d="M9 14 4.5 9.5 9 5"/><path d="M4.5 9.5h9a5.5 5.5 0 0 1 0 11H11"/></svg></span>' +
                    '</span>' +
                    '<span class="u435-tx"><b></b><b aria-hidden="true"></b></span>' +
                    (onUndo ? '<button type="button" class="u435-un">Hoàn tác</button>' : '') +
                    '<button type="button" class="u435-x" aria-label="Đóng thông báo">' +
                    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
                    '</button>' +
                    '<span class="u435-pb" aria-hidden="true"></span>';
            const labels = el.querySelectorAll('.u435-tx b');
            if (labels[0])
                labels[0].textContent = message;
            if (labels[1])
                labels[1].textContent = undoneMessage;
            const item = {
                el,
                gone: false,
                undone: false,
                left: LIFE,
                t0: Date.now(),
                tm: undefined,
                dx: 0,
                v: 0,
            };
            const closeBtn = el.querySelector('.u435-x');
            closeBtn?.addEventListener('click', () => dismiss(item, 0, false));
            const undoBtn = el.querySelector('.u435-un');
            if (undoBtn && onUndo) {
                undoBtn.addEventListener('click', () => {
                    if (item.undone)
                        return;
                    item.undone = true;
                    onUndo();
                    el.classList.add('is-undo');
                    labels[0]?.setAttribute('aria-hidden', 'true');
                    labels[1]?.removeAttribute('aria-hidden');
                    closeBtn?.focus({ preventScroll: true });
                    startBar(item, 2000);
                });
            }
            bindSwipe(item);
            toasts.push(item);
            if (!reducedMotion()) {
                el.classList.add('is-in');
                el.style.setProperty('--y', '84px');
                el.style.setProperty('--s', '0.9');
                el.style.setProperty('--o', '0');
                el.style.transition = 'none';
                region.append(el);
                void el.offsetWidth;
                el.style.transition = '';
            }
            else {
                region.append(el);
            }
            startBar(item, LIFE);
            const live = toasts.filter((x) => !x.gone);
            if (live.length > MAX) {
                dismiss(live[0], 0, true);
            }
            layout();
        },
    };
}
