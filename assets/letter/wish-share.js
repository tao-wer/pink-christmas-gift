/* ==========================================================================
   Wish reminder · 心愿交给星星后，轻轻提醒她复制下来，发给在武汉的他。
   No network, no email service: just a gentle prompt + one-tap copy.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);

  let prompt = null;
  let preview = null;
  let note = null;
  let copyBtn = null;
  let lastWish = '';
  let showTimer = 0;
  let hideTimer = 0;

  function readWish() {
    const input = $('wish-input');
    if (!input) return '';
    return String(input.value || '')
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .trim()
      .slice(0, 200);
  }

  function shareText(wish) {
    return '我在圣诞树下许了一个心愿 ✦\n\n“' + wish + '”\n\n—— 来自只为你亮的那棵树';
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      // Fall through to the selection-based copy below.
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '0';
      area.style.left = '-9999px';
      area.style.fontSize = '16px';
      document.body.appendChild(area);
      area.focus({ preventScroll: true });
      area.select();
      area.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  function hidePrompt() {
    if (!prompt || prompt.hidden) return;
    window.clearTimeout(hideTimer);
    prompt.classList.remove('is-visible');
    hideTimer = window.setTimeout(() => {
      if (!prompt.classList.contains('is-visible')) {
        prompt.hidden = true;
        const star = document.querySelector('#wish-star-layer .wish-star');
        if (star && typeof star.focus === 'function') star.focus({ preventScroll: true });
      }
    }, 380);
  }

  function showPrompt(wish) {
    if (!prompt || !wish) return;
    lastWish = wish;
    preview.textContent = '“' + wish + '”';
    note.hidden = true;
    note.textContent = '';
    note.classList.remove('is-ok');
    copyBtn.disabled = false;
    copyBtn.textContent = '复制愿望';
    prompt.hidden = false;
    requestAnimationFrame(() => prompt.classList.add('is-visible'));
    window.setTimeout(() => {
      if (prompt && prompt.classList.contains('is-visible')) copyBtn.focus({ preventScroll: true });
    }, 300);
  }

  function schedulePrompt() {
    window.clearTimeout(showTimer);
    const wish = readWish();
    if (!wish) return;
    showTimer = window.setTimeout(() => showPrompt(wish), 1000);
  }

  function bindForm() {
    const form = $('wish-form');
    if (!form || form.dataset.wishShareBound === '1') return;
    form.dataset.wishShareBound = '1';
    form.addEventListener('submit', () => {
      // Read after the page's own submit handler has validated and closed
      // the dialog — an empty wish must not trigger the reminder.
      window.setTimeout(schedulePrompt, 0);
    });
  }

  function start() {
    prompt = $('wish-share');
    preview = $('wish-share-wish');
    note = $('wish-share-note');
    copyBtn = $('wish-share-copy');
    if (!prompt || !preview || !note || !copyBtn) return;

    bindForm();

    copyBtn.addEventListener('click', async () => {
      if (!lastWish) return;
      const ok = await copyText(shareText(lastWish));
      if (ok) {
        copyBtn.textContent = '已复制 ✓ 去微信发给他';
        note.textContent = '已经复制好啦。现在去微信里，长按输入框粘贴，发给在武汉的我吧。';
        note.hidden = false;
        note.classList.add('is-ok');
      } else {
        note.textContent = '没能自动复制。长按上面的愿望文字，手动复制一下吧。';
        note.hidden = false;
        note.classList.remove('is-ok');
      }
    });

    const dismiss = $('wish-share-dismiss');
    const close = $('wish-share-close');
    if (dismiss) dismiss.addEventListener('click', hidePrompt);
    if (close) close.addEventListener('click', hidePrompt);

    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && prompt && !prompt.hidden && !document.querySelector('dialog[open]')) {
        event.stopPropagation();
        hidePrompt();
      }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
