/* ==========================================================================
   Wish delivery · 星星上许下的心愿，会悄悄发到在武汉的他手里。

   Uses FormSubmit's AJAX endpoint (no account, no backend). The first ever
   request triggers a one-time activation email to the inbox below; after that
   link is clicked, every wish submitted here arrives as an email.

   Failed sends are queued in localStorage and retried on the next visit or
   when the phone comes back online, so a weak signal doesn't lose the wish.
   ========================================================================== */
(() => {
  'use strict';

  const ENDPOINT = 'https://formsubmit.co/ajax/2558872528@qq.com';
  const QUEUE_KEY = 'pinkmas.wish.mail.v1';
  const LAST_KEY = 'pinkmas.wish.mail.last.v1';
  const MAX_ATTEMPTS = 8;
  const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
  const DEDUPE_MS = 15000;
  const REQUEST_TIMEOUT_MS = 20000;

  let flushing = false;

  function readQueue() {
    try {
      const parsed = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item.wish === 'string') : [];
    } catch (error) {
      return [];
    }
  }

  function writeQueue(queue) {
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-12)));
    } catch (error) {
      // Private mode / full storage: delivery still works for the current visit.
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
      // Ignore — dedupe is a nicety, not a requirement.
    }
  }

  function formatTime(timestamp) {
    try {
      return new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Shanghai',
        year: 'numeric',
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

  async function postWish(wish, timestamp) {
    const payload = {
      _subject: '宝宝在圣诞树下许了一个心愿 ✦',
      _template: 'table',
      _captcha: 'false',
      '宝宝的心愿': wish,
      '许愿时间': formatTime(timestamp),
      '来自': '粉色圣诞树 · 心愿星',
    };

    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
        keepalive: true,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) return false;
      let result = null;
      try {
        result = await response.json();
      } catch (error) {
        // Some responses are plain text; HTTP 2xx still means accepted.
      }
      if (result && (result.success === false || result.success === 'false')) return false;
      return true;
    } catch (error) {
      return false;
    }
  }

  async function flushQueue() {
    if (flushing) return;
    flushing = true;
    try {
      for (let guard = 0; guard < 12; guard += 1) {
        const queue = readQueue();
        const now = Date.now();
        const item = queue.find(
          (entry) => (entry.attempts || 0) < MAX_ATTEMPTS && now - entry.at < MAX_AGE_MS && now - entry.at >= 0
        );
        if (!item) break;

        item.attempts = (item.attempts || 0) + 1;
        writeQueue(queue);

        const ok = await postWish(item.wish, item.at || now);
        if (!ok) break;
        writeQueue(readQueue().filter((entry) => entry.id !== item.id));
      }
    } finally {
      flushing = false;
    }
  }

  function enqueueWish(wish) {
    const now = Date.now();
    const last = readLast();
    if (last && last.wish === wish && now - (last.at || 0) < DEDUPE_MS) return;
    const queue = readQueue();
    if (queue.some((entry) => entry.wish === wish && now - (entry.at || 0) < DEDUPE_MS)) return;

    writeLast({ wish, at: now });
    queue.push({
      id: now + '-' + Math.random().toString(36).slice(2, 8),
      wish,
      at: now,
      attempts: 0,
    });
    writeQueue(queue);
    void flushQueue();
  }

  function bindWishForm() {
    const form = document.getElementById('wish-form');
    const input = document.getElementById('wish-input');
    if (!form || !input || form.dataset.wishNotifyBound === '1') return;
    form.dataset.wishNotifyBound = '1';

    form.addEventListener('submit', () => {
      // Let the page's own validation/submit handler run first; an empty wish
      // stays in the dialog and must not be emailed.
      window.setTimeout(() => {
        const wish = String(input.value || '')
          .replace(/\r\n?/g, '\n')
          .replace(/[ \t]+\n/g, '\n')
          .trim()
          .slice(0, 200);
        if (wish) enqueueWish(wish);
      }, 0);
    });
  }

  function start() {
    bindWishForm();
    void flushQueue();
    window.addEventListener('online', () => void flushQueue());
    // In case the page was restored from the bfcache and a submit happened
    // while offline, a visibility change is a cheap moment to retry too.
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
