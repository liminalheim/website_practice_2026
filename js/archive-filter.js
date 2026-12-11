document.addEventListener('DOMContentLoaded', () => {
    const filterGroups = document.querySelectorAll('.filter-buttons');
    const yearFilter = document.getElementById('yearFilter');
    const resetFiltersBtn = document.getElementById('resetFilters');
    const emptyResetBtn = document.getElementById('emptyResetBtn');
    const projectCards = Array.from(document.querySelectorAll('.project-card'));
    const projectCount = document.getElementById('projectCount');
    const emptyState = document.getElementById('emptyState');

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const state = {
        platform: 'all',
        role: 'all',
        year: 'all',
        workflow: 'all'
    };

    // Tracks all active timers/frames so rapid consecutive filter clicks
    // cancel previous animations cleanly without leaving cards stuck invisible.
    let pendingTimers = [];
    let pendingFrames = [];

    function clearPendingAnimations() {
        pendingTimers.forEach((id) => clearTimeout(id));
        pendingFrames.forEach((id) => cancelAnimationFrame(id));
        pendingTimers = [];
        pendingFrames = [];

        projectCards.forEach((card) => {
            card.style.transition = '';
            card.style.transform = '';
            card.classList.remove('is-fading-out', 'is-filter-entering');
        });
    }

    // --- URL Query Initialization ---
    // Allows external links (e.g., index.html commission cards) to pre-select
    // a role or platform filter when navigating into the archive.
    function applyInitialQueryParams() {
        const params = new URLSearchParams(window.location.search);
        const initialRole = params.get('role');
        const initialPlatform = params.get('platform');

        if (initialRole) {
            const roleBtn = document.querySelector(`.filter-buttons[data-filter-type="role"] .filter-btn[data-value="${initialRole}"]`);
            if (roleBtn) {
                state.role = initialRole;
                roleBtn.closest('.filter-buttons').querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('is-active'));
                roleBtn.classList.add('is-active');
            }
        }

        if (initialPlatform) {
            const platformBtn = document.querySelector(`.filter-buttons[data-filter-type="platform"] .filter-btn[data-value="${initialPlatform}"]`);
            if (platformBtn) {
                state.platform = initialPlatform;
                platformBtn.closest('.filter-buttons').querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('is-active'));
                platformBtn.classList.add('is-active');
            }
        }
    }

    // --- Smooth Filter Entry Transition ---
    // Reveals matching cards with a fast 220ms fade + 6px upward settle and a
    // capped 20ms stagger, while skipping motion under prefers-reduced-motion.
    function updateProjects(animate = true) {
        clearPendingAnimations();

        const matchedCards = [];
        const unmatchedCards = [];

        projectCards.forEach((card) => {
            const platforms = (card.dataset.platform || '').split(' ');
            const roles = (card.dataset.role || '').split(' ');
            const year = card.dataset.year || '';
            const workflow = (card.dataset.workflow || '').split(' ');

            const matchPlatform = state.platform === 'all' || platforms.includes(state.platform);
            const matchRole = state.role === 'all' || roles.includes(state.role);
            const matchYear = state.year === 'all' || year === state.year;
            const matchWorkflow = state.workflow === 'all' || workflow.includes(state.workflow);

            if (matchPlatform && matchRole && matchYear && matchWorkflow) {
                matchedCards.push(card);
            } else {
                unmatchedCards.push(card);
            }
        });

        const visibleCount = matchedCards.length;
        projectCount.textContent = `Showing ${visibleCount} work${visibleCount === 1 ? '' : 's'}`;

        unmatchedCards.forEach((card) => {
            card.classList.add('is-hidden');
            card.classList.remove('is-previewing');
            const hiddenVideo = card.querySelector('video');
            if (hiddenVideo) {
                hiddenVideo.pause();
                if (hiddenVideo.readyState > 0) {
                    hiddenVideo.currentTime = 0;
                }
            }
        });

        if (!animate || prefersReducedMotion) {
            matchedCards.forEach((card) => card.classList.remove('is-hidden'));
            emptyState.hidden = visibleCount > 0;
            return;
        }

        matchedCards.forEach((card, index) => {
            card.classList.remove('is-hidden');
            card.classList.add('is-filter-entering');

            const delay = Math.min(index * 20, 100);
            const timerId = setTimeout(() => {
                const frameId = requestAnimationFrame(() => {
                    card.classList.remove('is-filter-entering');
                });
                pendingFrames.push(frameId);
            }, delay);
            pendingTimers.push(timerId);
        });

        emptyState.hidden = visibleCount > 0;
    }

    // --- Event Listeners & Reset ---
    filterGroups.forEach((group) => {
        const type = group.dataset.filterType;
        const buttons = group.querySelectorAll('.filter-btn');

        buttons.forEach((btn) => {
            btn.addEventListener('click', () => {
                if (btn.classList.contains('is-active')) return;

                buttons.forEach((b) => b.classList.remove('is-active'));
                btn.classList.add('is-active');

                state[type] = btn.dataset.value;
                updateProjects(true);
            });
        });
    });

    yearFilter.addEventListener('change', (e) => {
        state.year = e.target.value;
        updateProjects(true);
    });

    function resetAll() {
        state.platform = 'all';
        state.role = 'all';
        state.year = 'all';
        state.workflow = 'all';
        yearFilter.value = 'all';

        filterGroups.forEach((group) => {
            group.querySelectorAll('.filter-btn').forEach((btn) => {
                btn.classList.toggle('is-active', btn.dataset.value === 'all');
            });
        });

        updateProjects(true);
    }

    resetFiltersBtn.addEventListener('click', resetAll);
    emptyResetBtn.addEventListener('click', resetAll);

    applyInitialQueryParams();
    updateProjects(false);
});
