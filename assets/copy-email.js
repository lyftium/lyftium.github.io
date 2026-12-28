/* 1-click email copy button for the #contact panel. */
(() => {
  document.querySelectorAll('[data-copy-email]').forEach((btn) => {
    const email = btn.dataset.copyEmail;
    const defaultLabel = btn.dataset.labelCopy || btn.textContent;
    const copiedLabel = btn.dataset.labelCopied || 'Copied ✓';
    let timer = null;

    function showCopied() {
      btn.dataset.copied = 'true';
      btn.textContent = copiedLabel;
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.dataset.copied = 'false';
        btn.textContent = defaultLabel;
      }, 2000);
    }

    function fallbackCopy() {
      const ta = document.createElement('textarea');
      ta.value = email;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch (_) {}
      document.body.removeChild(ta);
      showCopied();
    }

    btn.addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(showCopied).catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
    });
  });
})();
