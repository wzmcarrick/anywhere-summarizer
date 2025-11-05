// content.js — inject a draggable side panel and handle messages

(function () {
  // Create panel root once
  let panelRoot = null;
  let shadow = null;

  function ensurePanel() {
    if (panelRoot) return { panelRoot, shadow };
    panelRoot = document.createElement('div');
    panelRoot.id = 'as-panel-root';
    panelRoot.style.all = 'initial';
    panelRoot.style.position = 'fixed';
    panelRoot.style.top = '80px';
    panelRoot.style.right = '24px';
    panelRoot.style.zIndex = 2147483647; // max
    panelRoot.style.width = '380px';
    panelRoot.style.boxShadow = '0 10px 30px rgba(0,0,0,.2)';
    panelRoot.style.borderRadius = '14px';
    panelRoot.style.overflow = 'hidden';
    panelRoot.style.fontFamily = 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial';
    panelRoot.style.display = 'none';

    shadow = panelRoot.attachShadow({ mode: 'open' });

    const container = document.createElement('div');
    container.className = 'as-container';
    container.innerHTML = `
      <link rel="stylesheet" href="${chrome.runtime.getURL('styles.css')}">
      <div class="as-header" id="as-header">
        <div class="as-title">Anywhere Summarizer</div>
        <div class="as-actions">
          <button id="as-copy" title="Copy">Copy</button>
          <button id="as-close" title="Close">×</button>
        </div>
      </div>
      <div class="as-body" id="as-body"><div class="as-empty">Ready.</div></div>
      <div class="as-footer">
        <span id="as-meta"></span>
      </div>
    `;

    shadow.appendChild(container);
    document.documentElement.appendChild(panelRoot);

    // Drag support
    const header = shadow.getElementById('as-header');
    let drag = false, sx = 0, sy = 0, ix = 0, iy = 0;
    header.addEventListener('mousedown', e => {
      drag = true; sx = e.clientX; sy = e.clientY; const rect = panelRoot.getBoundingClientRect(); ix = rect.right; iy = rect.top;
      e.preventDefault();
    });
    window.addEventListener('mousemove', e => {
      if (!drag) return; const dx = e.clientX - sx; const dy = e.clientY - sy; panelRoot.style.top = (iy + dy) + 'px'; panelRoot.style.right = (window.innerWidth - ix - dx) + 'px';
    });
    window.addEventListener('mouseup', () => drag = false);

    // Buttons
    shadow.getElementById('as-close').onclick = () => { panelRoot.style.display = 'none'; };
    shadow.getElementById('as-copy').onclick = async () => {
      const text = shadow.getElementById('as-body').innerText; await navigator.clipboard.writeText(text);
      shadow.getElementById('as-meta').textContent = 'Copied to clipboard';
      setTimeout(() => shadow.getElementById('as-meta').textContent = '', 1500);
    };

    return { panelRoot, shadow };
  }

  function showLoading() {
    const { panelRoot, shadow } = ensurePanel();
    panelRoot.style.display = 'block';
    const body = shadow.getElementById('as-body');
    body.innerHTML = '<div class="as-loading">Loading…</div>';
  }

  function showResult({ ok, result, error, input, mode, targetLanguage }) {
    const { panelRoot, shadow } = ensurePanel();
    panelRoot.style.display = 'block';

    const meta = shadow.getElementById('as-meta');
    meta.textContent = ok ? `${mode} • ${new Date().toLocaleTimeString()}` : `Error`;

    const body = shadow.getElementById('as-body');
    if (ok) {
      body.innerHTML = markdownToHtml(result);
    } else {
      body.innerHTML = `<div class="as-error">${escapeHtml(error)}</div>`;
    }
  }

  function markdownToHtml(md) {
    // minimal markdown → HTML (bold, italics, bullets, code, paragraphs)
    let html = escapeHtml(md)
      .replace(/^### (.*)$/gm, '<h3>$1</h3>')
      .replace(/^## (.*)$/gm, '<h2>$1</h2>')
      .replace(/^# (.*)$/gm, '<h1>$1</h1>')
      .replace(/^\*\s+(.*)$/gm, '<li>$1</li>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\n\n/g, '</p><p>');
    if (/<li>/.test(html)) html = `<ul>${html}</ul>`;
    return `<div class="as-markdown"><p>${html}</p></div>`;
  }

  function escapeHtml(s) {
    return s.replace(/[&<>\"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));
  }

  // Listen for results
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === 'AS_SHOW_RESULT') {
      showResult(msg.payload);
    }
    if (msg?.type === 'AS_SHOW_LOADING') {
      showLoading();
    }
  });

  // Provide selected text to background (for keyboard command path)
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === 'AS_GET_SELECTION') {
      const sel = window.getSelection?.()?.toString?.() || '';
      if (!sel.trim()) return;
      showLoading();
      chrome.runtime.sendMessage({ type: 'AS_SELECTION_TEXT', text: sel, mode: 'summarize' });
    }
  });
})();
