/* ==========================================================================
   Wish delivery · 星星上许下的心愿，会第一时间在微信里告诉在武汉的他。

   Push channel: Server酱 Turbo (sctapi.ftqq.com). Free tier allows 5 pushes
   per day, which is plenty for one wish every now and then.
   If a push fails (offline / quota / anything), the wish is queued in
   localStorage for a retry and the gentle "copy & send it on WeChat" card is
   shown as a fallback — so the wish never gets lost.
   ========================================================================== */
(() => {
  'use strict';

  const SERVERCHAN_KEY = 'SCT509492TW2B5Ub2znt5S9h6kO8NRM2kS';
  const SERVERCHAN_ENDPOINT = 'https://sctapi.ftqq.com/' + SERVERCHAN_KEY + '.send';
  const SITE_URL = 'https://tao-wer.github.io/pink-christmas-gift/';
  const QUEUE_KEY = 'pinkmas.wish.pending.v1';
  const LAST_KEY = 'pinkmas.wish.last.v1';
  const MAX_ATTEMPTS = 6;
  const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
  const DEDUPE_MS = 60000;
  const REQUEST_TIMEOUT_MS = 8000;

  const $ = (id) => document.getElementById(id);

  let prompt = null;
  let preview = null;
  let note = null;
  let copyBtn = null;
  let lastWish = '';
  let showTimer = 0;
  let hideTimer = 0;
  let flushPromise = null;

  /* ------------------------------ storage ------------------------------ */

  function readQueue() {
    try {
      const parsed = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
      return Array.isArray(parsed)
        ? parsed.filter((item) => item && typeof item.wish === 'string' && item.wish)
        : [];
    } catch (error) {
      return [];
    }
  }

  function writeQueue(queue) {
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-10)));
    } catch (error) {
      // Private mode / full storage: current-visit delivery still works.
    }
  }

  function readLast() {
    try {
      return JSON.parse(localStorage.getItem(LAST_KEY) || 'null');
    } catch (error) {
      return null;
    }
  }

  function writeLast(value) {
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify(value));
    } catch (error) {
      // Dedupe is a nicety, not a requirement.
    }
  }

  /* ------------------------------ wording ------------------------------ */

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

  function formatTime(timestamp) {
    try {
      return new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Shanghai',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date(timestamp));
    } catch (error) {
      return new Date(timestamp).toLocaleString('zh-CN');
    }
  }

  /* ------------------------------ push -------------------------------- */

  async function pushWish(wish, timestamp) {
    const quoted = wish
      .split('\n')
      .map((line) => '> ' + line)
      .join('\n');
    const desp = [
      '**宝宝在圣诞树下许了一个心愿：**',
      '',
      quoted,
      '',
      '—— 来自只为你亮的那棵树 · ' + formatTime(timestamp),
      '',
      '[回到圣诞树](' + SITE_URL + ')',
    ].join('\n');

    try {
      const body = new URLSearchParams({
        title: '宝宝在圣诞树下许了一个心愿 ✦',
        desp,
      });
      const response = await fetch(SERVERCHAN_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          Accept: 'application/json',
        },
        body: body.toString(),
        keepalive: true,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) return false;
      let result = null;
      try {
        result = await response.json();
      } catch (error) {
        return false;
      }
      return Boolean(result && result.code === 0);
    } catch (error) {
      return false;
    }
  }

  function flushQueue() {
    if (flushPromise) return flushPromise;
    const run = (async () => {
      for (let guard = 0; guard < 8; guard += 1) {
        const queue = readQueue();
        const now = Date.now();
        const item = queue.find(
          (entry) =>
            (entry.attempts || 0) < MAX_ATTEMPTS &&
            now - entry.at < MAX_AGE_MS &&
            now - entry.at >= 0
        );
        if (!item) break;

        item.attempts = (item.attempts || 0) + 1;
        writeQueue(queue);

        const ok = await pushWish(item.wish, item.at || now);
        if (!ok) break;
        writeQueue(readQueue().filter((entry) => entry.id !== item.id));
      }
    })();
    // Important: use `.finally` (a microtask) rather than clearing inside the
    // async body. An empty queue resolves synchronously, and clearing inside
    // the body would run *before* this assignment, leaving a stale resolved
    // promise here that would block every later delivery.
    flushPromise = run.finally(() => {
      flushPromise = null;
    });
    return flushPromise;
  }

  async function submitWish(wish) {
    const now = Date.now();
    const queue = readQueue();
    const pendingSame = queue.find((entry) => entry.wish === wish);
    if (pendingSame) {
      // She's re-submitting a wish that is still waiting for delivery: retry it
      // instead of queueing a duplicate, and remind her to copy if it still
      // can't get through.
      await flushQueue();
      if (readQueue().some((entry) => entry.id === pendingSame.id)) schedulePrompt(wish);
      return;
    }
    const last = readLast();
    if (last && last.wish === wish && now - (last.at || 0) < DEDUPE_MS) {
      // Likely a double-tap on the submit button; the first copy already went out.
      return;
    }

    writeLast({ wish, at: now });
    const item = {
      id: now + '-' + Math.random().toString(36).slice(2, 8),
      wish,
      at: now,
      attempts: 0,
    };
    queue.push(item);
    writeQueue(queue);

    await flushQueue();
    // If it could not be delivered (offline, quota, …) fall back to the
    // copy-and-send reminder; the wish stays queued for an automatic retry.
    if (readQueue().some((entry) => entry.id === item.id)) {
      schedulePrompt(wish);
    }
  }

  /* --------------------------- fallback card --------------------------- */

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

  function schedulePrompt(wish) {
    window.clearTimeout(showTimer);
    showTimer = window.setTimeout(() => showPrompt(wish), 900);
  }

  /* ------------------------------- wiring ------------------------------ */

  function bindForm() {
    const form = $('wish-form');
    if (!form || form.dataset.wishShareBound === '1') return;
    form.dataset.wishShareBound = '1';
    form.addEventListener('submit', () => {
      // Read after the page's own submit handler has validated and closed
      // the dialog — an empty wish must not be pushed or prompted.
      window.setTimeout(() => {
        const wish = readWish();
        if (wish) void submitWish(wish);
      }, 0);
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

    // Retry any wish that couldn't be pushed earlier (weak signal, etc.).
    void flushQueue();
    window.addEventListener('online', () => void flushQueue());
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) void flushQueue();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
