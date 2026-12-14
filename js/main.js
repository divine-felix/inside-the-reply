/*
 * Inside the Reply · scroll engine
 *
 * How it works (short version, see README for more):
 * 1. The stage (.stage) is fixed to the screen. A tall empty element (#track)
 *    gives the page its scroll length.
 * 2. One GSAP timeline holds the whole "film". ScrollTrigger maps the scroll
 *    position over #track to the timeline's playhead (scrub), so scrolling
 *    down plays it and scrolling up rewinds it.
 * 3. Things that are not simple tweens (typing, streaming text) are driven by
 *    plain "progress" objects that the timeline tweens from 0 to 1. Their
 *    onUpdate writes the DOM, so they rewind correctly too.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var chapters = window.CHAPTERS || [];
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---------- Content that is built from data ---------- */
  var USER_MSG = "What's the weather in Lagos today? Should I carry an umbrella?";
  var AI_MSG = "Light rain is expected in Lagos after 2pm, around 27°C. So yes, carry an umbrella.";
  // Illustrative tokenization. Real tokenizers split text differently.
  var TOKENS = ["What", "'s", " the", " weather", " in", " Lagos", " today", "?", " Should", " I", " carry", " an", " umb", "rella", "?"];
  var TOKEN_IDS = [3923, 596, 279, 9282, 304, 42391, 3432, 30, 12465, 358, 6920, 459, 10215, 21632, 30];
  var COLORS = ["#ff8fa3", "#8f7aa8", "#ffc2cd", "#c9b6dc", "#e06c86"];
  var STREAM = ["Light", " rain", " is", " expected", " in", " Lagos", " after", " 2", "pm", ",", " around", " 27", "°C", ".", " So", " yes", ",", " carry", " an", " umbrella", "."];

  // Captions, nav and text version
  var capWrap = $("#captions"), nav = $("#chapter-nav"), tvList = $("#tv-list");
  chapters.forEach(function (c, i) {
    var el = document.createElement("div");
    el.className = "caption";
    el.innerHTML = '<p class="k"></p><h2></h2><p class="b"></p><div class="fact"></div>';
    el.querySelector(".k").textContent = c.kicker;
    el.querySelector("h2").textContent = c.title;
    el.querySelector(".b").textContent = c.body;
    el.querySelector(".fact").textContent = c.fact;
    capWrap.appendChild(el);

    var li = document.createElement("li");
    var b = document.createElement("button");
    b.type = "button"; b.textContent = c.nav; b.dataset.i = i;
    li.appendChild(b); nav.appendChild(li);

    var t = document.createElement("li");
    t.innerHTML = '<p class="k"></p><h3></h3><p></p><p class="fact"></p>';
    t.querySelector(".k").textContent = c.kicker;
    t.querySelector("h3").textContent = c.title;
    t.querySelector("p:not(.k):not(.fact)").textContent = c.body;
    t.querySelector(".fact").textContent = c.fact;
    tvList.appendChild(t);
  });
  var captions = $$(".caption", capWrap);
  var navBtns = $$("button", nav);

  // Tokens
  $("#sentence").textContent = USER_MSG;
  var tokenRow = $("#token-row");
  TOKENS.forEach(function (t, i) {
    var s = document.createElement("span");
    s.className = "tok";
    s.style.setProperty("--c", COLORS[i % COLORS.length]);
    s.innerHTML = "<span></span><i></i>";
    s.firstChild.textContent = t.replace(/^ /, "·");
    s.lastChild.textContent = TOKEN_IDS[i];
    tokenRow.appendChild(s);
  });

  // Streamed reply
  var streamOut = $("#stream-out");
  STREAM.forEach(function (t) {
    var s = document.createElement("span");
    s.textContent = t;
    streamOut.appendChild(s);
  });
  var streamSpans = $$("span", streamOut);
  var eventSpans = $$("#events span");

  // Neural network drawing (simplified on purpose)
  var net = $("#net"), NS = "http://www.w3.org/2000/svg";
  var layers = [5, 7, 7, 7, 5];
  var nodes = [];
  net.innerHTML = '<defs><linearGradient id="hot" x1="0" x2="1"><stop offset="0" stop-color="#8b7cff"/><stop offset="1" stop-color="#3fe0d0"/></linearGradient></defs>';
  var gLines = document.createElementNS(NS, "g"), gHot = document.createElementNS(NS, "g"), gNodes = document.createElementNS(NS, "g");
  net.appendChild(gLines); net.appendChild(gHot); net.appendChild(gNodes);
  layers.forEach(function (n, li) {
    var x = 90 + li * 150, col = [];
    for (var k = 0; k < n; k++) col.push({ x: x, y: 230 + (k - (n - 1) / 2) * 56 });
    nodes.push(col);
  });
  var seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  var hotByLayer = [];
  for (var li = 0; li < layers.length - 1; li++) {
    hotByLayer.push([]);
    nodes[li].forEach(function (a) {
      nodes[li + 1].forEach(function (b) {
        var l = document.createElementNS(NS, "line");
        l.setAttribute("x1", a.x); l.setAttribute("y1", a.y); l.setAttribute("x2", b.x); l.setAttribute("y2", b.y);
        gLines.appendChild(l);
        if (rnd() < 0.22) {
          var h = l.cloneNode(); h.setAttribute("class", "hot"); h.style.opacity = 0;
          gHot.appendChild(h); hotByLayer[li].push(h);
        }
      });
    });
  }
  var circlesByLayer = nodes.map(function (col) {
    return col.map(function (p) {
      var c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", p.x); c.setAttribute("cy", p.y); c.setAttribute("r", 11);
      gNodes.appendChild(c); return c;
    });
  });
  [["tokens in", 90], ["layers", 390], ["next token", 690]].forEach(function (t) {
    var tx = document.createElementNS(NS, "text");
    tx.setAttribute("x", t[1]); tx.setAttribute("y", 440); tx.setAttribute("text-anchor", "middle");
    tx.textContent = t[0]; net.appendChild(tx);
  });

  /* ---------- Text mode (toggle + reduced motion) ---------- */
  var toggle = $("#mode-toggle");
  function setTextMode(on, jump) {
    root.classList.toggle("text-mode", on);
    toggle.setAttribute("aria-pressed", on ? "true" : "false");
    toggle.textContent = on ? "Animated version" : "Text version";
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    if (jump) window.scrollTo(0, 0);
  }
  toggle.addEventListener("click", function () { setTextMode(!root.classList.contains("text-mode"), true); });
  if (reduceMotion) setTextMode(true, false);

  if (!window.gsap || !window.ScrollTrigger) { setTextMode(true, false); toggle.hidden = true; return; }
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Smooth scrolling ---------- */
  var lenis = null;
  if (!reduceMotion && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- Fit the 1200x760 world into the viewport ---------- */
  var viewport = $("#viewport"), world = $("#world");
  function fit() {
    var r = viewport.getBoundingClientRect();
    var s = Math.min(r.width / 1200, r.height / 760);
    world.style.transform = "scale(" + s + ")";
  }
  fit();
  window.addEventListener("resize", fit);
  ScrollTrigger.addEventListener("refreshInit", fit);

  /* ---------- Progress objects for non-tween effects ---------- */
  var typed = $("#typed"), placeholder = $("#placeholder"), caret = $("#caret"), sendBtn = $("#send-btn");
  var aiText = $("#ai-text");
  var st = { type: 0, sent: 0, reply: 0, stream: 0 };
  function renderChat() {
    var n = Math.round(st.type * USER_MSG.length);
    var showTyping = st.sent < 0.5;
    typed.textContent = showTyping ? USER_MSG.slice(0, n) : "";
    placeholder.style.display = (showTyping && n > 0) ? "none" : "";
    caret.style.display = (showTyping && n > 0) ? "" : "none";
    sendBtn.classList.toggle("ready", showTyping && n > 0);
    $("#bubble-user").textContent = USER_MSG;
    aiText.textContent = AI_MSG.slice(0, Math.round(st.reply * AI_MSG.length));
  }
  function renderStream() {
    var shown = Math.round(st.stream * streamSpans.length);
    streamSpans.forEach(function (s, i) {
      s.style.opacity = i < shown ? 1 : 0;
      s.classList.toggle("hot", i === shown - 1 && st.stream < 1);
    });
    var marks = [0.001, 0.04, 0.25, 0.5, 0.75, 0.97, 0.985, 0.999];
    eventSpans.forEach(function (e, i) {
      var on = st.stream >= marks[i];
      e.style.opacity = on ? 1 : 0;
      e.classList.toggle("on", on);
    });
  }
  renderChat(); renderStream();

  /* ---------- The film ----------
   * Built inside gsap.matchMedia so it is rebuilt with a different layout
   * when the screen crosses the phone breakpoint (900px). */
  var tl = null, trigger = null, labels = {};
  var cables = $$("#cables path");

  function build(narrow) {
    world.classList.toggle("narrow", narrow);
    world.style.width = narrow ? "760px" : "1200px";
    world.style.height = narrow ? "1000px" : "760px";
    fit();
    var base = narrow ? 0.92 : 1;   // laptop is a bit smaller on phones
    labels = {};
    var current = -1;
    tl = gsap.timeline({ defaults: { ease: "power2.inOut", duration: 0.4 } });
    gsap.set("#laptop", { scale: base });

    function caption(i, at) {
      labels[i] = at;
      if (current >= 0) tl.to(captions[current], { autoAlpha: 0, y: -24, duration: 0.25 }, at - 0.3);
      tl.fromTo(captions[i], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.35 }, at);
      current = i;
    }
    function sceneIn(sel, at) { tl.fromTo(sel, { autoAlpha: 0, scale: 0.96 }, { autoAlpha: 1, scale: 1, duration: 0.4 }, at); }
    function sceneOut(sel, at) { tl.to(sel, { autoAlpha: 0, scale: 1.04, duration: 0.35 }, at); }

    // 0 · hero -> type
    tl.to("#hero", { autoAlpha: 0, y: -30, duration: 0.5 }, 0.1);
    caption(0, 0.5);
    tl.to(st, { type: 1, duration: 2, ease: "none", onUpdate: renderChat }, 0.6);

    // 1 · send
    caption(1, 2.9);
    tl.to("#send-btn", { scale: 0.86, duration: 0.15, yoyo: true, repeat: 1, ease: "power1.inOut" }, 3.0);
    tl.to(st, { sent: 1, duration: 0.1, ease: "none", onUpdate: renderChat }, 3.15);
    tl.fromTo("#bubble-user", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 3.2);

    // dive into the screen
    tl.to("#laptop", { scale: 9, duration: 1.4, ease: "power3.in" }, 3.8);
    tl.to("#portal", { opacity: 1, duration: 0.6, ease: "none" }, 4.3);
    tl.to(".bg-grid", { opacity: 1, duration: 0.6 }, 4.7);
    tl.to("#laptop", { autoAlpha: 0, duration: 0.2 }, 5.1);
    tl.to("#inside", { autoAlpha: 1, duration: 0.3 }, 4.9);

    // 2 · tokens
    caption(2, 5.2);
    sceneIn("#s-tokens", 5.0);
    tl.fromTo("#sentence", { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.4 }, 5.1);
    tl.to("#sentence", { autoAlpha: 0, y: -50, duration: 0.4 }, 5.9);
    tl.fromTo(".tok", { autoAlpha: 0, y: 24, scale: 0.9 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.06 }, 6.0);
    tl.fromTo(".tok i", { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.04 }, 6.9);
    sceneOut("#s-tokens", 7.8);

    // 3 · context window (fills sideways on desktop, downwards on phones)
    caption(3, 8.1);
    sceneIn("#s-context", 8.0);
    var grow = narrow ? { scaleY: 1, scaleX: 1 } : { scaleX: 1, scaleY: 1 };
    tl.fromTo(".seg:not(.seg-free)", narrow ? { scaleY: 0, scaleX: 1 } : { scaleX: 0, scaleY: 1 },
      Object.assign(grow, { duration: 0.5, stagger: 0.22, ease: "power3.out" }), 8.3);
    var cap = { v: 0 }, capEl = $("#ctx-count");
    tl.fromTo(cap, { v: 0 }, { v: 1000000, duration: 1.4, ease: "power2.out", onUpdate: function () { capEl.textContent = Math.round(cap.v).toLocaleString("en-US"); } }, 8.3);
    sceneOut("#s-context", 10.4);

    // 4 · model
    caption(4, 10.7);
    sceneIn("#s-model", 10.6);
    tl.fromTo("#net line:not(.hot)", { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: { amount: 0.4 } }, 10.7);
    circlesByLayer.forEach(function (col, i) {
      tl.fromTo(col, { fill: "#2a1b30" }, { fill: "#ff8fa3", duration: 0.25, stagger: 0.03 }, 11.3 + i * 0.3);
      if (hotByLayer[i]) tl.fromTo(hotByLayer[i], { opacity: 0 }, { opacity: 1, duration: 0.25 }, 11.4 + i * 0.3);
    });
    tl.fromTo("#predict", { autoAlpha: 0, x: narrow ? 0 : 30, y: narrow ? 30 : 0 }, { autoAlpha: 1, x: 0, y: 0, duration: 0.4 }, 12.6);
    tl.from(".cand i", { scaleX: 0, duration: 0.5, stagger: 0.1 }, 12.8);
    sceneOut("#s-model", 13.6);

    // 5 · thinking
    caption(5, 13.9);
    sceneIn("#s-think", 13.8);
    tl.fromTo(".think-line", { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: 0.35, stagger: 0.35 }, 14.1);
    sceneOut("#s-think", 15.9);

    // 6 · tools (packets travel sideways on desktop, up and down on phones)
    caption(6, 16.2);
    sceneIn("#s-tools", 16.1);
    tl.from(".node", { autoAlpha: 0, y: 30, duration: 0.4, stagger: 0.15 }, 16.2);
    tl.fromTo("#stop-reason", { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.3 }, 16.8);
    if (narrow) {
      tl.fromTo("#pkt-use", { autoAlpha: 0, y: -80, scale: 0.8 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.6 }, 17.0);
      tl.to("#pkt-use", { y: 120, autoAlpha: 0, duration: 0.5 }, 17.8);
    } else {
      tl.fromTo("#pkt-use", { autoAlpha: 0, x: -120, scale: 0.8 }, { autoAlpha: 1, x: 0, scale: 1, duration: 0.6 }, 17.0);
      tl.to(".wires path", { strokeDashoffset: -140, duration: 1.2, ease: "none" }, 17.0);
      tl.to("#pkt-use", { x: 260, autoAlpha: 0, duration: 0.5 }, 17.8);
    }
    tl.to("#tool-api", { borderColor: "#ff8fa3", backgroundColor: "#3a2232", duration: 0.3 }, 18.0);
    if (narrow) {
      tl.fromTo("#pkt-result", { autoAlpha: 0, y: 100 }, { autoAlpha: 1, y: 0, duration: 0.5 }, 18.3);
      tl.to("#pkt-result", { y: -330, duration: 0.7 }, 18.9);
    } else {
      tl.fromTo("#pkt-result", { autoAlpha: 0, x: 120 }, { autoAlpha: 1, x: 0, duration: 0.5 }, 18.3);
      tl.to("#pkt-result", { x: -470, duration: 0.7 }, 18.9);
    }
    tl.to("#stop-reason", { autoAlpha: 0, duration: 0.2 }, 18.9);
    tl.to("#tool-core", { backgroundColor: "#3a2232", duration: 0.3 }, 19.5);
    sceneOut("#s-tools", 19.9);

    // 7 · MCP
    caption(7, 20.2);
    sceneIn("#s-mcp", 20.1);
    cables.forEach(function (p) { var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
    tl.from("#mcp-host", { autoAlpha: 0, y: 30, duration: 0.4 }, 20.2);
    tl.to(cables, { strokeDashoffset: 0, duration: 0.7, stagger: 0.12, ease: "power2.out" }, 20.6);
    tl.fromTo(".server", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.12 }, 21.0);
    tl.fromTo(".prim", { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.15 }, 21.6);
    tl.fromTo("#usbc", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 22.2);
    sceneOut("#s-mcp", 22.9);

    // 8 · features
    caption(8, 23.2);
    sceneIn("#s-features", 23.1);
    tl.fromTo(".feat", { autoAlpha: 0, y: 30, rotateX: -20 }, { autoAlpha: 1, y: 0, rotateX: 0, duration: 0.4, stagger: 0.1 }, 23.2);
    sceneOut("#s-features", 24.9);

    // 9 · streaming
    caption(9, 25.2);
    sceneIn("#s-stream", 25.1);
    tl.fromTo(st, { stream: 0 }, { stream: 1, duration: 2.2, ease: "none", onUpdate: renderStream }, 25.3);
    sceneOut("#s-stream", 27.8);

    // 10 · back to the laptop
    caption(10, 28.2);
    tl.to("#inside", { autoAlpha: 0, duration: 0.3 }, 28.0);
    tl.to("#laptop", { autoAlpha: 1, duration: 0.2 }, 28.0);
    tl.to("#laptop", { scale: base, duration: 1.2, ease: "power3.out" }, 28.0);
    tl.to("#portal", { opacity: 0, duration: 0.5, ease: "none" }, 28.3);
    tl.to(".bg-grid", { opacity: 0, duration: 0.5 }, 28.4);
    tl.fromTo("#bubble-ai", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 29.2);
    tl.fromTo(st, { reply: 0 }, { reply: 1, duration: 1.4, ease: "none", onUpdate: renderChat }, 29.4);

    // finale
    tl.to(captions[10], { autoAlpha: 0, y: -24, duration: 0.3 }, 31.4);
    tl.to("#viewport", { autoAlpha: 0.18, scale: 0.94, duration: 0.5 }, 31.4);
    tl.fromTo("#finale", { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.5 }, 31.7);
    tl.to({}, { duration: 0.8 }, 32.2); // hold at the end

    trigger = ScrollTrigger.create({
      trigger: "#track",
      start: "top top",
      end: "bottom bottom",
      animation: tl,
      scrub: 0.6,
      onUpdate: function (self) {
        $("#progress-bar").style.transform = "scaleX(" + self.progress + ")";
        var t = tl.duration() * self.progress, active = -1;
        Object.keys(labels).forEach(function (k) { if (t >= labels[k] - 0.35) active = +k; });
        navBtns.forEach(function (b, i) { b.classList.toggle("active", i === active); });
      },
      onLeave: function () { $("#story").classList.add("done"); },
      onEnterBack: function () { $("#story").classList.remove("done"); }
    });
  }

  var mm = gsap.matchMedia();
  mm.add({ narrow: "(max-width: 900px)", wide: "(min-width: 901px)" }, function (ctx) {
    build(!!ctx.conditions.narrow);
  });

  // Chapter nav: jump to the moment each caption is fully visible
  navBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      if (!tl || !trigger) return;
      var at = labels[+b.dataset.i] + 0.4;
      var y = trigger.start + (trigger.end - trigger.start) * (at / tl.duration());
      if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: "smooth" });
    });
  });

  window.addEventListener("load", function () { fit(); ScrollTrigger.refresh(); });
})();
