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
    // Applies subtle pointer and scroll depth to the hero background video while keeping foreground typography and actions completely static and crisp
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

    // --- Silent Hover Video Preview & Metadata Badge ---
    function formatDuration(seconds) {
        if (!Number.isFinite(seconds) || seconds <= 0) return null;
        const mins = Math.floor(seconds / 60);
        const secs = Math.round(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    const previewCards = Array.from(document.querySelectorAll('.work-card, .project-card'));

    previewCards.forEach((card) => {
        const video = card.querySelector('.work-media video, .project-media video');
        if (!video) return;

        video.controls = false;
        video.muted = true;
        video.playsInline = true;
        video.loop = true;

        const mediaWrap = video.parentElement;

        function syncDurationBadge() {
            if (!metaBadge) return;
            const formatted = formatDuration(video.duration);
            if (!formatted) return;
        }

        if (video.readyState >= 1) {
            syncDurationBadge();
        } else {
            video.addEventListener('loadedmetadata', syncDurationBadge, { once: true });
        }

        function startPreview() {
            if (prefersReducedMotion) return;
            video.muted = true;
            video.loop = true;
            card.classList.add('is-previewing');
            const playPromise = video.play();
            if (playPromise && typeof playPromise.catch === 'function') {
                playPromise.catch(() => {
                    card.classList.remove('is-previewing');
                });
            }
        }

        function stopPreview() {
            card.classList.remove('is-previewing');
            video.pause();
            if (video.readyState > 0) {
                video.currentTime = 0;
            }
        }

        card.addEventListener('mouseenter', startPreview);
        card.addEventListener('mouseleave', stopPreview);
        card.addEventListener('focusin', startPreview);
        card.addEventListener('focusout', (event) => {
            if (!card.contains(event.relatedTarget)) {
                stopPreview();
            }
        });
    });

    // --- Media Lightbox Modal (Images & Full Video Controls) ---
    // Opens on card click (ignoring inner anchor/button clicks) so video cards
    // show full playback controls only inside the modal rather than inline.
    const interactiveCards = Array.from(document.querySelectorAll('.work-card, .project-card'));
    if (interactiveCards.length > 0) {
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
                <video class="media-lightbox-video" controls playsinline loop hidden></video>
                <p class="media-lightbox-caption"></p>
            </div>
        `;
        document.body.appendChild(lightbox);

        const lightboxImg = lightbox.querySelector('.media-lightbox-img');
        const lightboxVideo = lightbox.querySelector('.media-lightbox-video');
        const lightboxCaption = lightbox.querySelector('.media-lightbox-caption');
        const closeBtn = lightbox.querySelector('.media-lightbox-close');
        let lastTriggerEl = null;

        function openCardLightbox(card) {
            const cardVideo = card.querySelector('.work-media video, .project-media video');
            const cardImg = card.querySelector('.work-media img, .project-media img');
            const titleEl = card.querySelector('.work-title, .project-title');
            const titleText = titleEl ? titleEl.textContent.trim() : '';

            lastTriggerEl = card;

            if (cardVideo) {
                // Pause inline hover preview before launching
                cardVideo.pause();
                card.classList.remove('is-previewing');

                lightboxImg.hidden = true;
                lightboxImg.removeAttribute('src');

                lightboxVideo.hidden = false;
                lightboxVideo.src = cardVideo.currentSrc || cardVideo.getAttribute('src') || '';
                lightboxVideo.currentTime = 0;
                lightboxCaption.textContent = titleText;
            } else if (cardImg) {
                lightboxVideo.pause();
                lightboxVideo.hidden = true;
                lightboxVideo.removeAttribute('src');

                lightboxImg.hidden = false;
                lightboxImg.src = cardImg.src;
                lightboxImg.alt = cardImg.alt || titleText || 'Preview image';
                lightboxCaption.textContent = titleText || cardImg.alt || '';
            } else {
                return;
            }

            lightbox.hidden = false;
            requestAnimationFrame(() => {
                lightbox.classList.add('is-open');
                if (cardVideo) {
                    lightboxVideo.play().catch(() => {});
                }
                closeBtn.focus();
            });
        }

        function closeLightbox() {
            lightbox.classList.remove('is-open');
            lightboxVideo.pause();

            const restore = () => {
                lightbox.hidden = true;
                lightboxVideo.removeAttribute('src');
                lightboxVideo.load();
                if (lastTriggerEl) lastTriggerEl.focus();
            };

            if (prefersReducedMotion) {
                restore();
            } else {
                setTimeout(restore, 220);
            }
        }

        interactiveCards.forEach((card) => {
            if (!card.hasAttribute('tabindex')) {
                card.setAttribute('tabindex', '0');
            }

            card.addEventListener('click', (event) => {
                if (event.target.closest('a, button')) return;
                openCardLightbox(card);
            });

            card.addEventListener('keydown', (event) => {
                if (event.target !== card) return;
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openCardLightbox(card);
                }
            });
        });

        closeBtn.addEventListener('click', closeLightbox);
        lightbox.addEventListener('click', (event) => {
            if (event.target === lightbox) {
                closeLightbox();
            }
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && lightbox.classList.contains('is-open')) {
                closeLightbox();
            }
        });
    }
});
