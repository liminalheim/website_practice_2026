document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.site-nav');
    if (!nav) return;

    const navToggle = nav.querySelector('.nav-toggle');
    const navList = nav.querySelector('.nav-list');
    const dropdownItems = Array.from(nav.querySelectorAll('.has-dropdown'));

    // --- Active Page Highlighting & Sliding Indicator ---
    // Marks the current page link with aria-current="page" and animates a
    // sliding underline indicator across top-level navigation items on desktop.
    const currentFile = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = Array.from(nav.querySelectorAll('.nav-list a[href]'));
    let activeTopItem = null;

    navLinks.forEach((link) => {
        const targetFile = link.getAttribute('href').split('?')[0].split('#')[0];
        if (targetFile === currentFile) {
            link.setAttribute('aria-current', 'page');

            const parentDropdown = link.closest('.has-dropdown');
            const parentTrigger = parentDropdown ? parentDropdown.querySelector('.dropdown-trigger') : null;
            if (parentTrigger) {
                parentTrigger.classList.add('is-active');
                activeTopItem = parentTrigger;
            } else {
                activeTopItem = link;
            }
        }
    });

    const indicator = document.createElement('span');
    indicator.className = 'nav-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    if (navList) {
        navList.appendChild(indicator);
    }

    function moveIndicatorTo(targetEl) {
        if (!navList || !targetEl || window.innerWidth <= 900) {
            indicator.style.opacity = '0';
            return;
        }
        const listRect = navList.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        const offsetX = targetRect.left - listRect.left;

        indicator.style.width = `${targetRect.width}px`;
        indicator.style.transform = `translateX(${offsetX}px)`;
        indicator.style.opacity = '1';
    }

    if (navList) {
        const topTargets = Array.from(navList.querySelectorAll(':scope > li > a, :scope > li > .dropdown-trigger'));
        topTargets.forEach((target) => {
            target.addEventListener('mouseenter', () => moveIndicatorTo(target));
            target.addEventListener('focus', () => moveIndicatorTo(target));
        });

        navList.addEventListener('mouseleave', () => {
            if (activeTopItem) {
                moveIndicatorTo(activeTopItem);
            } else {
                indicator.style.opacity = '0';
            }
        });

        if (activeTopItem) {
            // Defer initial measurement until fonts/layout settle.
            requestAnimationFrame(() => moveIndicatorTo(activeTopItem));
        }
    }

    // --- Accessible Dropdown Toggle ---
    // Supports click/touch and keyboard Escape in addition to CSS hover/focus,
    // keeping aria-expanded synchronized with the visible menu state.
    function closeAllDropdowns(exceptItem = null) {
        dropdownItems.forEach((item) => {
            if (item === exceptItem) return;
            item.classList.remove('is-open');
            const trigger = item.querySelector('.dropdown-trigger');
            if (trigger) trigger.setAttribute('aria-expanded', 'false');
        });
    }

    dropdownItems.forEach((item) => {
        const trigger = item.querySelector('.dropdown-trigger');
        if (!trigger) return;

        trigger.addEventListener('click', (event) => {
            event.stopPropagation();
            const willOpen = !item.classList.contains('is-open');
            closeAllDropdowns(willOpen ? item : null);
            item.classList.toggle('is-open', willOpen);
            trigger.setAttribute('aria-expanded', String(willOpen));
        });
    });

    // --- Mobile Navigation Drawer ---
    // Toggles the collapsed navigation list on narrow viewports and resets
    // state when resizing back to desktop width.
    function setMobileMenuOpen(isOpen) {
        if (!navToggle || !navList) return;
        navList.classList.toggle('is-open', isOpen);
        navToggle.setAttribute('aria-expanded', String(isOpen));
        if (!isOpen) {
            closeAllDropdowns();
        }
    }

    if (navToggle && navList) {
        navToggle.addEventListener('click', (event) => {
            event.stopPropagation();
            const willOpen = !navList.classList.contains('is-open');
            setMobileMenuOpen(willOpen);
        });
    }

    // Close open menus when clicking outside the navbar or pressing Escape.
    document.addEventListener('click', (event) => {
        if (!nav.contains(event.target)) {
            closeAllDropdowns();
            setMobileMenuOpen(false);
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;

        const openDropdown = dropdownItems.find((item) => item.classList.contains('is-open'));
        if (openDropdown) {
            const trigger = openDropdown.querySelector('.dropdown-trigger');
            closeAllDropdowns();
            if (trigger) trigger.focus();
            return;
        }

        if (navList && navList.classList.contains('is-open')) {
            setMobileMenuOpen(false);
            if (navToggle) navToggle.focus();
        }
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth > 900 && navList && navList.classList.contains('is-open')) {
            setMobileMenuOpen(false);
        }
        if (activeTopItem) {
            moveIndicatorTo(activeTopItem);
        } else {
            indicator.style.opacity = '0';
        }
    });
});
