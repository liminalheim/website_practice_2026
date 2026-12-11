document.addEventListener('DOMContentLoaded', () => {
    const state = { type: 'all', platform: 'all' };
    const cards = Array.from(document.querySelectorAll('.asset-card'));
    const filterGroups = Array.from(document.querySelectorAll('[data-asset-filter]'));
    const resetBtn = document.getElementById('resetAssetFilters');
    const countEl = document.getElementById('assetCount');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let pendingTimers = [];
    let pendingFrames = [];

    function clearPendingAnimations() {
        pendingTimers.forEach((id) => clearTimeout(id));
        pendingFrames.forEach((id) => cancelAnimationFrame(id));
        pendingTimers = [];
        pendingFrames = [];

        cards.forEach((card) => card.classList.remove('is-filter-entering'));
    }

    // --- Asset Filtering with Smooth Entry ---
    // Cancels pending reveal timers on rapid clicks so matching cards always
    // settle cleanly from opacity 0 / translateY(6px) to visible.
    function updateCards(animate = true) {
        clearPendingAnimations();

        let count = 0;
        let enterIndex = 0;

        cards.forEach((card) => {
            const matchType = state.type === 'all' || card.dataset.type === state.type;
            const matchPlatform = state.platform === 'all' || card.dataset.platform === state.platform;
            const show = matchType && matchPlatform;

            card.hidden = !show;
            if (show) {
                count += 1;
                if (animate && !prefersReducedMotion) {
                    card.classList.add('is-filter-entering');
                    const delay = Math.min(enterIndex * 20, 100);
                    enterIndex += 1;
                    const timerId = setTimeout(() => {
                        const frameId = requestAnimationFrame(() => {
                            card.classList.remove('is-filter-entering');
                        });
                        pendingFrames.push(frameId);
                    }, delay);
                    pendingTimers.push(timerId);
                }
            }
        });

        countEl.textContent = `Showing ${count} ${count === 1 ? 'asset' : 'assets'}`;
    }

    filterGroups.forEach((group) => {
        const key = group.dataset.assetFilter;
        const btns = Array.from(group.querySelectorAll('.filter-btn'));
        btns.forEach((btn) => {
            btn.addEventListener('click', () => {
                if (btn.classList.contains('is-active')) return;
                state[key] = btn.dataset.value;
                btns.forEach((b) => b.classList.remove('is-active'));
                btn.classList.add('is-active');
                updateCards(true);
            });
        });
    });

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            state.type = 'all';
            state.platform = 'all';
            filterGroups.forEach((group) => {
                group.querySelectorAll('.filter-btn').forEach((b) => {
                    b.classList.toggle('is-active', b.dataset.value === 'all');
                });
            });
            updateCards(true);
        });
    }

    // --- Tutorial Drawer Toggle ---
    // Expands or collapses setup guides on free asset cards with a smooth
    // fade/slide transition and updates aria-expanded.
    document.querySelectorAll('.tutorial-toggle').forEach((btn) => {
        btn.addEventListener('click', () => {
            const card = btn.closest('.asset-card');
            const panel = card ? card.querySelector('.tutorial-panel') : null;
            if (!panel) return;

            const isOpen = !panel.hidden;
            if (isOpen) {
                panel.classList.remove('is-open');
                btn.setAttribute('aria-expanded', 'false');
                if (prefersReducedMotion) {
                    panel.hidden = true;
                } else {
                    setTimeout(() => {
                        if (!panel.classList.contains('is-open')) {
                            panel.hidden = true;
                        }
                    }, 220);
                }
            } else {
                panel.hidden = false;
                btn.setAttribute('aria-expanded', 'true');
                requestAnimationFrame(() => {
                    panel.classList.add('is-open');
                });
            }
        });
    });

    updateCards(false);
});
