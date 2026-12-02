// Lucian UX/UI Prompt #039 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#039
export function mountSlidingCategoryTabs(container, options, initialCategory, onSelect, controlsId) {
    container.className = 'ux u039';
    container.replaceChildren();
    const tablist = document.createElement('div');
    tablist.className = 'u039-tabs';
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute('aria-label', 'Lọc theo nhóm đồ uống');
    const pill = document.createElement('span');
    pill.className = 'u039-pill';
    pill.setAttribute('aria-hidden', 'true');
    tablist.append(pill);
    const tabs = [];
    let currentIndex = Math.max(0, options.findIndex((option) => option.value === initialCategory));
    function movePill(animate) {
        const activeTab = tabs[currentIndex];
        if (!activeTab)
            return;
        if (!animate) {
            pill.style.transition = 'none';
        }
        pill.style.setProperty('--x', `${activeTab.offsetLeft}px`);
        pill.style.setProperty('--w', `${activeTab.offsetWidth}px`);
        if (!animate) {
            void pill.offsetWidth;
            pill.style.transition = '';
        }
    }
    function applySelection(index, focus, notify, animate) {
        const changed = index !== currentIndex;
        currentIndex = index;
        tabs.forEach((tab, idx) => {
            const selected = idx === currentIndex;
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
        });
        if (focus) {
            tabs[currentIndex]?.focus();
        }
        movePill(animate);
        if (notify && changed) {
            onSelect(options[currentIndex].value);
        }
    }
    options.forEach((option, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'u039-tab';
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-controls', controlsId);
        button.dataset.category = option.value;
        button.textContent = option.label;
        button.setAttribute('aria-selected', String(index === currentIndex));
        button.tabIndex = index === currentIndex ? 0 : -1;
        button.addEventListener('click', () => {
            applySelection(index, false, true, true);
        });
        button.addEventListener('keydown', (event) => {
            let delta = 0;
            if (event.key === 'ArrowRight')
                delta = 1;
            else if (event.key === 'ArrowLeft')
                delta = -1;
            else if (event.key === 'Home') {
                event.preventDefault();
                applySelection(0, true, true, true);
                return;
            }
            else if (event.key === 'End') {
                event.preventDefault();
                applySelection(tabs.length - 1, true, true, true);
                return;
            }
            if (delta !== 0) {
                event.preventDefault();
                const nextIndex = (index + delta + tabs.length) % tabs.length;
                applySelection(nextIndex, true, true, true);
            }
        });
        tabs.push(button);
        tablist.append(button);
    });
    container.append(tablist);
    // Giữ vị trí pill luôn khớp chính xác khi đổi kích thước màn hình (375px ↔ 1280px) và sau khi nạp web font.
    if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(() => movePill(false));
        observer.observe(tablist);
    }
    window.requestAnimationFrame(() => movePill(false));
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
        void document.fonts.ready.then(() => movePill(false));
    }
    return {
        setActive(category, animate = true) {
            const targetIndex = options.findIndex((option) => option.value === category);
            if (targetIndex >= 0) {
                applySelection(targetIndex, false, false, animate);
            }
        },
    };
}
