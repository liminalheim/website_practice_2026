document.addEventListener('DOMContentLoaded', () => {
    const buttons = Array.from(document.querySelectorAll('#peopleFilterButtons .filter-btn'));
    const cards = Array.from(document.querySelectorAll('#peopleGrid .person-card'));
    const countEl = document.getElementById('peopleCount');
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

    // --- Creator Directory Filtering ---
    // Cancels pending reveal timers on rapid clicks and settles matching cards
    // cleanly with a 220ms fade + 6px upward reveal (capped 20ms stagger).
    function filterPeople(selectedRole, animate = true) {
        clearPendingAnimations();

        let visible = 0;
        let enterIndex = 0;

        cards.forEach((card) => {
            const match = selectedRole === 'all' || card.dataset.role === selectedRole;
            card.hidden = !match;

            if (match) {
                visible += 1;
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

        countEl.textContent = `Showing ${visible} ${visible === 1 ? 'person' : 'people'}`;
    }

    buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
            if (btn.classList.contains('is-active')) return;
            buttons.forEach((b) => b.classList.remove('is-active'));
            btn.classList.add('is-active');
            filterPeople(btn.dataset.role, true);
        });
    });

    filterPeople('all', false);
});
