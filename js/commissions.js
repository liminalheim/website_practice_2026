document.addEventListener('DOMContentLoaded', () => {
    const copyBtn = document.getElementById('copyDiscordBtn');
    const handleEl = document.getElementById('discordHandle');

    if (!copyBtn || !handleEl) return;

    // --- Toast Notification Setup ---
    // Creates a polite aria-live toast so copy feedback is non-intrusive
    // and resets cleanly when the user clicks repeatedly.
    const toast = document.createElement('div');
    toast.className = 'copy-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);

    let buttonResetTimer;
    let toastHideTimer;

    function showToast(message) {
        clearTimeout(toastHideTimer);
        toast.textContent = message;
        toast.classList.add('is-visible');

        toastHideTimer = setTimeout(() => {
            toast.classList.remove('is-visible');
        }, 2000);
    }

    // --- Clipboard Copy with Fallback ---
    // Uses the modern Clipboard API on secure origins and falls back to a
    // temporary textarea selection when opened via file:// or non-HTTPS hosts.
    async function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return;
        }

        const tempInput = document.createElement('textarea');
        tempInput.value = text;
        tempInput.setAttribute('readonly', '');
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        const copied = document.execCommand('copy');
        document.body.removeChild(tempInput);

        if (!copied) {
            throw new Error('Fallback copy command failed');
        }
    }

    copyBtn.addEventListener('click', async () => {
        const handle = handleEl.textContent.trim();
        clearTimeout(buttonResetTimer);

        try {
            await copyText(handle);
            copyBtn.textContent = 'Copied!';
            showToast(`Copied Discord handle: ${handle}`);
        } catch (err) {
            copyBtn.textContent = 'Failed';
            showToast('Copy failed — please select and copy manually.');
        }

        buttonResetTimer = setTimeout(() => {
            copyBtn.textContent = 'Copy';
        }, 1600);
    });
});
