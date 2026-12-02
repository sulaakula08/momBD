(() => {
  const C = window.BD;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // ---------- иконки (линейные, без эмодзи) ----------
  const ICONS = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="6.5" y="5.5" width="3.6" height="13" rx="1" fill="currentColor"/><rect x="13.9" y="5.5" width="3.6" height="13" rx="1" fill="currentColor"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M5.5 6v12l9-6z M16 6h2.5v12H16z" fill="currentColor"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  };
  // орнамент «қошқар мүйіз»: два завитка навстречу друг другу
  const ORN = '<svg viewBox="0 0 132 22" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M2 11h36"/><path d="M94 11h36"/><path d="M66 18c0-7-5-11-11-11-5 0-8 3-8 7 0 3 2 5 5 5 3 0 4-2 4-4"/><path d="M66 18c0-7 5-11 11-11 5 0 8 3 8 7 0 3-2 5-5 5-3 0-4-2-4-4"/><path d="M66 18v3"/><circle cx="42" cy="11" r="1.4" fill="currentColor"/><circle cx="90" cy="11" r="1.4" fill="currentColor"/></svg>';
  const icon = (el, name) => (el.innerHTML = ICONS[name]);
  $$("[data-icon]").forEach(el => icon(el, el.dataset.icon));
  $$(".orn").forEach(el => (el.innerHTML = ORN));

  // ---------- текст из конфига ----------
  const binds = { ...C, callNameLower: C.callName.toLowerCase(), initial: C.name[0] };
  $$("[data-bind]").forEach(el => (el.textContent = binds[el.dataset.bind]));
  document.title = `${C.name}, ${C.age}`;

  // =========================================================
  //  ЗВУК
  // =========================================================
  let actx, master, reverb, muted = false;
  function audio() {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      master = actx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(actx.destination);
      // мягкое эхо зала из сгенерированного импульса
      reverb = actx.createConvolver();
      const len = actx.sampleRate * 2.6, ir = actx.createBuffer(2, len, actx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
      }
      reverb.buffer = ir;
      const wet = actx.createGain(); wet.gain.value = 0.32;
      reverb.connect(wet).connect(master);
    }
    if (actx.state === "suspended") actx.resume();
    return actx;
  }

  // фортепиано: несколько обертонов с быстрой атакой и мягким затуханием
  function piano(f, t, dur, vol, dest) {
    const a = audio();
    const out = a.createGain(), lp = a.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = Math.min(5200, f * 7); lp.Q.value = 0.3;
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(vol, t + 0.008);
    out.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.35);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    [[1, 1, "triangle"], [2, .32, "sine"], [3, .12, "sine"], [4, .05, "sine"]].forEach(([m, g, type]) => {
      const o = a.createOscillator(), og = a.createGain();
      o.type = type; o.frequency.value = f * m; o.detune.value = rand(-3, 3);
      og.gain.value = g; o.connect(og).connect(lp);
      o.start(t); o.stop(t + dur + 0.1);
    });
    lp.connect(out); out.connect(dest || master); out.connect(dest ? dest.wet : reverb);
  }
  function puff() {
    const a = audio(), len = a.sampleRate * 0.3, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / len) ** 2;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = "bandpass"; f.frequency.value = 700; f.Q.value = .7; g.gain.value = 0.12;
    s.buffer = buf; s.connect(f).connect(g).connect(master); s.start();
  }

  // «Happy Birthday» в 3/4: мелодия + вальсовый аккомпанемент
  const F = n => 440 * Math.pow(2, (n - 69) / 12);
  const M = { G3: 55, A3: 57, B3: 59, C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, C2: 36, F2: 41, G2: 43, C3: 48, F3: 53, Bb3: 58 };
  const MELODY = [
    ["G4", -1, .75], ["G4", -.25, .25],
    ["A4", 0, 1], ["G4", 1, 1], ["C5", 2, 1], ["B4", 3, 2],
    ["G4", 5, .75], ["G4", 5.75, .25], ["A4", 6, 1], ["G4", 7, 1], ["D5", 8, 1], ["C5", 9, 2],
    ["G4", 11, .75], ["G4", 11.75, .25], ["G5", 12, 1], ["E5", 13, 1], ["C5", 14, 1], ["B4", 15, 1], ["A4", 16, 1],
    ["F5", 17, .75], ["F5", 17.75, .25], ["E5", 18, 1], ["C5", 19, 1], ["D5", 20, 1], ["C5", 21, 3]
  ];
  const CHORDS = [ // [такт, бас, аккорд]
    [0, "C3", ["G3", "C4", "E4"]], [3, "G2", ["F3", "B3", "D4"]], [6, "G2", ["F3", "B3", "D4"]], [9, "C3", ["G3", "C4", "E4"]],
    [12, "C3", ["Bb3", "C4", "E4"]], [15, "F2", ["F3", "A3", "C4"]], [18, "C3", ["G3", "C4", "E4"]], [21, "C2", ["G3", "C4", "E4"]]
  ];
  let bdayFile = null;
  if (C.birthdaySong) fetch(C.birthdaySong, { method: "HEAD" }).then(r => { if (r.ok) bdayFile = new Audio(C.birthdaySong); }).catch(() => {});

  function playBirthdaySong() {
    duckMusic(16);
    if (bdayFile) { bdayFile.currentTime = 0; bdayFile.muted = muted; bdayFile.play().catch(() => {}); return; }
    const a = audio(), beat = 0.52, t0 = a.currentTime + 0.2 + beat;
    // лёгкое замедление в последнем такте
    const at = b => t0 + (b <= 18 ? b * beat : 18 * beat + (b - 18) * beat * 1.25);
    MELODY.forEach(([n, b, d]) => piano(F(M[n]), at(b), Math.max(1.4, d * beat * 2.4), 0.2));
    CHORDS.forEach(([b, bass, ch], i) => {
      const last = i === CHORDS.length - 1;
      piano(F(M[bass]), at(b), last ? 4 : 1.6, 0.14);
      if (last) ch.forEach((n, k) => piano(F(M[n]), at(b) + k * 0.06, 4, 0.07));
      else [1, 2].forEach(off => ch.forEach(n => piano(F(M[n]), at(b + off), 0.7, 0.045)));
    });
    piano(F(84), at(21) + 0.25, 3.5, 0.05); // искорка сверху на финальном аккорде
  }

  // Тихая колыбельная «Happy Birthday» под голос в письме: медленно, аккорды перебором,
  // повторяется по кругу, пока не остановят; гасится плавно через свой регулятор громкости
  let lull = null;
  function startLullaby() {
    if (lull) return;
    const a = audio();
    const bus = a.createGain(), wet = a.createGain(), rv = a.createConvolver(), rvg = a.createGain();
    bus.gain.setValueAtTime(0, a.currentTime);
    bus.gain.linearRampToValueAtTime(0.45, a.currentTime + 3);
    bus.connect(master);
    // своё эхо, которое идёт через тот же регулятор и гаснет вместе с мелодией
    rv.buffer = reverb.buffer; rvg.gain.value = 0.45;
    wet.connect(rv).connect(rvg).connect(bus);
    bus.wet = wet;
    lull = { bus, timer: 0, stopped: false };
    const beat = 0.78, passLen = 25 * beat;
    const pass = t0 => {
      if (!lull || lull.stopped) return;
      const at = b => t0 + (b + 1) * beat;
      MELODY.forEach(([n, b, d]) => piano(F(M[n]), at(b), Math.max(1.8, d * beat * 2.6), 0.11, bus));
      CHORDS.forEach(([b, bass, ch]) => {
        piano(F(M[bass]), at(b), 2.6, 0.07, bus);
        // перебор: аккорд по нотам на 2-й и 3-й доле
        ch.forEach((n, k) => piano(F(M[n]), at(b + 1) + k * 0.13, 1.6, 0.03, bus));
        ch.forEach((n, k) => piano(F(M[n]) * 2, at(b + 2) + k * 0.11, 1.4, 0.018, bus));
      });
      lull.timer = setTimeout(() => pass(t0 + passLen + beat * 2), (t0 + passLen - a.currentTime) * 1000);
    };
    pass(a.currentTime + 0.4);
  }
  function stopLullaby(ms = 3500) {
    if (!lull) return;
    const l = lull; lull = null; l.stopped = true; clearTimeout(l.timer);
    const g = l.bus.gain, t = actx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + ms / 1000);
    setTimeout(() => l.bus.disconnect(), ms + 4000);
  }

  // =========================================================
  //  ПЛЕЙЛИСТ
  // =========================================================
  const player = new Audio();
  player.preload = "none";
  let trackI = -1, duckTimer = null;
  const tracksEl = $("#tracks");
  C.playlist.forEach((t, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<button class="track" type="button">
      <span class="track-n">${String(i + 1).padStart(2, "0")}</span>
      <span class="track-meta"><span class="track-title">${t.title}</span><span class="track-artist">${t.artist}</span></span>
      <span class="track-state">${ICONS.play}<span class="eq"><i></i><i></i><i></i></span></span>
    </button>`;
    $(".track", li).addEventListener("click", () => {
      if (trackI === i) { togglePlay(); return; }
      playTrack(i);
      unlock("music", 300);
    });
    tracksEl.appendChild(li);
  });
  function playTrack(i) {
    trackI = i;
    const t = C.playlist[i];
    musicNode();
    player.src = t.src; player.muted = muted;
    player.play().catch(() => {});
    $("#mini").hidden = false;
    $("#miniTitle").textContent = t.title;
    $("#miniArtist").textContent = t.artist;
    paintPlayer();
  }
  function togglePlay() {
    if (trackI < 0) return;
    if (player.paused) player.play().catch(() => {}); else player.pause();
  }
  function paintPlayer() {
    const playing = !player.paused && trackI >= 0;
    icon($("#miniToggle"), playing ? "pause" : "play");
    $("#miniToggle").setAttribute("aria-label", playing ? "Пауза" : "Играть");
    $$(".track", tracksEl).forEach((b, i) => b.classList.toggle("playing", i === trackI && playing));
  }
  player.addEventListener("play", paintPlayer);
  player.addEventListener("pause", paintPlayer);
  player.addEventListener("ended", () => playTrack((trackI + 1) % C.playlist.length));
  $("#miniToggle").addEventListener("click", togglePlay);
  $("#miniNext").addEventListener("click", () => playTrack((trackI + 1) % C.playlist.length));
  $("#noMusic").addEventListener("click", () => { player.pause(); unlock("music", 0); go(idx + 1); });

  // Громкость плейлиста через Web Audio: на iPhone audio.volume не работает
  let musicGain = null, duckHold = 0;
  function musicNode() {
    audio();
    if (!musicGain) {
      try {
        const src = actx.createMediaElementSource(player);
        musicGain = actx.createGain();
        src.connect(musicGain).connect(actx.destination);
      } catch { musicGain = { gain: { value: 1, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime(v) { player.volume = v; } } }; }
    }
    return musicGain;
  }
  function fadeVolume(to, ms) {
    const g = musicNode().gain, t = actx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(to, t + ms / 1000);
  }
  // приглушить плейлист (дни рождения, голос в письме); возврат, когда отпустят все
  function duck(level = 0.18, ms = 800) { duckHold++; fadeVolume(level, ms); }
  function unduck(ms = 1800) { duckHold = Math.max(0, duckHold - 1); if (!duckHold) fadeVolume(1, ms); }
  function duckMusic(seconds) {
    if (trackI < 0 || player.paused) return;
    clearTimeout(duckTimer);
    duck(0.12, 600);
    duckTimer = setTimeout(() => unduck(1500), seconds * 1000);
  }

  $("#soundBtn").addEventListener("click", () => {
    muted = !muted;
    icon($("#soundBtn"), muted ? "mute" : "sound");
    $("#soundBtn").setAttribute("aria-label", muted ? "Включить звук" : "Выключить звук");
    if (master) master.gain.value = muted ? 0 : 0.9;
    player.muted = muted;
    if (bdayFile) bdayFile.muted = muted;
    filmAudio.muted = muted;
    if (voice) voice.muted = muted;
  });

  // =========================================================
  //  ФОН: медленная золотая пыль
  // =========================================================
  const sky = $("#sky"), sctx = sky.getContext("2d");
  const fx = $("#fx"), fctx = fx.getContext("2d");
  let W, H, DPR, dust = [];
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    for (const c of [sky, fx]) { c.width = W * DPR; c.height = H * DPR; c.getContext("2d").setTransform(DPR, 0, 0, DPR, 0, 0); }
    dust = Array.from({ length: Math.round(W * H / 14000) }, () => ({ x: rand(0, W), y: rand(0, H), r: rand(.4, 1.6), v: rand(.05, .25), p: rand(0, 6.28) }));
  }
  function drawSky(t) {
    sctx.clearRect(0, 0, W, H);
    sctx.fillStyle = document.body.classList.contains("night") ? "#f0d59e" : "#c99a4c";
    for (const d of dust) {
      d.y -= d.v; if (d.y < -4) { d.y = H + 4; d.x = rand(0, W); }
      sctx.globalAlpha = .15 + .35 * Math.abs(Math.sin(d.p + t / 2400));
      sctx.beginPath(); sctx.arc(d.x + Math.sin(d.p + t / 3000) * 6, d.y, d.r, 0, 6.28); sctx.fill();
    }
    sctx.globalAlpha = 1;
    requestAnimationFrame(drawSky);
  }

  // =========================================================
  //  КОНФЕТТИ И САЛЮТ
  // =========================================================
  const COLORS = ["#7e2235", "#c99a4c", "#f2c4bd", "#e8cf9c", "#a23a50", "#9cc0b4", "#e7a08f"];
  let parts = [], fxRunning = false;
  function confetti(x, y, n = 120, spread = 1) {
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI, 0), v = rand(4, 13) * spread;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: .25, drag: .985, life: 0, max: rand(90, 160),
        c: COLORS[i % COLORS.length], w: rand(4, 8), h: rand(9, 15), rot: rand(0, 6), vr: rand(-.3, .3), kind: "rect" });
    }
    runFx();
  }
  function rain(n = 160) {
    for (let i = 0; i < n; i++) parts.push({ x: rand(0, W), y: rand(-H * .6, -10), vx: rand(-1, 1), vy: rand(2, 4.5), g: .04, drag: .995, life: 0, max: 280,
      c: COLORS[i % COLORS.length], w: rand(4, 7), h: rand(9, 14), rot: rand(0, 6), vr: rand(-.2, .2), kind: "rect" });
    runFx();
  }
  function firework(x = rand(W * .15, W * .85), y = rand(H * .12, H * .45)) {
    const c = COLORS[Math.floor(rand(0, COLORS.length))], n = 64;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283, v = rand(2.5, 6);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .06, drag: .975, life: 0, max: rand(60, 95), c, w: 2.2, kind: "dot" });
    }
    runFx();
  }
  function runFx() { if (!fxRunning) { fxRunning = true; requestAnimationFrame(stepFx); } }
  function stepFx() {
    fctx.clearRect(0, 0, W, H);
    parts = parts.filter(p => p.life < p.max && p.y < H + 40);
    if (parts.length > 900) parts.splice(0, parts.length - 900);
    for (const p of parts) {
      p.life++; p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy;
      const fade = 1 - p.life / p.max;
      fctx.globalAlpha = Math.max(0, p.kind === "dot" ? fade : Math.min(1, fade * 2));
      fctx.fillStyle = p.c;
      if (p.kind === "dot") {
        fctx.beginPath(); fctx.arc(p.x, p.y, p.w, 0, 6.28); fctx.fill();
        fctx.globalAlpha *= .2;
        fctx.beginPath(); fctx.arc(p.x, p.y, p.w * 2.6, 0, 6.28); fctx.fill();
      } else {
        p.rot += p.vr;
        fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.rot);
        fctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)) + 1);
        fctx.restore();
      }
    }
    fctx.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(stepFx); else { fxRunning = false; fctx.clearRect(0, 0, W, H); }
  }
  const centerOf = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  resize(); addEventListener("resize", resize); requestAnimationFrame(drawSky);

  // =========================================================
  //  НАВИГАЦИЯ
  // =========================================================
  const scenes = $$(".scene");
  const names = scenes.map(s => s.dataset.scene);
  const unlocked = new Set(), entered = new Set(), onEnter = {};
  let idx = 0, maxVisited = 0;
  const nextBtn = $("#nextBtn"), progress = $("#progress");
  names.forEach((n, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", `Шаг ${i + 1}`);
    b.addEventListener("click", () => { if (i <= maxVisited && i !== idx) go(i); });
    progress.appendChild(b);
  });
  function paintProgress() {
    [...progress.children].forEach((b, i) => { b.classList.toggle("current", i === idx); b.classList.toggle("visited", i <= maxVisited); });
  }
  function go(i) {
    scenes[idx].classList.remove("active");
    idx = i; maxVisited = Math.max(maxVisited, i);
    scenes[idx].classList.add("active");
    scrollTo({ top: 0 });
    paintProgress();
    nextBtn.classList.toggle("show", unlocked.has(names[idx]) && idx < scenes.length - 1);
    const n = names[idx];
    if (onEnter[n]) onEnter[n](!entered.has(n));
    entered.add(n);
  }
  function unlock(name, delay = 600) {
    if (unlocked.has(name)) return;
    unlocked.add(name);
    setTimeout(() => { if (names[idx] === name && idx < scenes.length - 1) nextBtn.classList.add("show"); }, delay);
  }
  nextBtn.addEventListener("click", () => { nextBtn.classList.remove("show"); go(idx + 1); });

  // ---------- конверт ----------
  const env = $("#envelope");
  function openEnvelope() {
    if (env.classList.contains("open")) return;
    audio();
    env.classList.add("open");
    $("#envHint").style.display = "none";
    setTimeout(() => {
      $("#introText").classList.add("show");
      const [x, y] = centerOf(env); confetti(x, y - 40, 80, .8);
      unlock("intro", 900);
    }, 800);
  }
  env.addEventListener("click", openEnvelope);
  env.addEventListener("keydown", e => (e.key === "Enter" || e.key === " ") && openEnvelope());

  // ---------- торт ----------
  const candlesEl = $("#candles");
  ["s", "s", "4", "1", "s", "s"].forEach(k => {
    const c = document.createElement("div");
    c.className = "candle" + (k === "s" ? "" : " num");
    c.innerHTML = `<div class="flame"></div><div class="wick"></div><div class="stick">${k === "s" ? "" : k}</div>`;
    c.addEventListener("click", () => blowOut(c));
    candlesEl.appendChild(c);
  });
  const candles = $$(".candle", candlesEl);
  let cakeDone = false;
  function blowOut(c) {
    if (c.classList.contains("out") || cakeDone) return;
    audio(); puff();
    c.classList.add("out");
    const sm = document.createElement("span"); sm.className = "smoke"; c.appendChild(sm);
    setTimeout(() => sm.remove(), 1700);
    if (candles.every(x => x.classList.contains("out"))) cakeFinished();
  }
  function cakeFinished() {
    cakeDone = true; stopMic();
    $("#micBtn").style.display = "none";
    $("#cakeLead").textContent = "Все свечи задуты.";
    setTimeout(() => {
      $("#wish").classList.add("show");
      const [x, y] = centerOf(candlesEl); confetti(x, y, 160);
      setTimeout(() => rain(120), 300);
      playBirthdaySong();
      unlock("cake", 2500);
    }, 500);
  }
  let micStream = null, micRAF = 0;
  $("#micBtn").addEventListener("click", async () => {
    audio();
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch {
      $("#cakeLead").textContent = "Микрофон недоступен. Просто нажимай на огоньки.";
      return;
    }
    $("#micBtn").lastChild.textContent = "Подуй на экран";
    $("#meter").classList.add("on");
    const src = actx.createMediaStreamSource(micStream);
    const an = actx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0.3; src.connect(an);
    const data = new Uint8Array(an.fftSize), freq = new Uint8Array(an.frequencyBinCount);
    // низкие частоты (~40–600 Гц): именно там шумит поток воздуха при выдохе
    const lowBins = Math.max(4, Math.round(600 / (actx.sampleRate / an.fftSize)));
    let strong = 0, lastBlow = 0, calib = 0, baseRms = 0, baseLow = 0;
    const loop = now => {
      an.getByteTimeDomainData(data);
      an.getByteFrequencyData(freq);
      let sum = 0; for (const v of data) { const d = (v - 128) / 128; sum += d * d; }
      const rms = Math.sqrt(sum / data.length);
      let low = 0; for (let i = 1; i <= lowBins; i++) low += freq[i]; low /= lowBins * 255;
      // первые ~0.5 с слушаем тишину в комнате
      if (calib < 30) { baseRms += rms / 30; baseLow += low / 30; calib++; micRAF = requestAnimationFrame(loop); return; }
      const rmsT = Math.max(0.025, baseRms * 2.2), lowT = Math.min(0.85, Math.max(0.32, baseLow + 0.18));
      const level = Math.max(rms / rmsT, low / lowT);
      $("#meter i").style.width = Math.min(100, level * 70) + "%";
      candles.forEach(c => c.classList.toggle("wobble", level > 0.6));
      strong = level >= 1 ? strong + 1 : Math.max(0, strong - 1);
      if (strong > 2 && now - lastBlow > 110) {
        const lit = candles.filter(c => !c.classList.contains("out"));
        if (lit.length) blowOut(lit[Math.floor(Math.random() * lit.length)]);
        lastBlow = now;
      }
      if (!cakeDone) micRAF = requestAnimationFrame(loop);
    };
    micRAF = requestAnimationFrame(loop);
  });
  function stopMic() {
    cancelAnimationFrame(micRAF);
    if (micStream) micStream.getTracks().forEach(t => t.stop());
    micStream = null;
    $("#meter").classList.remove("on");
    candles.forEach(c => c.classList.remove("wobble"));
  }

  // ---------- квиз ----------
  let qi = 0, score = 0;
  function renderQuiz() {
    const box = $("#quiz");
    if (qi >= C.quiz.length) {
      box.innerHTML = `<div class="q-card"><div class="q-num">Результат</div>
        <div class="q-score">${score}/${C.quiz.length}</div>
        <p class="q-react">${score === C.quiz.length ? "Ты знаешь свою семью на сто процентов." : "Неплохо! А любишь ты нас точно на сто процентов."}</p></div>`;
      const [x, y] = centerOf(box); confetti(x, y, 140);
      unlock("quiz", 800);
      return;
    }
    const q = C.quiz[qi], letters = "ABCDEF";
    box.innerHTML = `<div class="q-card"><div class="q-num">Вопрос ${qi + 1} из ${C.quiz.length}</div>
      <p class="q-text">${q.q}</p><div class="q-opts">${q.options.map((o, i) => `<button class="q-opt" data-i="${i}"><span>${letters[i]}</span>${o}</button>`).join("")}</div>
      <p class="q-react" aria-live="polite"></p></div>`;
    const tries = ["Жоқ! Тағы ойлан", "Қате. Тағы бір рет", "Жоқ-жоқ, тағы", "Жақын емес. Тағы байқап көр"];
    let misses = 0;
    // сколько правильных нужно найти (в вопросе может быть два верных ответа)
    const need = Array.isArray(q.correct) ? q.correct.length : 1;
    let found = 0;
    $$(".q-opt", box).forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i, right = j => q.correct === "all" || [].concat(q.correct).includes(j), ok = right(i);
      const react = $(".q-react", box);
      react.style.animation = "none"; void react.offsetWidth; react.style.animation = "fadeUp .4s ease both";
      if (!ok) {
        // правильный ответ не показываем: зачёркиваем этот вариант и даём выбрать ещё раз
        b.classList.remove("wrong"); void b.offsetWidth;
        b.classList.add("wrong"); b.disabled = true;
        react.textContent = tries[misses++ % tries.length];
        return;
      }
      b.classList.add("right"); b.disabled = true;
      if (++found < need) {
        const [x, y] = centerOf(b); confetti(x, y, 30, .5);
        react.textContent = "Дұрыс! Тағы бір дұрыс жауап бар, тап";
        return;
      }
      $$(".q-opt", box).forEach(x => (x.disabled = true));
      if (misses === 0) score++;
      const [x, y] = centerOf(b); confetti(x, y, 40, .6);
      react.textContent = q.yes;
      const nb = document.createElement("button");
      nb.className = "btn"; nb.innerHTML = (qi < C.quiz.length - 1 ? "Следующий вопрос " : "Узнать результат ") + ICONS.arrow;
      nb.addEventListener("click", () => { qi++; renderQuiz(); });
      $(".q-card", box).appendChild(nb);
    }));
  }
  onEnter.quiz = first => first && renderQuiz();

  // ---------- письмо ----------
  let typing = null, typedAll = false, voice = null;
  onEnter.letter = first => {
    if (!first) return;
    const box = $("#letter"), text = C.letter;
    const span = document.createElement("span"), caret = document.createElement("i");
    caret.className = "caret"; box.append(span, caret);
    // паузы: перенос строки = 9 единиц, знак препинания = 5, буква = 1
    const weight = ch => ch === "\n" ? 9 : /[.,!?:]/.test(ch) ? 5 : 1;
    const cum = []; let acc = 0;
    for (const ch of text) { acc += weight(ch); cum.push(acc); }
    const total = acc;
    let shown = 0, raf = 0;
    const reveal = p => {
      // сколько символов показать при доле прогресса p (0..1)
      const goal = p * total;
      let n = shown;
      while (n < text.length && cum[n] <= goal) n++;
      if (n !== shown) { shown = n; span.textContent = text.slice(0, n); }
      if (shown >= text.length) finishLetter();
    };
    // без голоса — печать по таймеру за ~60 с
    const startTimer = () => {
      if (raf || typedAll) return;
      const t0 = performance.now(), dur = 60000;
      const loop = now => { reveal(Math.min(1, (now - t0) / dur)); if (!typedAll) raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
    };
    // с голосом — печать привязана ко времени записи и заканчивается к 88% её длины
    if (C.letterVoice) {
      voice = new Audio(C.letterVoice);
      voice.muted = muted;
      const sync = () => {
        if (typedAll) return;
        const d = voice.duration || 70;
        reveal(Math.min(1, voice.currentTime / (d * 0.88)));
        raf = requestAnimationFrame(sync);
      };
      voice.addEventListener("playing", () => { if (!raf) raf = requestAnimationFrame(sync); }, { once: true });
      voice.addEventListener("ended", () => { stopLullaby(3500); unduck(4000); reveal(1); });
      // песня из плейлиста затихает полностью, пока звучит голос
      duck(0, 1500);
      voice.play().catch(() => { unduck(); startTimer(); });
      setTimeout(() => { if (!raf && voice.paused) startTimer(); }, 3000); // запись не стартовала — печатаем сами
    } else startTimer();
    $("#paper").addEventListener("click", () => { if (!typedAll) { cancelAnimationFrame(raf); span.textContent = text; finishLetter(); } });
  };
  function finishLetter() {
    if (typedAll) return;
    typedAll = true;
    $(".caret")?.remove();
    $("#letterHint").style.visibility = "hidden";
    $("#sign").classList.add("show");
    unlock("letter", 1200);
  }

  // ---------- фильм ----------
  const FM = C.film, film = $("#film"), layers = [$("#filmA"), $("#filmB")];
  const filmAudio = new Audio(FM.song);
  filmAudio.preload = "auto";
  let slideI = -1, layerI = 0, per = 8, filmOn = false, resumeMusic = false;
  $("#filmCoverImg").src = FM.slides[0].src;
  FM.slides.forEach(s => { const im = new Image(); im.src = s.src; }); // прогрев кеша

  // движения камеры и наклоны рамки чередуются, чтобы кадры не повторялись
  const MOVES = ["zoom-in-left", "pan-right", "zoom-out", "drift-up", "zoom-in-right", "pan-left", "drift-down"];
  const TILTS = [-2.2, 1.6, -1, 2.4, -1.8, 0.8, -2.6];
  const wordsHTML = (text, base = 0, step = 0.12) =>
    text.split(" ").map((w, k) => `<span class="wd" style="animation-delay:${(base + k * step).toFixed(2)}s">${w}</span>`).join(" ");

  function showSlide(i) {
    slideI = i;
    const s = FM.slides[i], L = layers[layerI = 1 - layerI], prev = layers[1 - layerI];
    L.innerHTML = `<img class="bg" src="${s.src}" alt="">
      <div class="fg-wrap"><figure class="frame"><img class="fg" src="${s.src}" alt=""></figure></div>
      <p class="film-cap">${wordsHTML(s.caption || "", 1.1)}</p>`;
    L.style.setProperty("--dur", (per + 2.5) + "s");
    L.style.setProperty("--tilt", TILTS[i % TILTS.length] + "deg");
    L.dataset.move = MOVES[i % MOVES.length];
    L.classList.remove("leaving");
    void L.offsetWidth;
    L.classList.add("on");
    prev.classList.remove("on"); prev.classList.add("leaving");
    $("#filmCount").textContent = `${String(i + 1).padStart(2, "0")} / ${String(FM.slides.length).padStart(2, "0")}`;
  }

  // ---- субтитры песни: файл .lrc со строками вида [01:23.45] текст ----
  let lyrics = [], lyricI = -1;
  const parseLrc = txt => txt.split(/\r?\n/).flatMap(line => {
    const tags = [...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    const text = line.replace(/\[[^\]]*\]/g, "").trim();
    return tags.map(m => ({ t: +m[1] * 60 + +m[2], text }));
  }).sort((a, b) => a.t - b.t);
  if (FM.lyrics) fetch(FM.lyrics).then(r => r.ok ? r.text() : "").then(t => { if (t) lyrics = parseLrc(t); }).catch(() => {});
  function showLyric(i) {
    lyricI = i;
    const el = $("#filmLyric"), text = i >= 0 ? lyrics[i].text : "";
    el.classList.remove("in"); void el.offsetWidth;
    el.innerHTML = text ? wordsHTML(text, 0, 0.07) : "";
    if (text) el.classList.add("in");
  }

  function filmTick() {
    if (!filmOn) return;
    const t = filmAudio.currentTime, d = filmAudio.duration || 1;
    $("#filmBar").style.width = (t / d * 100) + "%";
    const i = Math.min(FM.slides.length - 1, Math.floor(t / per));
    if (i !== slideI) showSlide(i);
    film.classList.toggle("has-lyrics", lyrics.length > 0);
    if (lyrics.length) {
      let li = -1;
      for (let k = 0; k < lyrics.length && lyrics[k].t <= t; k++) li = k;
      // в проигрышах строку убираем: держим не дольше 6.5 с
      if (li >= 0) {
        const next = lyrics[li + 1] ? lyrics[li + 1].t : lyrics[li].t + 6.5;
        if (t > lyrics[li].t + Math.min(next - lyrics[li].t, 6.5)) li = -1;
      }
      if (li !== lyricI) showLyric(li);
    }
    requestAnimationFrame(filmTick);
  }
  function startFilm() {
    audio();
    resumeMusic = trackI >= 0 && !player.paused;
    if (resumeMusic) player.pause();
    film.hidden = false;
    film.classList.remove("ending", "paused");
    $("#filmOutroText").classList.remove("show");
    $(".film-outro-actions").classList.remove("show");
    layers.forEach(l => { l.classList.remove("on", "leaving"); l.innerHTML = ""; });
    slideI = -1; lyricI = -1; $("#filmLyric").innerHTML = "";
    // открывающий титр
    const title = $("#filmTitle");
    title.classList.remove("show"); void title.offsetWidth; title.classList.add("show");
    const go = () => {
      per = (filmAudio.duration || FM.slides.length * 8) / FM.slides.length;
      filmAudio.currentTime = 0; filmAudio.muted = muted;
      filmAudio.play().catch(() => {});
      filmOn = true; requestAnimationFrame(filmTick);
    };
    if (filmAudio.readyState >= 1) go(); else filmAudio.addEventListener("loadedmetadata", go, { once: true });
  }
  function endFilm() {
    filmOn = false;
    film.classList.add("ending");
    const h = $("#filmOutroText"); let k = 0;
    h.innerHTML = FM.outro.split(" ").map(w =>
      `<span class="w">${[...w].map(ch => `<span class="ch" style="transition-delay:${2.2 + (k++) * 0.06}s">${ch}</span>`).join("")}</span>`
    ).join(" ");
    setTimeout(() => h.classList.add("show"), 50);
    setTimeout(() => $(".film-outro-actions").classList.add("show"), 2200 + k * 60 + 1500);
    unlock("film", 0);
  }
  function closeFilm() {
    filmOn = false; filmAudio.pause();
    film.hidden = true;
    if (resumeMusic) player.play().catch(() => {});
  }
  filmAudio.addEventListener("ended", endFilm);
  $("#filmStart").addEventListener("click", startFilm);
  $("#filmCover").addEventListener("click", startFilm);
  // ---- панель управления: пауза, перемотка, скорость, скачать ----
  const fcSeek = $("#fcSeek"), mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  let ctrlTimer = 0, seeking = false;
  function showCtrl() {
    film.classList.add("ctrl-on");
    clearTimeout(ctrlTimer);
    ctrlTimer = setTimeout(() => { if (!seeking) film.classList.remove("ctrl-on"); }, 3200);
  }
  function togglePlayFilm() {
    if (film.classList.contains("ending")) return;
    if (filmAudio.paused) { filmAudio.play().catch(() => {}); film.classList.remove("paused"); }
    else { filmAudio.pause(); film.classList.add("paused"); }
    showCtrl();
  }
  const paintFilmCtrl = () => {
    const d = filmAudio.duration || 0, t = filmAudio.currentTime;
    if (!seeking && d) fcSeek.value = Math.round(t / d * 1000);
    fcSeek.style.setProperty("--p", (fcSeek.value / 10) + "%");
    $("#fcTime").textContent = mmss(t); $("#fcDur").textContent = mmss(d);
  };
  filmAudio.addEventListener("timeupdate", paintFilmCtrl);
  filmAudio.addEventListener("loadedmetadata", paintFilmCtrl);
  filmAudio.addEventListener("play", () => icon($("#fcPlay"), "pause"));
  filmAudio.addEventListener("pause", () => icon($("#fcPlay"), "play"));
  $("#fcPlay").addEventListener("click", togglePlayFilm);
  fcSeek.addEventListener("input", () => {
    seeking = true; showCtrl();
    const d = filmAudio.duration || 0;
    fcSeek.style.setProperty("--p", (fcSeek.value / 10) + "%");
    $("#fcTime").textContent = mmss(fcSeek.value / 1000 * d);
  });
  fcSeek.addEventListener("change", () => {
    const d = filmAudio.duration || 0;
    filmAudio.currentTime = Math.min(d - 0.3, fcSeek.value / 1000 * d);
    seeking = false; showCtrl();
  });
  const SPEEDS = [1, 1.25, 1.5];
  $("#fcSpeed").addEventListener("click", () => {
    const r = SPEEDS[(SPEEDS.indexOf(filmAudio.playbackRate) + 1) % SPEEDS.length] || 1;
    filmAudio.playbackRate = r;
    $("#fcSpeed").textContent = String(r).replace(".", ",") + "×";
    showCtrl();
  });
  film.addEventListener("pointermove", e => { if (e.pointerType === "mouse") showCtrl(); });
  film.addEventListener("click", e => {
    if (film.classList.contains("ending") || e.target.closest("button, a, input, .film-ctrl")) return;
    // первое касание показывает панель, следующее — пауза/продолжить
    if (!film.classList.contains("ctrl-on")) { showCtrl(); return; }
    togglePlayFilm();
  });
  $("#filmClose").addEventListener("click", closeFilm);
  $("#filmAgain").addEventListener("click", startFilm);
  $("#filmNext").addEventListener("click", () => { closeFilm(); go(names.indexOf("finale")); });

  // ---- разметка субтитров (через админку) ----
  const lrc = $("#lrc");
  let lrcLines = [], lrcStamps = [], lrcPos = 0, lrcRun = false;
  const fmt = t => `${String(Math.floor(t / 60)).padStart(2, "0")}:${(t % 60).toFixed(2).padStart(5, "0")}`;
  function lrcPaint() {
    $("#lrcNow").textContent = lrcRun ? (lrcLines[lrcPos] ?? "Готово") : "";
    $("#lrcNext").textContent = lrcRun && lrcLines[lrcPos + 1] ? "дальше: " + lrcLines[lrcPos + 1] : "";
    $("#lrcStatus").textContent = lrcRun ? `${lrcStamps.length} из ${lrcLines.length}` : "";
    $("#lrcSave").disabled = lrcStamps.length === 0;
  }
  function lrcFinish() {
    lrcRun = false; filmAudio.pause();
    lyrics = lrcStamps.map((t, k) => ({ t, text: lrcLines[k] }));
    $("#lrcNow").textContent = "Готово. Субтитры уже работают в этом браузере. Скачай файл и положи его в music.";
    $("#lrcNext").textContent = ""; $("#lrcSave").disabled = false;
  }
  $("#lrcStart").addEventListener("click", () => {
    lrcLines = $("#lrcText").value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!lrcLines.length) { $("#lrcNow").textContent = "Сначала вставь слова песни"; return; }
    audio(); if (!player.paused) player.pause();
    lrcStamps = []; lrcPos = 0; lrcRun = true;
    filmAudio.currentTime = 0; filmAudio.muted = false; filmAudio.play().catch(() => {});
    $("#lrcTap").disabled = false; $("#lrcTap").focus();
    lrcPaint();
  });
  function lrcTap() {
    if (!lrcRun) return;
    lrcStamps.push(filmAudio.currentTime);
    lrcPos++;
    if (lrcPos >= lrcLines.length) lrcFinish(); else lrcPaint();
  }
  $("#lrcTap").addEventListener("click", lrcTap);
  document.addEventListener("keydown", e => { if (!lrc.hidden && lrcRun && e.code === "Space") { e.preventDefault(); lrcTap(); } });
  $("#lrcSave").addEventListener("click", () => {
    const body = lrcStamps.map((t, k) => `[${fmt(t)}]${lrcLines[k]}`).join("\n") + "\n";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "text/plain;charset=utf-8" }));
    a.download = "film-lyrics.lrc"; document.body.appendChild(a); a.click(); a.remove();
  });
  $("#lrcClose").addEventListener("click", () => { lrc.hidden = true; if (lrcRun) lrcFinish(); filmAudio.pause(); });
  filmAudio.addEventListener("ended", () => { if (lrcRun) lrcFinish(); });

  // ---------- финал ----------
  let showTimer = null;
  function fireworkShow(n = 14) {
    clearInterval(showTimer);
    let k = 0;
    showTimer = setInterval(() => { firework(); if (++k >= n) clearInterval(showTimer); }, 380);
    rain(140);
  }
  onEnter.finale = () => { fireworkShow(); setTimeout(playBirthdaySong, 600); };
  $("#fireBtn").addEventListener("click", () => fireworkShow(10));
  $("#restartBtn").addEventListener("click", () => go(0));

  // =========================================================
  //  ВСТУПИТЕЛЬНЫЙ ОПРОС
  // =========================================================
  const G = C.gate;
  const gsteps = Object.fromEntries($$(".gstep").map(s => [s.dataset.g, s]));
  const gEnter = {};
  let gcur = "name";
  function gGo(name) {
    gsteps[gcur].classList.remove("active");
    gcur = name;
    gsteps[name].classList.add("active");
    scrollTo({ top: 0 });
    const inp = $("input", gsteps[name]);
    if (inp) setTimeout(() => inp.focus({ preventScroll: true }), 400);
    if (gEnter[name]) gEnter[name]();
  }
  function gMsg(step, text, ok = false) {
    const m = $(".gmsg", gsteps[step]);
    m.textContent = text; m.classList.toggle("ok", ok);
    m.style.animation = "none"; void m.offsetWidth; m.style.animation = "fadeUp .4s ease both";
  }
  function gBad(step, text) {
    const f = $(".gform", gsteps[step]);
    f.classList.remove("bad"); void f.offsetWidth; f.classList.add("bad");
    gMsg(step, text);
  }
  function gGood(step, text, next, delay = 1300) {
    gMsg(step, text, true);
    const [x, y] = centerOf($(".gmsg", gsteps[step])); confetti(x, y, 40, .6);
    $$("button, input", gsteps[step]).forEach(b => (b.disabled = true));
    setTimeout(() => gGo(next), delay);
  }
  function onAnswer(step, fn) {
    $(".gform", gsteps[step]).addEventListener("submit", e => {
      e.preventDefault(); audio();
      fn($("input", gsteps[step]).value.trim());
    });
  }

  onAnswer("name", v => {
    const n = v.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, "");
    if (G.names.includes(n)) gGood("name", "Доступ разрешён", "age");
    else gBad("name", v ? "У нас нет такой именинницы" : "Введите имя");
  });

  const hintBtn = $(".hint-btn", gsteps.age);
  hintBtn.addEventListener("click", () => { hintBtn.textContent = "40 + 1"; hintBtn.classList.add("open"); });
  onAnswer("age", v => {
    if (+v === C.age) gGood("age", "Верно", "feel41");
    else { gBad("age", "Что-то не сходится"); hintBtn.click(); }
  });

  const runYes = $(".runaway", gsteps.feel41);
  const teases = ["Не-а", "Не поймаешь", "Точно?", "Попробуй другую кнопку", "Слишком медленно", "Ну уж нет"];
  let tease = 0, lastFlee = 0;
  function flee(e) {
    if (e && e.cancelable) e.preventDefault();
    const now = performance.now();
    if (now - lastFlee < 120) return;
    lastFlee = now;
    const r = runYes.getBoundingClientRect();
    if (!runYes.classList.contains("flying")) {
      runYes.style.left = r.left + "px"; runYes.style.top = r.top + "px";
      runYes.classList.add("flying"); void runYes.offsetWidth;
    }
    const pad = 16, maxX = innerWidth - r.width - pad, maxY = innerHeight - r.height - pad;
    let x, y, tries = 0;
    do { x = rand(pad, maxX); y = rand(90, maxY); tries++; } while (Math.hypot(x - r.left, y - r.top) < 140 && tries < 20);
    runYes.style.left = x + "px"; runYes.style.top = y + "px";
    gMsg("feel41", teases[tease++ % teases.length]);
  }
  runYes.addEventListener("pointerenter", e => e.pointerType === "mouse" && flee());
  runYes.addEventListener("pointerdown", flee);
  runYes.addEventListener("click", e => { e.preventDefault(); flee(); });
  $(".no", gsteps.feel41).addEventListener("click", () => {
    runYes.style.display = "none";
    gGood("feel41", "Мы так и знали", "feelAge");
  });

  onAnswer("feelAge", v => {
    const n = parseInt(v, 10);
    if (!v || isNaN(n) || n <= 0) gBad("feelAge", "Введите число");
    else if (n >= 30) gBad("feelAge", "Нужно меньше 30");
    else if (n > 20) gBad("feelAge", "Нужно меньше 21");
    else gGood("feelAge", `${n}? Идеально. Так и выглядите.`, "loading", 1500);
  });

  gEnter.loading = () => {
    const lines = [
      "Подключаемся к семейному архиву",
      "Сканируем улыбку",
      "Уровень доброты: 100%",
      "Сверяем с базой самых красивых мам",
      "Ищем фото в архиве: г. Аркалык, 1985–1986",
      "Найдено совпадение"
    ];
    const log = $("#loadLog"), pctEl = $("#loadPct");
    let i = 0, shown = 0;
    const count = target => {
      const s = shown, t0 = performance.now();
      const f = now => {
        const k = Math.min(1, (now - t0) / 900);
        pctEl.textContent = Math.round(s + (target - s) * k);
        if (k < 1) requestAnimationFrame(f); else shown = target;
      };
      requestAnimationFrame(f);
    };
    const tick = () => {
      log.lastElementChild?.classList.add("done");
      const li = document.createElement("li"); li.textContent = lines[i]; log.appendChild(li);
      const pct = Math.round(((i + 1) / lines.length) * 100);
      $("#loadBar").style.width = pct + "%"; count(pct);
      if (++i < lines.length) setTimeout(tick, 1100);
      else { li.classList.add("done"); setTimeout(() => gGo("photo"), 1300); }
    };
    tick();
  };

  $("#babyImg").src = G.babyPhoto;
  $("#babyImg2").src = G.babyPhoto;
  const pYes = $(".yes", gsteps.photo), pNo = $(".no", gsteps.photo);
  const noTexts = ["Ответ «Нет» не принимается", "Посмотрите внимательнее", "Эту улыбку ни с кем не спутать", "Только «Да»"];
  let noCount = 0;
  pNo.addEventListener("click", () => {
    noCount++;
    pYes.style.fontSize = `${17 + noCount * 4}px`;
    pYes.style.padding = `${16 + noCount * 4}px ${26 + noCount * 8}px`;
    pNo.style.fontSize = `${Math.max(11, 17 - noCount * 2)}px`;
    if (noCount >= 4) pNo.style.opacity = ".4";
    gMsg("photo", noTexts[Math.min(noCount - 1, noTexts.length - 1)]);
  });
  pYes.addEventListener("click", () => { audio(); gGo("party"); });

  let partyTimer = null;
  gEnter.party = () => {
    const t = $("#partyTitle"); let k = 0;
    t.innerHTML = G.greeting.split(" ").map(w =>
      `<span class="w">${[...w].map(ch => { k++; return `<span class="ch" style="animation-delay:${k * 0.07}s, ${k * 0.07 + .7}s">${ch}</span>`; }).join("")}</span>`
    ).join(" ");
    const cols = ["#d98a74", "#d4a04f", "#9cc0b4", "#ece2cd", "#b8574a", "#e8c483"];
    const bl = $("#balloons");
    for (let i = 0; i < 14; i++) {
      const b = document.createElement("div"); b.className = "balloon";
      const c = cols[i % cols.length];
      b.style.cssText = `left:${rand(-5, 95)}%;background:${c};animation-duration:${rand(8, 14)}s;animation-delay:${rand(-12, 2)}s;scale:${rand(.7, 1.2)}`;
      bl.appendChild(b);
    }
    playBirthdaySong();
    confetti(W / 2, H * .45, 220, 1.2);
    rain(200);
    let n = 0;
    partyTimer = setInterval(() => {
      firework(); if (n % 2) firework();
      if (n % 6 === 0) rain(80);
      if (++n > 50) clearInterval(partyTimer);
    }, 480);
  };
  $("#partyNext").addEventListener("click", () => {
    clearInterval(partyTimer);
    document.body.classList.remove("gating");
    go(0);
  });

  // =========================================================
  //  АДМИН: пароль «админ», дальше можно прыгать на любой экран
  // =========================================================
  const admin = $("#admin");
  const ADMIN_TARGETS = [
    ["Опрос: имя", "g", "name"], ["Опрос: возраст", "g", "age"], ["Опрос: 41?", "g", "feel41"],
    ["Опрос: ощущение", "g", "feelAge"], ["Анализ", "g", "loading"], ["Детское фото", "g", "photo"],
    ["Праздник", "g", "party"], ["Музыка", "s", "music"], ["Конверт", "s", "intro"], ["Торт", "s", "cake"],
    ["Тест", "s", "quiz"], ["Письмо", "s", "letter"], ["Фильм", "s", "film"], ["Финал", "s", "finale"],
    ["Разметить субтитры", "lrc", ""]
  ];
  let adminOk = false;
  try { adminOk = sessionStorage.getItem("bd-admin") === "1"; } catch {}
  ADMIN_TARGETS.forEach(([label, kind, key]) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label;
    b.addEventListener("click", () => {
      admin.hidden = true;
      audio();
      if (kind === "lrc") { $("#lrc").hidden = false; return; }
      clearInterval(partyTimer); clearInterval(showTimer); parts = [];
      if (kind === "g") {
        document.body.classList.add("gating");
        $$("button, input", gsteps[key]).forEach(x => (x.disabled = false));
        gGo(key);
      } else {
        names.forEach(n => unlocked.add(n));
        document.body.classList.remove("gating");
        go(names.indexOf(key));
      }
    });
    $("#adminGrid").appendChild(b);
  });
  function openAdmin() {
    admin.hidden = false;
    $("#adminForm").hidden = adminOk;
    $("#adminList").hidden = !adminOk;
    if (!adminOk) setTimeout(() => $("#adminPass").focus(), 50);
  }
  $("#adminBtn").addEventListener("click", openAdmin);
  $("#adminClose").addEventListener("click", () => (admin.hidden = true));
  admin.addEventListener("click", e => { if (e.target === admin) admin.hidden = true; });
  $("#adminForm").addEventListener("submit", e => {
    e.preventDefault();
    const v = $("#adminPass").value.trim().toLowerCase();
    if (v === "админ" || v === "admin") {
      adminOk = true;
      try { sessionStorage.setItem("bd-admin", "1"); } catch {}
      openAdmin();
    } else { $("#adminErr").textContent = "Неверный пароль"; $("#adminPass").value = ""; }
  });

  // тёмная «ночь» для праздника и финала, светлая открытка для остального
  function setNight() {
    const night = document.body.classList.contains("gating") ? gcur === "party" : names[idx] === "finale";
    document.body.classList.toggle("night", night);
  }
  const baseGGo = gGo, baseGo = go;
  gGo = n => { baseGGo(n); setNight(); };
  go = i => { baseGo(i); setNight(); };
  $("#partyNext").addEventListener("click", setNight);

  paintProgress();
})();
