(function () {
  'use strict';

  var isDemo = false;
  try {
    isDemo = new URLSearchParams(window.location.search).get('demo') === '1';
  } catch (e) {}
  if (!isDemo) return;

  function lockDemoInputs() {
    document.querySelectorAll('input, textarea').forEach(function (el) {
      el.readOnly = true;
      el.setAttribute('inputmode', 'none');
      el.tabIndex = -1;
    });
  }
  lockDemoInputs();
  if (window.MutationObserver) {
    new MutationObserver(lockDemoInputs).observe(document.documentElement, { childList: true, subtree: true });
  }

  // Keep demo audio completely silent
  var origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    this.muted = true;
    return origPlay.apply(this, arguments).catch(function () {});
  };

  // Inject crisp animated SVG cursor
  var style = document.createElement('style');
  style.textContent =
    'html, body { overflow: hidden !important; }' +
    '#demoCursor { position: fixed; left: 520px; top: 320px; width: 22px; height: 22px; z-index: 999999; pointer-events: none; ' +
    'transition: left 0.42s cubic-bezier(0.22, 1, 0.36, 1), top 0.42s cubic-bezier(0.22, 1, 0.36, 1), transform 0.12s ease; ' +
    'filter: drop-shadow(0 2px 4px rgba(0,0,0,0.45)); }' +
    '#demoCursor.clicking { transform: scale(0.84); }' +
    '@media (prefers-reduced-motion: reduce) { #demoCursor { display: none; } }';
  document.head.appendChild(style);

  var cursor = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  cursor.id = 'demoCursor';
  cursor.setAttribute('viewBox', '0 0 24 24');
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML =
    '<path d="M5 3l14 9-6.5 1.8L10 20z" fill="#ffffff" stroke="#111113" stroke-width="1.8" stroke-linejoin="round"/>';
  document.body.appendChild(cursor);

  var runId = 0;

  function wait(ms, id) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        if (id !== runId) reject(new Error('aborted'));
        else resolve();
      }, ms);
    });
  }

  function setTheme(theme) {
    if (theme === 'dark' || theme === 'light') {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }

  function getEl(elOrSel) {
    return typeof elOrSel === 'string' ? document.querySelector(elOrSel) : elOrSel;
  }

  async function moveTo(elOrSel, id, doClick) {
    var el = getEl(elOrSel);
    if (!el) return;
    var r = el.getBoundingClientRect();
    var x = Math.round(r.left + r.width / 2);
    var y = Math.round(r.top + r.height / 2);
    cursor.style.left = x + 'px';
    cursor.style.top = y + 'px';
    await wait(440, id);
    if (doClick) {
      cursor.classList.add('clicking');
      await wait(110, id);
      el.click();
      await wait(90, id);
      cursor.classList.remove('clicking');
    }
  }

  async function typeCmd(cmd, id) {
    var inp = document.querySelector('#tw .t-inp') || document.querySelector('.t-inp');
    if (!inp) return;
    inp.value = '';
    for (var i = 0; i < cmd.length; i++) {
      inp.value += cmd.charAt(i);
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(58, id);
    }
    await wait(120, id);
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
    await wait(320, id);
  }

  function ensureStopped() {
    var labBtn = document.getElementById('lab');
    if (labBtn && !labBtn.classList.contains('go')) {
      labBtn.click();
    }
  }

  function closeAudioIfOpen() {
    var player = document.getElementById('lessonAudioPlayer');
    var closeBtn = document.getElementById('lapCloseBtn');
    if (player && player.style.display !== 'none' && closeBtn) {
      closeBtn.click();
    }
  }

  function closeSidebarIfOpen() {
    var stage = document.getElementById('stage');
    var hb = document.getElementById('hb');
    if (stage && !stage.classList.contains('c') && hb) {
      hb.click();
    }
  }

  function goToStep(index) {
    var steps = document.querySelectorAll('#sb .t.step');
    if (steps[index]) steps[index].click();
  }

  function notifyEnded(clip) {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'escbash-demo-ended', clip: clip }, '*');
    }
  }

  async function runClip0(id) {
    closeAudioIfOpen();
    closeSidebarIfOpen();
    ensureStopped();
    goToStep(0); // 1. The shell
    await wait(120, id);
    var sx = document.getElementById('sx');
    if (sx) sx.scrollTop = 0;

    await wait(350, id);
    await moveTo('#lbs', id, true); // Start Lab
    await wait(650, id);

    if (sx) sx.scrollTo({ top: 340, behavior: 'smooth' });
    await wait(1100, id);

    await moveTo('#tw .t-inp', id, true);
    await typeCmd('whoami', id);
    await wait(220, id);
    await typeCmd('hostname', id);
    await wait(220, id);
    await typeCmd('date', id);
    await wait(220, id);
    await typeCmd('uname -a', id);
    await wait(220, id);
    await typeCmd('echo hello', id);
    await wait(550, id);
    notifyEnded(0);
  }

  async function runClip1(id) {
    closeAudioIfOpen();
    closeSidebarIfOpen();
    ensureStopped();
    goToStep(0); // Start on 1. The shell
    await wait(150, id);

    // Open sidebar and pick 5. Task: create a workspace
    await moveTo('#cp', id, true);
    await wait(600, id);
    var taskStep = document.querySelectorAll('#sb .t.step')[4];
    await moveTo(taskStep, id, true);
    await wait(350, id);
    closeSidebarIfOpen();
    await wait(450, id);

    // Start Lab
    await moveTo('#lbs', id, true);
    await wait(650, id);

    // 1st attempt: touch workspace (all 3 checks fail)
    await moveTo('#tw .t-inp', id, true);
    await typeCmd('touch workspace', id);
    await moveTo('#tsb', id, true); // Submit
    await wait(2750, id); // 2000ms checking + 500ms result modal + settle

    // Reveal hint & open first check row
    await moveTo('#xh', id, true);
    await wait(450, id);
    await moveTo('#ckl .rw:first-child .rt', id, true);
    await wait(950, id);

    // 2nd attempt: rm workspace && mkdir workspace (2 pass, 1 fails)
    await moveTo('#tw .t-inp', id, true);
    await typeCmd('rm workspace', id);
    await typeCmd('mkdir workspace', id);
    await moveTo('#tsb', id, true); // Submit
    await wait(2750, id);

    // Reveal solution -> Show solution modal -> open step 3 ("Move into it")
    await moveTo('#xs', id, true);
    await wait(500, id);
    await moveTo('#cfy', id, true);
    await wait(750, id);
    var solStep3 = document.querySelectorAll('#cksb .sr .srt')[2];
    if (solStep3) {
      var ckr = document.getElementById('ckr');
      if (ckr && ckr.getBoundingClientRect().height > 0) {
        var rCkr = ckr.getBoundingClientRect();
        var rEl = solStep3.getBoundingClientRect();
        var scale = rCkr.height / (ckr.clientHeight || rCkr.height);
        var delta = ((rEl.top + rEl.height / 2) - (rCkr.top + rCkr.height / 2)) / (scale || 1);
        ckr.scrollTop += delta;
      }
      await wait(250, id);
      await moveTo(solStep3, id, true);
      await wait(750, id);
    }

    // 3rd attempt: cd workspace && pwd -> Submit -> Pass!
    await moveTo('#tw .t-inp', id, true);
    await typeCmd('cd workspace', id);
    await typeCmd('pwd', id);
    await moveTo('#tsb', id, true); // Submit
    await wait(3600, id); // 2000ms checking + 500ms passed modal + 1100ms confetti
    notifyEnded(1);
  }

  async function runClip2(id) {
    closeAudioIfOpen();
    closeSidebarIfOpen();
    ensureStopped();
    goToStep(6); // 7. Quiz: redirecting output
    await wait(250, id);

    // If quiz was already passed in an earlier loop, reload Q1 cleanly via Previous buttons
    for (var k = 0; k < 3; k++) {
      var prev = document.querySelector('.qbt[data-act="prev"]');
      if (prev) prev.click();
    }
    await wait(200, id);

    // Q1: wrong -> right -> Next quiz
    await moveTo('.qo[data-i="1"]', id, true);
    await wait(180, id);
    await moveTo('#qcb', id, true);
    await wait(950, id);
    await moveTo('.qo[data-i="3"]', id, true);
    await wait(180, id);
    await moveTo('#qcb', id, true);
    await wait(850, id);
    await moveTo('#qcb', id, true); // Next quiz
    await wait(350, id);

    // Q2: >> -> Check -> Next quiz
    await moveTo('.qo[data-i="2"]', id, true);
    await wait(180, id);
    await moveTo('#qcb', id, true);
    await wait(850, id);
    await moveTo('#qcb', id, true); // Next quiz
    await wait(350, id);

    // Q3: date > today.txt -> Check -> confetti -> Finish quiz
    await moveTo('.qo[data-i="1"]', id, true);
    await wait(180, id);
    await moveTo('#qcb', id, true);
    await wait(1600, id);
    await moveTo('#qcb', id, false);
    await wait(300, id);
    notifyEnded(2);
  }

  function startClip(idx) {
    var id = ++runId;
    var fn = idx === 0 ? runClip0 : idx === 1 ? runClip1 : runClip2;
    fn(id).catch(function () {});
  }

  window.addEventListener('message', function (ev) {
    var d = ev.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'escbash-demo-theme') setTheme(d.theme);
    if (d.type === 'escbash-demo-play') startClip(Number(d.clip) || 0);
  });
})();
