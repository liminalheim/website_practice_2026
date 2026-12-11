document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // --- Top Scroll Progress Line ---
    // Anchors a flat 2px progress bar flush on the bottom edge of .site-nav
    // and updates scaleX via requestAnimationFrame. Stays at 0 on non-scrollable pages.
    const siteNav = document.querySelector('.site-nav');
    if (siteNav) {
        const progressBar = document.createElement('div');
        progressBar.className = 'scroll-progress-bar';
        progressBar.setAttribute('aria-hidden', 'true');
        siteNav.appendChild(progressBar);

        let scrollTicking = false;

        function updateScrollProgress() {
            scrollTicking = false;
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const progress = docHeight > 1 ? Math.min(Math.max(window.scrollY / docHeight, 0), 1) : 0;
            progressBar.style.transform = `scaleX(${progress})`;
        }

        function requestScrollUpdate() {
            if (!scrollTicking) {
                scrollTicking = true;
                requestAnimationFrame(updateScrollProgress);
            }
        }

        window.addEventListener('scroll', requestScrollUpdate, { passive: true });
        window.addEventListener('resize', requestScrollUpdate, { passive: true });
        updateScrollProgress();
    }

    // --- Restrained Hero Background Parallax ---
    // Applies subtle pointer and scroll depth to the hero background video while
    // keeping foreground typography and actions completely static and crisp.
    const heroReel = document.querySelector('.hero-reel');
    const heroVideo = document.querySelector('.hero-video');

    if (heroReel && heroVideo && !prefersReducedMotion) {
        let targetX = 0;
        let targetY = 0;
        let parallaxTicking = false;

        function renderParallax() {
            parallaxTicking = false;
            const scrollOffset = Math.min(window.scrollY * 0.12, 42);
            heroVideo.style.transform = `translate3d(${targetX}px, ${targetY + scrollOffset}px, 0) scale(1.05)`;
        }

        function requestParallaxRender() {
            if (!parallaxTicking) {
                parallaxTicking = true;
                requestAnimationFrame(renderParallax);
            }
        }

        heroReel.addEventListener('pointermove', (event) => {
            const rect = heroReel.getBoundingClientRect();
            const normX = (event.clientX - rect.left) / rect.width - 0.5;
            const normY = (event.clientY - rect.top) / rect.height - 0.5;
            targetX = Math.round(-normX * 14 * 10) / 10;
            targetY = Math.round(-normY * 10 * 10) / 10;
            requestParallaxRender();
        });

        heroReel.addEventListener('pointerleave', () => {
            targetX = 0;
            targetY = 0;
            requestParallaxRender();
        });

        window.addEventListener('scroll', requestParallaxRender, { passive: true });
        renderParallax();
    }

    // --- Silent Hover Video Preview (Delegated) ---
    // Uses event delegation so filtered or dynamically updated cards always respond,
    // and pauses all other card previews to prevent browser media-pipeline contention.
    const CARD_SELECTOR = '.work-card, .project-card';
    const CARD_VIDEO_SELECTOR = '.work-media video, .project-media video';
    let activePreviewCard = null;
    let suppressFocusPreview = false;

    function formatDuration(seconds) {
        if (!Number.isFinite(seconds) || seconds <= 0) return null;
        const mins = Math.floor(seconds / 60);
        const secs = Math.round(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    function initCardVideoElement(card) {
        if (!card.hasAttribute('tabindex')) {
            card.setAttribute('tabindex', '0');
        }

        const video = card.querySelector(CARD_VIDEO_SELECTOR);
        if (!video) return null;

        video.controls = false;
        video.muted = true;
        video.playsInline = true;
        video.loop = true;

        // Safely sync optional metadata badge if present on the card.
        const metaBadge = card.querySelector('.video-meta-badge');
        if (metaBadge && !video.dataset.badgeBound) {
            video.dataset.badgeBound = 'true';
            const syncBadge = () => {
                const formatted = formatDuration(video.duration);
                if (!formatted) return;
                const fps = metaBadge.dataset.fps || '30';
                metaBadge.textContent = `${formatted} · ${fps}FPS`;
            };

            if (video.readyState >= 1) {
                syncBadge();
            } else {
                video.addEventListener('loadedmetadata', syncBadge, { once: true });
            }
        }

        return video;
    }

    document.querySelectorAll(CARD_SELECTOR).forEach(initCardVideoElement);

    function stopCardPreview(card) {
        if (!card) return;
        card.classList.remove('is-previewing');
        const video = card.querySelector(CARD_VIDEO_SELECTOR);
        if (video) {
            video.pause();
            if (video.readyState > 0) {
                video.currentTime = 0;
            }
        }
        if (activePreviewCard === card) {
            activePreviewCard = null;
        }
    }

    function stopAllCardPreviews(exceptCard = null) {
        document.querySelectorAll(CARD_SELECTOR).forEach((card) => {
            if (card !== exceptCard) {
                stopCardPreview(card);
            }
        });
    }

    function startCardPreview(card) {
        if (!card || prefersReducedMotion) return;
        const video = initCardVideoElement(card);
        if (!video) return;

        if (activePreviewCard && activePreviewCard !== card) {
            stopCardPreview(activePreviewCard);
        }

        activePreviewCard = card;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        card.classList.add('is-previewing');

        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
                if (activePreviewCard === card) {
                    card.classList.remove('is-previewing');
                }
            });
        }
    }

    document.addEventListener('mouseover', (event) => {
        const card = event.target.closest(CARD_SELECTOR);
        if (!card || card === activePreviewCard) return;
        startCardPreview(card);
    });

    document.addEventListener('mouseout', (event) => {
        const card = event.target.closest(CARD_SELECTOR);
        if (!card) return;
        if (event.relatedTarget && card.contains(event.relatedTarget)) return;
        stopCardPreview(card);
    });

    document.addEventListener('focusin', (event) => {
        if (suppressFocusPreview) return;
        const card = event.target.closest(CARD_SELECTOR);
        if (!card) return;
        startCardPreview(card);
    });

    document.addEventListener('focusout', (event) => {
        const card = event.target.closest(CARD_SELECTOR);
        if (!card) return;
        if (event.relatedTarget && card.contains(event.relatedTarget)) return;
        stopCardPreview(card);
    });

    // --- Media Lightbox Modal (Delegated & Safe Source Switching) ---
    // Explicitly cancels pending close timers, calls video.load() on every src change,
    // and invokes play() synchronously within the user gesture to avoid stale-state stalls.
    if (document.querySelector(CARD_SELECTOR)) {
        const lightbox = document.createElement('div');
        lightbox.className = 'media-lightbox';
        lightbox.setAttribute('role', 'dialog');
        lightbox.setAttribute('aria-modal', 'true');
        lightbox.setAttribute('aria-label', 'Media preview');
        lightbox.hidden = true;
        lightbox.innerHTML = `
            <div class="media-lightbox-dialog">
                <button type="button" class="media-lightbox-close" aria-label="Close preview">&times;</button>
                <img class="media-lightbox-img" src="" alt="" hidden>
                <video class="media-lightbox-video" controls playsinline loop preload="metadata" hidden></video>
                <p class="media-lightbox-caption"></p>
            </div>
        `;
        document.body.appendChild(lightbox);

        const lightboxImg = lightbox.querySelector('.media-lightbox-img');
        const lightboxVideo = lightbox.querySelector('.media-lightbox-video');
        const lightboxCaption = lightbox.querySelector('.media-lightbox-caption');
        const closeBtn = lightbox.querySelector('.media-lightbox-close');

        let lastTriggerEl = null;
        let closeTimer = null;
        let playbackRequestId = 0;

        function openCardLightbox(card) {
            const cardVideo = card.querySelector(CARD_VIDEO_SELECTOR);
            const cardImg = card.querySelector('.work-media img, .project-media img');
            const titleEl = card.querySelector('.work-title, .project-title');
            const titleText = titleEl ? titleEl.textContent.trim() : '';

            if (!cardVideo && !cardImg) return;

            // Cancel any in-flight close animation so it cannot clear the newly selected video.
            if (closeTimer) {
                clearTimeout(closeTimer);
                closeTimer = null;
            }

            const requestId = ++playbackRequestId;
            lastTriggerEl = card;

            // Pause and reset all inline card previews before opening the modal player.
            stopAllCardPreviews();

            // Reveal the lightbox container before loading/playing so hidden display never blocks play().
            lightbox.hidden = false;

            if (cardVideo) {
                const nextSrc = cardVideo.getAttribute('src') || cardVideo.currentSrc || '';
                if (!nextSrc) return;

                lightboxImg.hidden = true;
                lightboxImg.removeAttribute('src');

                lightboxVideo.pause();
                lightboxVideo.hidden = false;
                lightboxVideo.muted = false;
                lightboxVideo.loop = true;
                lightboxVideo.playsInline = true;
                lightboxVideo.src = nextSrc;
                lightboxVideo.load();
                lightboxCaption.textContent = titleText;

                // Invoke play() inside the user gesture; fall back to muted playback if audio is blocked.
                const playPromise = lightboxVideo.play();
                if (playPromise && typeof playPromise.catch === 'function') {
                    playPromise.catch((err) => {
                        if (requestId !== playbackRequestId) return;
                        if (err && err.name === 'AbortError') return;
                        lightboxVideo.muted = true;
                        lightboxVideo.play().catch(() => {});
                    });
                }
            } else if (cardImg) {
                lightboxVideo.pause();
                lightboxVideo.hidden = true;
                lightboxVideo.removeAttribute('src');
                lightboxVideo.load();

                lightboxImg.hidden = false;
                lightboxImg.src = cardImg.src;
                lightboxImg.alt = cardImg.alt || titleText || 'Preview image';
                lightboxCaption.textContent = titleText || cardImg.alt || '';
            }

            requestAnimationFrame(() => {
                if (requestId !== playbackRequestId) return;
                lightbox.classList.add('is-open');
                closeBtn.focus();
            });
        }

        function closeLightbox() {
            if (lightbox.hidden && !lightbox.classList.contains('is-open')) return;

            ++playbackRequestId;
            if (closeTimer) {
                clearTimeout(closeTimer);
                closeTimer = null;
            }

            lightbox.classList.remove('is-open');
            lightboxVideo.pause();
            if (lightboxVideo.readyState > 0) {
                lightboxVideo.currentTime = 0;
            }

            const finalizeClose = () => {
                closeTimer = null;
                if (lightbox.classList.contains('is-open')) return;

                lightbox.hidden = true;
                lightboxVideo.removeAttribute('src');
                lightboxVideo.load();

                if (lastTriggerEl) {
                    suppressFocusPreview = true;
                    lastTriggerEl.focus();
                    suppressFocusPreview = false;
                }
            };

            if (prefersReducedMotion) {
                finalizeClose();
            } else {
                closeTimer = setTimeout(finalizeClose, 220);
            }
        }

        // Event delegation ensures clicks work reliably after filtering or DOM changes.
        document.addEventListener('click', (event) => {
            const card = event.target.closest(CARD_SELECTOR);
            if (!card) return;
            if (event.target.closest('a, button')) return;
            openCardLightbox(card);
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && lightbox.classList.contains('is-open')) {
                closeLightbox();
                return;
            }

            if (event.key !== 'Enter' && event.key !== ' ') return;
            const card = event.target.closest(CARD_SELECTOR);
            if (!card || event.target !== card) return;
            event.preventDefault();
            openCardLightbox(card);
        });

        closeBtn.addEventListener('click', closeLightbox);
        lightbox.addEventListener('click', (event) => {
            if (event.target === lightbox) {
                closeLightbox();
            }
        });
    }
});
