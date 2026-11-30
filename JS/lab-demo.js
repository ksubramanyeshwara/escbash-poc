(function () {
  'use strict';

  var stage = document.getElementById('demoStage');
  var leftPane = document.getElementById('leftPane');
  var rightPane = document.getElementById('rightPane');
  var sidebar = document.getElementById('demoSidebar');
  var sbList = document.getElementById('sbList');
  var explainBtn = document.getElementById('explainBtn');
  var audioBar = document.getElementById('audioBar');
  var audioSeekRow = document.getElementById('audioSeekRow');
  var audioCur = document.getElementById('audioCur');
  var audioRem = document.getElementById('audioRem');
  var seekFill = document.getElementById('seekFill');
  var seekThumb = document.getElementById('seekThumb');
  var stopPill = document.getElementById('stopPill');
  var stopTimerEl = document.getElementById('stopTimer');
  var lessonScroll = document.getElementById('lessonScroll');
  var assDock = document.getElementById('assDock');
  var stepLbl = document.getElementById('stepLbl');
  var stepDots = document.getElementById('stepDots');
  var footRight = document.getElementById('footRight');
  var termStopped = document.getElementById('termStopped');
  var termLive = document.getElementById('termLive');
  var demoModal = document.getElementById('demoModal');
  var demoModalCard = document.getElementById('demoModalCard');
  var cursor = document.getElementById('demoCursor');
  var confettiCanvas = document.getElementById('confettiCanvas');

  var timers = [];
  var intervals = [];
  var activeClip = 0;
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function syncScale() {
    var w = document.documentElement.clientWidth || window.innerWidth || 1280;
    var s = w / 1280;
    stage.style.transform = 'scale(' + s + ')';
  }
  syncScale();
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(syncScale).observe(document.documentElement);
  }
  window.addEventListener('resize', syncScale);

  function setTheme(theme) {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else if (theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      var sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', sysDark ? 'dark' : 'light');
    }
  }

  function clearAllTimers() {
    while (timers.length) clearTimeout(timers.pop());
    while (intervals.length) clearInterval(intervals.pop());
  }

  function after(ms, fn) {
    var id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function every(ms, fn) {
    var id = setInterval(fn, ms);
    intervals.push(id);
    return id;
  }

  function moveCursor(x, y, click) {
    cursor.style.left = x + 'px';
    cursor.style.top = y + 'px';
    if (click) {
      after(380, function () {
        cursor.classList.add('clicking');
        after(140, function () {
          cursor.classList.remove('clicking');
        });
      });
    }
  }

  function moveToEl(elOrSel, click) {
    var el = typeof elOrSel === 'string' ? document.querySelector(elOrSel) : elOrSel;
    if (!el) return;
    var sr = stage.getBoundingClientRect();
    var r = el.getBoundingClientRect();
    var scale = sr.width / 1280 || 1;
    var x = (r.left - sr.left + r.width / 2) / scale;
    var y = (r.top - sr.top + r.height / 2) / scale;
    moveCursor(Math.round(x), Math.round(y), click);
  }

  function setDots(activeIdx) {
    var html = '';
    for (var i = 1; i <= 10; i++) {
      html += '<i' + (i === activeIdx ? ' class="on"' : '') + '></i>';
    }
    stepDots.innerHTML = html;
  }

  var COPY_SVG =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2.5"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
  var RUN_SVG =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3.5"></rect><line x1="12" y1="3" x2="12" y2="21"></line><polygon points="14.5 8.5 19 12 14.5 15.5" fill="currentColor"></polygon></svg>';
  var BULB_SVG =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--amber)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-7 7c0 2.5 1.3 4.8 3.5 6.1.5.3.8.9.8 1.5v.4h5.4v-.4c0-.6.3-1.2.8-1.5C16.7 13.8 18 11.5 18 9a7 7 0 0 0-7-7z"/><path d="M10 9a2 2 0 0 1 4 0"/></svg>';
  var CHECKBOX_SVG =
    '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="1.5" y="1.5" width="11" height="11" rx="2.5"/><path d="M4.5 7.2l1.9 1.9 3.2-3.8"/></svg>';

  function setStepLabel(num, type) {
    var color = type === 'TASK' ? 'var(--sea)' : type === 'QUIZ' ? 'var(--amber)' : 'var(--lamp)';
    stepLbl.innerHTML = 'STEP ' + num + ' OF 10 <span style="color:var(--mute);">·</span> <span style="color:' + color + ';">' + type + '</span>';
    var btnPrev = document.getElementById('btnPrev');
    if (btnPrev) btnPrev.className = type === 'TASK' ? 'fbtn' : 'fbtn primary';
  }

  function bootTerminal(startSeconds) {
    termStopped.classList.add('hidden');
    termLive.style.display = 'block';
    termLive.innerHTML =
      '<div class="t-dim">Welcome to the <b style="color:var(--amber);">escbash</b> Ubuntu playground! 🚀</div>' +
      '<div class="t-dim">Ubuntu 24.04 LTS (GNU/Linux 6.8.0-45-generic x86_64) · root access</div>' +
      '<div class="t-dim" style="margin-top:6px;">Pre-installed: bash, coreutils, curl, vim, nano, git, jq, nginx, tree, htop</div>' +
      '<div class="t-dim">Networking:    tcpdump, nmap, netcat, socat, iptables, traceroute, lsof</div>' +
      '<div class="t-dim" style="margin-top:6px;">Type "help" for commands (Tab completes paths, Ctrl+L clears).</div>' +
      '<div id="termLines" style="margin-top:6px;"></div>';

    var secs = startSeconds;
    function fmtStop(s) {
      var m = Math.floor(s / 60);
      var r = s % 60;
      return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
    }
    stopTimerEl.textContent = fmtStop(secs);
    stopPill.classList.add('show');
    every(1000, function () {
      if (secs > 0) secs -= 1;
      stopTimerEl.textContent = fmtStop(secs);
    });
  }

  function addPromptLine(cwd) {
    var lines = document.getElementById('termLines');
    if (!lines) return null;
    var oldCaret = lines.querySelector('.t-caret');
    if (oldCaret) oldCaret.remove();
    var row = document.createElement('div');
    row.innerHTML =
      '<span class="t-prompt">root@escbash-lab</span><span style="color:var(--term-ink);">:' + cwd + '#</span> <span class="cmd-txt"></span><span class="t-caret"></span>';
    lines.appendChild(row);
    return row.querySelector('.cmd-txt');
  }

  function typeCommand(cwd, cmd, startMs, charMs, output) {
    after(startMs, function () {
      var target = addPromptLine(cwd);
      if (!target) return;
      var i = 0;
      var iv = every(charMs, function () {
        if (i < cmd.length) {
          target.textContent += cmd.charAt(i++);
        } else {
          clearInterval(iv);
          if (output) {
            var lines = document.getElementById('termLines');
            if (lines) {
              var outEl = document.createElement('div');
              outEl.textContent = output;
              lines.appendChild(outEl);
            }
          }
        }
      });
    });
  }

  function fireConfetti() {
    if (reducedMotion) return;
    var ctx = confettiCanvas.getContext('2d');
    if (!ctx) return;
    var colors = ['#22c55e', '#3b82f6', '#eab308', '#ec4899', '#a855f7', '#f97316'];
    var parts = [];
    for (var i = 0; i < 95; i++) {
      parts.push({
        x: Math.random() * 1280,
        y: -20 - Math.random() * 260,
        vx: (Math.random() - 0.5) * 4,
        vy: 3 + Math.random() * 4.5,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 6,
        c: colors[i % colors.length],
        r: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.2
      });
    }
    var frames = 0;
    var iv = every(16, function () {
      frames++;
      ctx.clearRect(0, 0, 1280, 800);
      parts.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (frames > 140) {
        clearInterval(iv);
        ctx.clearRect(0, 0, 1280, 800);
      }
    });
  }

  function renderLessonHtml() {
    return (
      '<h1 class="lesson-h1">The shell</h1>' +
      '<p class="lesson-p">The <b>shell</b> reads your commands and runs them. On Ubuntu it’s called <b>bash</b>. When you land in a shell, it greets you with a prompt:</p>' +
      '<div class="code-card"><div class="code-card-head"><span>BASH</span><span class="code-card-actions">' + COPY_SVG + '</span></div>' +
      '<pre class="code-card-body"><code>root@abc123:~#</code></pre></div>' +
      '<p class="lesson-p">Read it left to right: <code class="code-pill">root</code> your user · <code class="code-pill">abc123</code> the machine name · <code class="code-pill">~</code> your current folder (shorthand for home) · <code class="code-pill">#</code> the prompt symbol ( <code class="code-pill">#</code> for root, <code class="code-pill">$</code> for a regular user).</p>' +
      '<h2 class="lesson-h2">Safe read-only commands</h2>' +
      '<p class="lesson-p">These print information. Nothing to break, so try each one now.</p>' +
      '<div class="code-card"><div class="code-card-head"><span>BASH</span><span class="code-card-actions">' + COPY_SVG + RUN_SVG + '</span></div>' +
      '<pre class="code-card-body"><code><span class="c-cmd">whoami</span>      <span class="c-comment"># which user are you?</span>\n' +
      '<span class="c-cmd">hostname</span>    <span class="c-comment"># what\'s this machine called?</span>\n' +
      '<span class="c-cmd">date</span>        <span class="c-comment"># what time does it think it is?</span>\n' +
      '<span class="c-cmd">uname -a</span>    <span class="c-comment"># kernel and architecture details</span>\n' +
      '<span class="c-cmd">echo hello</span>  <span class="c-comment"># print "hello" back at you</span></code></pre></div>' +
      '<h2 class="lesson-h2">Flags change what a command does</h2>' +
      '<p class="lesson-p">Most commands accept <b>flags</b> (also called options): single letters prefixed with <code class="code-pill">-</code> that change what gets printed.</p>' +
      '<div class="code-card"><div class="code-card-head"><span>BASH</span><span class="code-card-actions">' + COPY_SVG + RUN_SVG + '</span></div>' +
      '<pre class="code-card-body"><code><span class="c-cmd">uname</span>       <span class="c-comment"># kernel name only (short)</span>\n' +
      '<span class="c-cmd">uname -s</span>    <span class="c-comment"># same as above, explicit form</span>\n' +
      '<span class="c-cmd">uname -a</span>    <span class="c-comment"># everything: kernel, host, version, arch</span></code></pre></div>' +
      '<p class="lesson-p">You’ll meet flags on almost every command. When you don\u2019t know which one to use, <code class="code-pill">--help</code> after any command usually prints the list.</p>' +
      '<h2 class="lesson-h2">Keyboard shortcuts</h2>' +
      '<p class="lesson-p">Three keystrokes worth learning right now.</p>' +
      '<div class="kbd-list">' +
      '<div class="kbd-row"><div class="kbd-keys"><kbd>Ctrl</kbd><kbd>C</kbd></div><span>cancel whatever the shell is running</span></div>' +
      '<div class="kbd-row"><div class="kbd-keys"><kbd>Ctrl</kbd><kbd>L</kbd></div><span>wipe the screen (or type <code class="code-pill">clear</code>)</span></div>' +
      '<div class="kbd-row"><div class="kbd-keys"><kbd>↑</kbd></div><span>bring back your previous command. Keep pressing to walk further back.</span></div>' +
      '</div>'
    );
  }

  var CHEV_SVG =
    '<svg class="ass-chev" width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5l4 4 4-4"/></svg>';

  function renderTaskHtml() {
    return (
      '<h1 class="lesson-h1">Task: create a workspace</h1>' +
      '<p class="lesson-p">Time to practise. Use <code class="code-pill">mkdir</code> and <code class="code-pill">cd</code> in Terminal 1 to build your own workspace folder, then prove you are inside it.</p>' +
      '<div class="code-card"><div class="code-card-head"><span>BASH</span><span class="code-card-actions">' + COPY_SVG + '</span></div>' +
      '<pre class="code-card-body"><code><span class="c-cmd">mkdir workspace</span> <span class="c-comment"># create folder</span>\n<span class="c-cmd">cd workspace</span>    <span class="c-comment"># move into folder</span>\n<span class="c-cmd">pwd</span>             <span class="c-comment"># confirm path ends in workspace</span></code></pre></div>' +
      '<div class="step-card"><div class="step-card-t">1. Create the folder</div><p class="step-card-p">Run <code class="code-pill">mkdir workspace</code>. Nothing is printed when it works.</p></div>' +
      '<div class="step-card"><div class="step-card-t">2. Move into it</div><p class="step-card-p">Run <code class="code-pill">cd workspace</code>. The prompt now shows the new folder.</p></div>' +
      '<div class="step-card"><div class="step-card-t">3. Check your location</div><p class="step-card-p">Run <code class="code-pill">pwd</code> and confirm the path ends in <code class="code-pill">workspace</code>.</p></div>' +
      '<p class="lesson-p">Key takeaway: You are done when <code class="code-pill">pwd</code> prints <code class="code-pill">/root/workspace</code>.</p>'
    );
  }

  function renderAssessmentHtml() {
    return (
      '<div class="ass-box">' +
      '<div class="ass-head"><span class="ass-ib">' + CHECKBOX_SVG + '</span><span>ASSESSMENT</span><span class="ass-count">3 items</span>' +
      '<span id="assStuck" class="ass-stuck"><span style="color:var(--mute);">STUCK?</span><span id="assStuckBtn" class="ass-stuck-btn">Reveal hint</span></span></div>' +
      '<div class="ass-sub"><span id="assMsg">Start the lab on the right to run the assessment.</span><span id="assRightBadge" style="display:inline-flex;align-items:center;gap:7px;"><span class="ass-bulb-badge">' + BULB_SVG + '</span><span>Pass the assessment to continue</span></span></div>' +
      '<div id="assBodyScroll" class="ass-body-scroll">' +
      '<div id="assChecks" class="ass-list">' +
      '<div style="font-size:11px;font-weight:700;color:var(--mute);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:2px;">Checks</div>' +
      '<div id="ckRow1" class="ass-row"><div class="ass-row-top"><span id="ck1" class="ass-ic"></span><span>/root/workspace exists</span>' + CHEV_SVG + '</div><div id="ck1Hint" class="ass-hint">Create it with <code class="code-pill">mkdir workspace</code> while you are in <code class="code-pill">/root</code>.</div></div>' +
      '<div id="ckRow2" class="ass-row"><div class="ass-row-top"><span id="ck2" class="ass-ic"></span><span>Your shell is inside /root/workspace</span>' + CHEV_SVG + '</div></div>' +
      '<div id="ckRow3" class="ass-row"><div class="ass-row-top"><span id="ck3" class="ass-ic"></span><span>workspace is still empty</span>' + CHEV_SVG + '</div></div>' +
      '</div>' +
      '<div id="assSol" class="ass-sol">' +
      '<div style="font-size:11px;font-weight:700;color:var(--mute);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:2px;">Solution</div>' +
      '<div class="sol-item"><div class="ass-row-top"><span class="sol-num">1</span><span>Start from your home directory, where a fresh lab opens</span>' + CHEV_SVG + '</div></div>' +
      '<div class="sol-item"><div class="ass-row-top"><span class="sol-num">2</span><span>Create the workspace folder</span>' + CHEV_SVG + '</div></div>' +
      '<div id="solStep3" class="sol-item"><div class="ass-row-top"><span class="sol-num">3</span><span>Move into it</span>' + CHEV_SVG + '</div>' +
      '<div id="solStep3Code" style="display:none;margin-top:8px;"><div class="code-card" style="margin:0;"><div class="code-card-head"><span>BASH</span><span class="code-card-actions">' + COPY_SVG + '<span id="solRunBtn">' + RUN_SVG + '</span></span></div>' +
      '<pre class="code-card-body" style="padding:8px 10px;"><code><span class="c-cmd">cd workspace</span></code></pre></div></div></div>' +
      '<div class="sol-item"><div class="ass-row-top"><span class="sol-num">4</span><span>Confirm your location. It should print <code class="code-pill">/root/workspace</code></span>' + CHEV_SVG + '</div></div>' +
      '</div></div></div>'
    );
  }

  function resetStageCommon() {
    clearAllTimers();
    confettiCanvas.getContext('2d').clearRect(0, 0, 1280, 800);
    demoModal.classList.remove('open');
    sidebar.classList.remove('open');
    leftPane.classList.remove('full');
    rightPane.classList.remove('hidden');
    explainBtn.style.display = 'inline-flex';
    audioBar.classList.remove('open');
    audioSeekRow.classList.remove('open');
    stopPill.classList.remove('show');
    termStopped.classList.remove('hidden');
    termLive.style.display = 'none';
    termLive.innerHTML = '';
    lessonScroll.scrollTop = 0;
    if (assDock) {
      assDock.innerHTML = '';
      assDock.classList.remove('show');
    }
  }

  function runClip0() {
    activeClip = 0;
    resetStageCommon();
    setStepLabel(2, 'LESSON');
    setDots(2);
    footRight.innerHTML = '<div class="fbtn primary">Next →</div>';
    lessonScroll.innerHTML = renderLessonHtml();
    moveCursor(520, 320, false);

    if (reducedMotion) {
      bootTerminal(3586);
      var t = document.getElementById('termLines');
      if (t) {
        t.innerHTML =
          '<div><span class="t-prompt">root@escbash-lab:~#</span> whoami</div><div>root</div>' +
          '<div><span class="t-prompt">root@escbash-lab:~#</span> hostname</div><div>escbash-lab</div>' +
          '<div><span class="t-prompt">root@escbash-lab:~#</span> date</div><div>Wed, 18 Nov 2026 05:42:30 UTC</div>' +
          '<div><span class="t-prompt">root@escbash-lab:~#</span> uname -a</div><div>Linux escbash-lab 6.8.0-45-generic #45-Ubuntu SMP x86_64 GNU/Linux</div>' +
          '<div><span class="t-prompt">root@escbash-lab:~#</span> echo hello</div><div>hello</div>';
      }
      return;
    }

    after(700, function () { moveToEl('#startLabBtn', true); });
    after(1600, function () { bootTerminal(3598); });
    after(2100, function () { moveToEl('#explainBtn', true); });
    after(2600, function () {
      explainBtn.style.display = 'none';
      audioBar.classList.add('open');
      audioSeekRow.classList.add('open');
      var sec = 1;
      every(1000, function () {
        sec += 1;
        var rem = 143 - sec;
        audioCur.textContent = '0:' + String(sec).padStart(2, '0');
        audioRem.textContent = '-' + Math.floor(rem / 60) + ':' + String(rem % 60).padStart(2, '0');
        var pct = (sec / 143 * 100).toFixed(1) + '%';
        seekFill.style.width = pct;
        seekThumb.style.left = pct;
      });
    });

    after(4800, function () {
      moveCursor(340, 420, false);
      lessonScroll.scrollTo({ top: 340, behavior: 'smooth' });
    });

    after(6300, function () { moveCursor(820, 270, true); });
    typeCommand('~', 'whoami', 7000, 70, 'root');
    typeCommand('~', 'hostname', 8300, 65, 'escbash-lab');
    typeCommand('~', 'date', 9600, 70, 'Wed, 18 Nov 2026 05:42:30 UTC');
    typeCommand('~', 'uname -a', 10800, 65, 'Linux escbash-lab 6.8.0-45-generic #45-Ubuntu SMP x86_64 GNU/Linux');
    typeCommand('~', 'echo hello', 12200, 65, 'hello');
    after(13500, function () { addPromptLine('~'); });
    after(14200, function () { notifyEnded(0); });
  }

  function runClip1() {
    activeClip = 1;
    resetStageCommon();
    setStepLabel(2, 'LESSON');
    setDots(2);
    footRight.innerHTML = '<div class="fbtn primary">Next →</div>';
    lessonScroll.innerHTML = renderLessonHtml();

    var sbItems = [
      '1. Overview', '2. The shell', '3. Your first commands', '4. pwd, ls, and cat',
      '5. mkdir and cd', '6. Task: create a workspace', '7. Redirecting output with >',
      '8. Quiz: redirecting output', '9. Collect machine information', '10. Prepare a working folder'
    ];
    sbList.innerHTML = sbItems.map(function (label, i) {
      return '<div id="sbItem' + i + '" class="sb-item' + (i === 1 ? ' active' : '') + '"><i class="dot"></i><span>' + label + '</span></div>';
    }).join('');

    if (reducedMotion) {
      setStepLabel(6, 'TASK');
      setDots(6);
      footRight.innerHTML = '<div id="btnContinue" class="fbtn">Continue →</div><div id="btnSubmit" class="fbtn primary">Submit</div>';
      lessonScroll.innerHTML = renderTaskHtml();
      assDock.innerHTML = renderAssessmentHtml();
      assDock.classList.add('show');
      bootTerminal(3567);
      return;
    }

    after(150, function () { moveToEl('#btnMenu', true); });
    after(600, function () { sidebar.classList.add('open'); });
    after(1500, function () { moveToEl('#sbItem5', true); });
    after(1950, function () {
      var items = sbList.querySelectorAll('.sb-item');
      if (items[1]) items[1].classList.remove('active');
      if (items[5]) items[5].classList.add('active');
    });
    after(2400, function () {
      sidebar.classList.remove('open');
      setStepLabel(6, 'TASK');
      setDots(6);
      footRight.innerHTML = '<div id="btnContinue" class="fbtn" style="opacity:0.5;">Continue →</div><div id="btnSubmit" class="fbtn" style="opacity:0.5;">Submit</div>';
      lessonScroll.innerHTML = renderTaskHtml();
      assDock.innerHTML = renderAssessmentHtml();
      assDock.classList.add('show');
    });

    after(3500, function () { moveToEl('#startLabBtn', true); });
    after(4000, function () {
      bootTerminal(3600);
      var msg = document.getElementById('assMsg');
      if (msg) msg.textContent = 'Lab is running. Complete the steps in the terminal.';
      var sb = document.getElementById('btnSubmit');
      if (sb) { sb.className = 'fbtn primary'; sb.style.opacity = '1'; }
    });
    after(4900, function () { moveCursor(820, 260, true); });

    typeCommand('~', 'touch workspace', 5600, 65, '');
    after(7600, function () { moveToEl('#btnSubmit', true); });
    after(8050, function () {
      demoModalCard.innerHTML = '<div class="modal-spin"></div><h3>Checking your submission…</h3><p>Running the assessment on your lab machine. Please wait.</p>';
      demoModal.classList.add('open');
    });
    after(10000, function () {
      demoModal.classList.remove('open');
      document.getElementById('assChecks').classList.add('show');
      document.getElementById('assStuck').classList.add('show');
      var msg = document.getElementById('assMsg');
      if (msg) msg.textContent = 'Some checks did not pass. Open a failed check below for details.';
      var ck1 = document.getElementById('ck1');
      var ck2 = document.getElementById('ck2');
      var ck3 = document.getElementById('ck3');
      ck1.className = 'ass-ic bad'; ck1.textContent = '✕';
      ck2.className = 'ass-ic bad'; ck2.textContent = '✕';
      ck3.className = 'ass-ic bad'; ck3.textContent = '✕';
    });

    after(11600, function () { moveToEl('#assStuckBtn', true); });
    after(12050, function () {
      var msg = document.getElementById('assMsg');
      if (msg) msg.textContent = 'Hint unlocked. Open a check below to read its hint.';
    });
    after(12800, function () { moveToEl('#ckRow1', true); });
    after(13250, function () {
      document.getElementById('ckRow1').classList.add('open');
      document.getElementById('ck1Hint').classList.add('show');
    });

    after(14600, function () { moveCursor(820, 260, true); });
    typeCommand('~', 'rm workspace', 15300, 65, '');
    typeCommand('~', 'mkdir workspace', 17100, 65, '');
    after(19200, function () { moveToEl('#btnSubmit', true); });
    after(19650, function () {
      demoModalCard.innerHTML = '<div class="modal-spin"></div><h3>Checking your submission…</h3><p>Running the assessment on your lab machine. Please wait.</p>';
      demoModal.classList.add('open');
    });
    after(21500, function () {
      demoModalCard.innerHTML = '<div class="modal-ic bad">✕</div><h3>Assessment not passed</h3><p>Some checks did not pass yet. Open a failed check below for details.</p>';
    });
    after(23200, function () {
      demoModal.classList.remove('open');
      var ck1 = document.getElementById('ck1');
      var ck2 = document.getElementById('ck2');
      var ck3 = document.getElementById('ck3');
      ck1.className = 'ass-ic ok'; ck1.textContent = '✓';
      ck2.className = 'ass-ic bad'; ck2.textContent = '✕';
      ck3.className = 'ass-ic ok'; ck3.textContent = '✓';
      document.getElementById('assStuckBtn').textContent = 'Reveal solution';
    });

    after(24200, function () { moveToEl('#assStuckBtn', true); });
    after(24650, function () {
      demoModalCard.innerHTML =
        '<h3>Show the solution?</h3><p>You’ll see the complete answer for this task — there’s no undo on knowing it.</p>' +
        '<div style="display:flex;gap:10px;justify-content:center;">' +
        '<span id="modalShowSolBtn" class="fbtn primary">Show solution</span><span class="fbtn">Keep trying</span></div>';
      demoModal.classList.add('open');
    });
    after(25500, function () { moveToEl('#modalShowSolBtn', true); });
    after(25950, function () {
      demoModal.classList.remove('open');
      var msg = document.getElementById('assMsg');
      if (msg) msg.textContent = 'Solution unlocked. Open a step below to see its command.';
      document.getElementById('assSol').classList.add('show');
      var sc = document.getElementById('assBodyScroll');
      if (sc) sc.scrollTo({ top: 260, behavior: 'smooth' });
    });

    after(27200, function () { moveToEl('#solStep3', true); });
    after(27650, function () {
      document.getElementById('solStep3Code').style.display = 'block';
      var sc = document.getElementById('assBodyScroll');
      if (sc) sc.scrollTo({ top: 340, behavior: 'smooth' });
    });
    after(28600, function () { moveToEl('#solRunBtn', true); });
    typeCommand('~', 'cd workspace', 29050, 65, '');
    after(30800, function () { moveCursor(820, 310, true); });
    typeCommand('~/workspace', 'pwd', 31400, 75, '/root/workspace');
    after(33000, function () { moveToEl('#btnSubmit', true); });
    after(33450, function () {
      demoModalCard.innerHTML = '<div class="modal-spin"></div><h3>Checking your submission…</h3><p>Running the assessment on your lab machine. Please wait.</p>';
      demoModal.classList.add('open');
    });
    after(35500, function () {
      demoModalCard.innerHTML = '<div class="modal-ic ok">✓</div><h3>Assessment passed</h3><p>Great work. Your submission met every check.</p>';
      fireConfetti();
    });
    after(37500, function () {
      demoModal.classList.remove('open');
      var ck2 = document.getElementById('ck2');
      ck2.className = 'ass-ic ok'; ck2.textContent = '✓';
      document.getElementById('assMsg').textContent = 'All checks passed. You can continue to the next step.';
      var badge = document.getElementById('assRightBadge');
      if (badge) badge.innerHTML = '<span style="color:var(--lamp);font-weight:700;">✓ Assessment passed</span>';
      var cont = document.getElementById('btnContinue');
      if (cont) { cont.className = 'fbtn primary'; cont.style.opacity = '1'; }
    });
    after(41500, function () { notifyEnded(1); });
  }

  function renderQuizQuestion(num, title, prompt, opts) {
    return (
      '<div class="quiz-wrap">' +
      '<h1 class="lesson-h1">Quiz: redirecting output</h1>' +
      '<p class="lesson-p">Check what you just learned about redirection before the next task. Pass the quiz to move on. You can try again as often as you like.</p>' +
      '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:var(--mute);margin:14px 0 8px;">' +
      '<span>QUIZ ' + num + ' OF 3</span><span>' + (num - 1) + ' of 3 passed</span></div>' +
      '<div class="quiz-box">' +
      '<h2 class="lesson-h2" style="margin-top:0;">' + title + '</h2>' +
      '<p class="lesson-p">' + prompt + '</p>' +
      opts.map(function (o, i) {
        return '<div id="qopt' + i + '" class="quiz-opt"><span class="quiz-radio"></span><span>' + o + '</span></div>';
      }).join('') +
      '<div id="qFb" class="quiz-fb"></div>' +
      '<div style="display:flex;justify-content:flex-end;margin-top:14px;"><div id="qBtn" class="fbtn primary">Check answer</div></div>' +
      '</div></div>'
    );
  }

  function runClip2() {
    activeClip = 2;
    resetStageCommon();
    leftPane.classList.add('full');
    rightPane.classList.add('hidden');
    setStepLabel(8, 'QUIZ');
    setDots(8);
    footRight.innerHTML = '<div class="fbtn primary">Next →</div>';

    lessonScroll.innerHTML = renderQuizQuestion(
      1,
      'Quick check: running the same redirect twice',
      'You run <code class="code-pill">ls /etc &gt; list.txt</code> twice in a row. What does <code class="code-pill">list.txt</code> contain afterwards?',
      [
        'The text ls /etc',
        'Two copies of the listing, one after the other',
        'An empty file, because the second run clears the first',
        'Only the listing from the second run'
      ]
    );

    if (reducedMotion) return;

    after(150, function () { moveToEl('#qopt1', true); });
    after(600, function () {
      var o = document.getElementById('qopt1');
      if (o) { o.classList.add('sel'); o.querySelector('.quiz-radio').textContent = '●'; }
      moveToEl('#qBtn', true);
    });
    after(1050, function () {
      var o = document.getElementById('qopt1');
      if (o) { o.classList.remove('sel'); o.classList.add('wrong'); o.querySelector('.quiz-radio').textContent = '✕'; }
      var fb = document.getElementById('qFb');
      if (fb) {
        fb.className = 'quiz-fb bad';
        fb.textContent = 'Not quite. Think about what a single > does when the file already exists.';
      }
    });
    after(2100, function () { moveToEl('#qopt3', true); });
    after(2550, function () {
      var o1 = document.getElementById('qopt1');
      if (o1) { o1.classList.remove('wrong'); o1.querySelector('.quiz-radio').textContent = ''; }
      var o3 = document.getElementById('qopt3');
      if (o3) { o3.classList.add('sel'); o3.querySelector('.quiz-radio').textContent = '●'; }
      moveToEl('#qBtn', true);
    });
    after(3000, function () {
      var o3 = document.getElementById('qopt3');
      if (o3) o3.querySelector('.quiz-radio').textContent = '✓';
      var fb = document.getElementById('qFb');
      if (fb) {
        fb.className = 'quiz-fb ok';
        fb.textContent = 'Correct. A single > overwrites the file every time, so only the output of the second run is left.';
      }
      var qb = document.getElementById('qBtn');
      if (qb) qb.textContent = 'Next quiz →';
    });
    after(4300, function () { moveToEl('#qBtn', true); });

    after(4750, function () {
      lessonScroll.innerHTML = renderQuizQuestion(
        2,
        'Quick check: adding to a file',
        'Which operator adds a command’s output to the end of an existing file without erasing what is already in it?',
        ['&gt;', '&lt;', '&gt;&gt;', '|']
      );
      moveToEl('#qopt2', true);
    });
    after(5200, function () {
      var o = document.getElementById('qopt2');
      if (o) { o.classList.add('sel'); o.querySelector('.quiz-radio').textContent = '●'; }
      moveToEl('#qBtn', true);
    });
    after(5650, function () {
      var o = document.getElementById('qopt2');
      if (o) o.querySelector('.quiz-radio').textContent = '✓';
      var fb = document.getElementById('qFb');
      if (fb) {
        fb.className = 'quiz-fb ok';
        fb.textContent = 'Correct. >> appends the output to the end of the file.';
      }
      var qb = document.getElementById('qBtn');
      if (qb) qb.textContent = 'Next quiz →';
    });
    after(7000, function () { moveToEl('#qBtn', true); });

    after(7450, function () {
      lessonScroll.innerHTML = renderQuizQuestion(
        3,
        'Quick check: saving the date to a file',
        'You want to save the output of <code class="code-pill">date</code> into <code class="code-pill">today.txt</code> instead of printing it on screen.',
        ['date &lt; today.txt', 'date &gt; today.txt', 'today.txt &gt; date', 'echo date today.txt']
      );
      moveToEl('#qopt1', true);
    });
    after(7900, function () {
      var o = document.getElementById('qopt1');
      if (o) { o.classList.add('sel'); o.querySelector('.quiz-radio').textContent = '●'; }
      moveToEl('#qBtn', true);
    });
    after(8350, function () {
      var o = document.getElementById('qopt1');
      if (o) o.querySelector('.quiz-radio').textContent = '✓';
      var fb = document.getElementById('qFb');
      if (fb) {
        fb.className = 'quiz-fb ok';
        fb.textContent = 'Correct. date > today.txt sends the output of date into the file.';
      }
      var qb = document.getElementById('qBtn');
      if (qb) qb.textContent = 'Finish quiz';
      fireConfetti();
    });
    after(10000, function () { moveToEl('#qBtn', true); });
    after(11200, function () { notifyEnded(2); });
  }

  function playClip(idx) {
    if (idx === 0) runClip0();
    else if (idx === 1) runClip1();
    else runClip2();
  }

  function notifyEnded(idx) {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'escbash-demo-ended', clip: idx }, '*');
    }
  }

  window.addEventListener('message', function (ev) {
    var d = ev.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'escbash-demo-theme') setTheme(d.theme);
    if (d.type === 'escbash-demo-play') playClip(Number(d.clip) || 0);
  });

  setTheme();
  runClip0();
})();
