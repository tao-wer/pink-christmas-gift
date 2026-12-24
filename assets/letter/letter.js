/* ==========================================================================
   The letter — 1058 words of love, rolling slowly through a snowy night.
   Runs alongside the original pink-christmas bundle; does not touch the 3D tree.
   ========================================================================== */
(() => {
  'use strict';

  const LETTER = {
    kicker: 'A LETTER FOR YOU',
    title: '致最爱的宝宝',
    body: [
      '宝宝，圣诞快乐。\n其实有好多话，平时我都没有一次性跟你说清楚，大多都是零零碎碎藏在日常聊天里。很多时候我都怕一次性说太多，让你觉得有压力，所以不少心里话就悄悄收在了心里。趁着今天圣诞节，我想安安静静把我心里想对你说的话，好好讲给你听。',
      '我们现在隔着一段距离，我在武汉，你在十堰，没办法像别的情侣那样随时见面，一起出门逛街、一起吃甜甜的甜品。很多时候我都会很想你，会忍不住想要听听你的声音、看看你的样子。但我一直记得要尊重你的想法，我从来不想勉强你做任何你不愿意的事情。我想要的从来不是几张照片、几段语音，我喜欢的是你这个人，是你的性格、你的想法，是和你聊天的时候，我心里那种踏实又开心的感觉。我只想顺着你觉得舒服的节奏，慢慢和你相处。',
      '平时我总是不自觉地惦记着你。我记得你留着齐腰的长发，知道你学校里吹风机不方便，吹头发特别麻烦，总担心你湿着头发会不舒服；我记得你画画、写字久了手会疼，压力大的时候容易掉头发，我会悄悄留意适合你的东西，想着能不能帮你少一点难受。我会想着给你点草莓、奶茶，准备小小的礼物，不是为了完成什么任务，只是单纯希望，在你平平淡淡的日子里，可以感受到有人一直在惦记你。我不想给你突如其来的负担，只希望这些小小的惊喜，能偶尔让你觉得温暖一点。',
      '我也清楚，你有自己要忙的事情，有属于你的目标，学习有时候很累，也会有心情不好、烦躁不想说话的时候。之前我偶尔也会慌张，看见你不开心，不知道该怎么好好安抚你。慢慢我也懂了，你不需要别人急着讲道理，不需要空洞敷衍的安慰，你只是希望难过的时候，有人愿意陪着你。我不想在你情绪低落的时候丢下你，我愿意安安静静陪着你，接住你的坏情绪，耐心陪着你慢慢缓过来。',
      '我对你的喜欢，不是圣诞节一时兴起的冲动，也不是短暂新鲜感带来的热闹。是一天天聊天、慢慢了解彼此之后，一点点沉淀下来的心意。我也在为我自己的目标好好努力，刷题、看书，认真走好我自己的路。我希望我们两个人，可以各自好好生活，一起慢慢变好。我不想随便画很远很大的大饼，不和你说那些不切实际的承诺。我只是心里悄悄期待，我们可以稳稳地往前走，互相包容，互相体谅。以后如果有机会，我想到你的城市去见你，亲眼看看你，好好抱一抱你。',
      '圣诞有好多好多愿望，别人许愿想要礼物，想要惊喜，而我心里最珍贵的心愿，就是可以一直和你这样走下去。异地很难，会有熬不住的想念，也会有很多无可奈何，但是我不怕这些距离。我会一直好好对你，耐心对待你，尊重你所有的选择。',
      '这些只是我藏了很久，想对你说的心里话，我只是想讲给你听听。'
    ].join('\n\n'),
    sign: '—— 在武汉想你的我  ♡',
    // These lines get a rose-gold highlight and a short pause at centre stage.
    highlights: [
      '我喜欢的是你这个人',
      '我愿意安安静静陪着你',
      '我想到你的城市去见你',
      '就是可以一直和你这样走下去'
    ]
  };

  const $ = (id) => document.getElementById(id);
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let dialog, mask, contentEl, bodyEl, titleEl, kickerEl, signEl, hintEl, progressEl, pauseBtn, readTipEl, appEl;
  let raf = 0;
  let lastNow = 0;
  let y0 = 0;
  let y1 = 0;

  const scroll = {
    p: 0,
    durationSeconds: 79,
    paused: false,
    done: false,
    dwellRemain: 0,
    activeDwell: null,
    pauses: []
  };

  let tipShown = false;
  let tipHideTimer = 0;

  function cancelScroll() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastNow = 0;
  }

  function clearDwell() {
    if (scroll.activeDwell && scroll.activeDwell.el) {
      scroll.activeDwell.el.classList.remove('is-dwelling');
    }
    scroll.activeDwell = null;
    scroll.dwellRemain = 0;
  }

  /** Build the body text without changing a single character. */
  function renderBodyWithHighlights() {
    const text = LETTER.body || '';
    const marks = (LETTER.highlights || []).filter(Boolean);
    // Longest first so overlapping phrases can't starve a longer one.
    marks.sort((a, b) => b.length - a.length);
    const nodes = [];
    let rest = text;
    while (rest) {
      let bestIndex = -1;
      let bestPhrase = '';
      for (const phrase of marks) {
        const idx = rest.indexOf(phrase);
        if (idx >= 0 && (bestIndex < 0 || idx < bestIndex || (idx === bestIndex && phrase.length > bestPhrase.length))) {
          bestIndex = idx;
          bestPhrase = phrase;
        }
      }
      if (bestIndex < 0) {
        nodes.push(document.createTextNode(rest));
        break;
      }
      if (bestIndex > 0) nodes.push(document.createTextNode(rest.slice(0, bestIndex)));
      const span = document.createElement('span');
      span.className = 'letter-highlight';
      span.textContent = bestPhrase;
      nodes.push(span);
      rest = rest.slice(bestIndex + bestPhrase.length);
    }
    bodyEl.replaceChildren(...nodes);
  }

  function renderLetter() {
    kickerEl.textContent = LETTER.kicker || '';
    titleEl.textContent = LETTER.title || '';
    renderBodyWithHighlights();
    signEl.textContent = LETTER.sign || '';
  }

  function setTransformFromP(p) {
    const y = y0 + (y1 - y0) * p;
    contentEl.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,0)';
    progressEl.style.width = (p * 100).toFixed(1) + '%';
  }

  function resetToolsForPlaying() {
    if (pauseBtn) {
      pauseBtn.hidden = false;
      pauseBtn.textContent = '暂停';
    }
    hintEl.classList.remove('is-show');
    hintEl.textContent = '信在慢慢往上走 · 想重看就点「再读一遍」';
  }

  function restartScroll() {
    if (!dialog || !dialog.open) return;
    cancelScroll();
    clearDwell();
    const reduced = reduceQuery.matches;
    dialog.classList.toggle('is-static', reduced);
    renderLetter();
    mask.scrollTop = 0;

    // Make sure the body still matches the original character for character.
    // (renderBodyWithHighlights only wraps spans; textContent is unchanged.)

    scroll.paused = false;
    scroll.done = false;
    scroll.pauses = [];

    if (reduced) {
      contentEl.style.transform = 'none';
      progressEl.style.width = '100%';
      hintEl.textContent = '';
      if (pauseBtn) pauseBtn.hidden = true;
      return;
    }

    contentEl.style.transform = 'none';
    const frame = mask.clientHeight;
    const contentHeight = contentEl.scrollHeight;
    y0 = frame;
    y1 = -(contentHeight + 48);
    const scrollerTop = contentEl.getBoundingClientRect().top;

    // Work out when each highlighted line reaches the centre of the reading window.
    const candidates = [];
    for (const el of bodyEl.querySelectorAll('.letter-highlight')) {
      const r = el.getBoundingClientRect();
      const center = r.top + r.height / 2 - scrollerTop;
      const p = (frame / 2 - center - y0) / (y1 - y0);
      if (p > 0.035 && p < 0.95 && candidates.every((q) => Math.abs(q.p - p) > 0.03)) {
        candidates.push({ p, el, seconds: 1.8, done: false });
      }
    }
    candidates.sort((a, b) => a.p - b.p);

    scroll.pauses = candidates;
    scroll.p = 0;
    scroll.durationSeconds = Math.max(26, Math.min(160, Array.from(LETTER.body || '').length * 0.075));
    resetToolsForPlaying();
    setTransformFromP(0);
    raf = requestAnimationFrame(stepScroll);
  }

  function finishScroll() {
    scroll.done = true;
    scroll.p = 1;
    scroll.dwellRemain = 0;
    raf = 0;
    setTransformFromP(1);
    hintEl.textContent = '读完了 · 把这封信好好收进心里';
    hintEl.classList.add('is-show');
    if (pauseBtn) pauseBtn.hidden = true;
    clearDwell();
  }

  function stepScroll(now) {
    if (!dialog || !dialog.open || scroll.paused) return;
    if (!lastNow) lastNow = now;
    let dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;

    if (scroll.dwellRemain > 0) {
      scroll.dwellRemain -= dt;
      if (scroll.dwellRemain > 0) {
        raf = requestAnimationFrame(stepScroll);
        return;
      }
      clearDwell();
      dt = 0;
    }

    let next = scroll.p + dt / scroll.durationSeconds;
    const pause = scroll.pauses.find((q) => !q.done && q.p > scroll.p && q.p <= next);
    if (pause) {
      next = pause.p;
      pause.done = true;
      scroll.activeDwell = pause;
      scroll.dwellRemain = pause.seconds;
      pause.el.classList.add('is-dwelling');
    }
    scroll.p = Math.min(1, next);
    setTransformFromP(scroll.p);

    if (scroll.p >= 1 && scroll.dwellRemain <= 0) {
      finishScroll();
      return;
    }
    raf = requestAnimationFrame(stepScroll);
  }

  function togglePause() {
    if (!dialog || !dialog.open || reduceQuery.matches) return;
    if (scroll.done) {
      restartScroll();
      return;
    }
    if (scroll.paused) {
      scroll.paused = false;
      lastNow = 0;
      pauseBtn.textContent = '暂停';
      hintEl.classList.remove('is-show');
      raf = requestAnimationFrame(stepScroll);
    } else {
      scroll.paused = true;
      cancelScroll();
      pauseBtn.textContent = '继续';
      hintEl.textContent = '已暂停 · 慢慢看，不着急';
      hintEl.classList.add('is-show');
    }
  }

  function closeLetter() {
    if (dialog && dialog.open) dialog.close();
  }

  function hideReadTip() {
    window.clearTimeout(tipHideTimer);
    if (!readTipEl) return;
    readTipEl.classList.remove('is-visible');
    window.setTimeout(() => {
      if (!readTipEl.classList.contains('is-visible')) readTipEl.hidden = true;
    }, 420);
  }

  function positionReadTip() {
    if (!readTipEl || readTipEl.hidden) return;
    const button = $('open-letter-btn');
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const tipWidth = readTipEl.offsetWidth;
    const margin = 12;
    const left = Math.max(margin, Math.min(rect.left + rect.width / 2 - tipWidth / 2, window.innerWidth - tipWidth - margin));
    readTipEl.style.left = left + 'px';
    readTipEl.style.top = rect.bottom + 12 + 'px';
    readTipEl.style.right = 'auto';
    readTipEl.style.setProperty('--arrow-x', (rect.left + rect.width / 2 - left).toFixed(1) + 'px');
  }

  function showReadTip() {
    if (!readTipEl || tipShown) return;
    tipShown = true;
    readTipEl.hidden = false;
    positionReadTip();
    requestAnimationFrame(() => readTipEl.classList.add('is-visible'));
    window.clearTimeout(tipHideTimer);
    tipHideTimer = window.setTimeout(hideReadTip, 9500);
  }

  function openLetterDialog() {
    if (!dialog || dialog.open) return;
    hideReadTip();
    dialog.showModal();
    // Wait for the dialog to be laid out before measuring the reading window.
    requestAnimationFrame(() => requestAnimationFrame(restartScroll));
  }

  function start() {
    dialog = $('letter-scroll-dialog');
    if (!dialog) return;
    mask = $('letter-scroll-mask');
    contentEl = $('letter-scroll-content');
    bodyEl = $('letter-scroll-body');
    titleEl = $('letter-scroll-title');
    kickerEl = $('letter-scroll-kicker');
    signEl = $('letter-scroll-sign');
    hintEl = $('letter-scroll-hint');
    progressEl = $('letter-scroll-progress');
    pauseBtn = $('letter-scroll-pause');
    readTipEl = $('read-letter-tip');
    appEl = $('app');

    renderLetter();

    const openBtn = $('open-letter-btn');
    const closeBtn = $('letter-scroll-close');
    const doneBtn = $('letter-scroll-done');
    const againBtn = $('letter-scroll-again');

    if (openBtn) openBtn.addEventListener('click', openLetterDialog);
    if (readTipEl) readTipEl.addEventListener('click', openLetterDialog);
    if (closeBtn) closeBtn.addEventListener('click', closeLetter);
    if (doneBtn) doneBtn.addEventListener('click', closeLetter);
    if (pauseBtn) pauseBtn.addEventListener('click', togglePause);
    if (againBtn) {
      againBtn.addEventListener('click', () => {
        if (reduceQuery.matches) mask.scrollTop = 0;
        else restartScroll();
      });
    }

    dialog.addEventListener('close', () => {
      cancelScroll();
      clearDwell();
      dialog.classList.remove('is-static');
      contentEl.style.transform = 'none';
      if (progressEl) progressEl.style.width = '0%';
      scroll.paused = false;
      scroll.done = false;
    });

    // If the reader taps the dim area behind the letter card, treat it like closing.
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeLetter();
    });

    // Keep the underlying tree and its keyboard shortcuts out of the way while reading.
    window.addEventListener('keydown', (event) => {
      if (!dialog.open) return;
      if (event.key === 'Tab' || event.key === 'Escape') return;
      const target = event.target;
      const onButton = target && target.closest && target.closest('button, a');
      if (onButton && (event.key === 'Enter' || event.key === ' ')) return;
      event.stopImmediatePropagation();
    }, true);

    window.addEventListener('wheel', (event) => {
      if (dialog.open) event.stopImmediatePropagation();
    }, { capture: true, passive: true });
    window.addEventListener('resize', () => {
      if (readTipEl && readTipEl.classList.contains('is-visible')) positionReadTip();
    }, { passive: true });

    const onMotionChange = () => {
      if (dialog.open) restartScroll();
    };
    if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', onMotionChange);
    else if (reduceQuery.addListener) reduceQuery.addListener(onMotionChange);

    // First time the tree opens, point gently at the letter button.
    if (appEl) {
      if (appEl.getAttribute('data-entered') === 'true') {
        window.setTimeout(showReadTip, 800);
      } else {
        const observer = new MutationObserver(() => {
          if (appEl.getAttribute('data-entered') === 'true') {
            observer.disconnect();
            window.setTimeout(showReadTip, 900);
          }
        });
        observer.observe(appEl, { attributes: true, attributeFilter: ['data-entered'] });
      }
    }

    // #letter opens the letter directly (handy for previewing).
    if (location.hash === '#letter') {
      window.setTimeout(openLetterDialog, 280);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
