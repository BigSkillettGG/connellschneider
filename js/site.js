/* Connell Schneider site. Data comes from js/work.js (window.WORK). No libraries. */
(function () {
  var WORK = window.WORK || [];
  var $ = function (id) { return document.getElementById(id); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NAME = "Connell Schneider";
  var bySlug = {};
  WORK.forEach(function (w) { bySlug[w.slug] = w; });

  function clock(sec) { var m = Math.floor(sec / 60), s = Math.floor(sec % 60); return m + ":" + (s < 10 ? "0" : "") + s; }
  function ratio(w) { return w.ca || (w.vertical ? 4 / 5 : 16 / 9); }
  /* where frame f sits in a strip of n frames drawn z times wider than the box */
  function fx(f, n, z) { return n * z > 1 ? (f * z + (z - 1) / 2) / (n * z - 1) * 100 : 0; }
  /* All three views share the same credits, including the featured video. */
  function credits(w, view) {
    var rows = [];
    if (w.who === "A") rows.push(["Shot by:", NAME]);
    rows.push(["Edited by:", NAME]);
    if (w.wrote) rows.push(["Written by:", NAME]);
    if (view === "player" && w.slug !== "reel") rows.push(["Made for", "Alabama Athletics, Crimson Tide Productions"]);
    if (view !== "card") rows.push(["Runtime", clock(w.dur)]);
    return rows.map(function (r) {
      return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>";
    }).join("");
  }

  /* ---------- a clip: poster + scrub frames + playhead ---------- */
  function dressClip(el, w) {
    var fa = w.tw / w.th, ca = ratio(w), zx = ca < fa ? fa / ca * 1.02 : 1, zy = ca > fa ? ca / fa * 1.02 : 1;
    el.style.setProperty("--ar", ca.toFixed(4));
    el.style.backgroundImage = "url(assets/posters/" + w.slug + ".jpg)";
    el.innerHTML = '<span class="clip__scrub" style="--n:' + w.cols + ";--zx:" + zx.toFixed(4) + ";--zy:" + zy.toFixed(4) + ';background-image:url(assets/sprites/' + w.slug + '.jpg)"></span>' +
      '<span class="clip__head"></span><span class="clip__time tc">0:00</span><span class="clip__play"><i class="tri"></i></span>';
    var scrub = el.children[0], time = el.children[2];
    if (el.classList.contains("clip--wide")) return; // the big featured frame stays sharp; small thumbnails scrub
    el.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      var r = el.getBoundingClientRect(), p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      var f = Math.min(w.frames - 1, Math.floor(p * w.frames));
      scrub.style.backgroundPosition = fx(f, w.cols, zx) + "% 50%";
      el.style.setProperty("--px", (p * 100) + "%");
      time.textContent = clock(p * w.dur);
      el.classList.add("is-scrub");
    });
    el.addEventListener("pointerleave", function () { el.classList.remove("is-scrub"); });
  }
  var featured = document.querySelector(".feature .clip[data-slug]");
  if (featured) {
    var pick = bySlug[featured.dataset.slug];
    dressClip(featured, pick);
    $("feature-credits").innerHTML = credits(pick, "feature");
  }

  /* ---------- opening: live contact sheet, frames he shot alone ---------- */
  var sheet = $("sheet");
  var solo = WORK.filter(function (w) { return w.who !== "C" && !w.vertical; });
  var cells = [];
  function buildSheet() {
    var W = sheet.clientWidth, H = sheet.clientHeight;
    var c = Math.max(4, Math.min(12, Math.round(W / 190)));
    var rows = Math.ceil(H / ((W / c) * 9 / 16)) + 1;
    sheet.style.setProperty("--c", c);
    sheet.innerHTML = ""; cells = [];
    for (var y = 0; y < rows; y++) for (var x = 0; x < c; x++) {
      var w = solo[(x * 3 + y * 5 + (x * y) % 7) % solo.length];
      var el = document.createElement("i");
      var cell = { el: el, w: w, f: Math.floor(Math.random() * w.frames), z: Math.max(1, ratio(w) / (w.tw / w.th) * 1.03) };
      el.style.cssText = "--x:" + x + ";--y:" + y + ";--n:" + w.cols + ";--zx:" + cell.z.toFixed(4) + ";--zy:" + cell.z.toFixed(4) + ";background-image:url(assets/sprites/" + w.slug + ".jpg)";
      paint(cell); sheet.appendChild(el); cells.push(cell);
    }
  }
  function paint(c) { c.el.style.backgroundPosition = fx(c.f, c.w.cols, c.z) + "% 50%"; }
  var live = true;
  function tick() {
    if (!live || calm || document.hidden) return;
    for (var i = 0; i < Math.ceil(cells.length / 7); i++) {
      var c = cells[Math.floor(Math.random() * cells.length)];
      c.f = (c.f + 1) % c.w.frames; paint(c);
    }
  }
  if (sheet && solo.length) {
    buildSheet(); setInterval(tick, 140);
    var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(buildSheet, 200); });
    new IntersectionObserver(function (e) { live = e[0].isIntersecting; }).observe(sheet);
  }

  /* the wall lights up around the pointer */
  var open = document.querySelector(".open");
  if (open && !calm) {
    open.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      var r = open.getBoundingClientRect();
      open.style.setProperty("--mx", (e.clientX - r.left) + "px"); open.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
    open.addEventListener("pointerleave", function () { open.style.setProperty("--mx", "-999px"); });
  }

  /* top bar turns solid after the opening */
  var bar = $("bar");
  function onScroll() { bar.classList.toggle("is-solid", scrollY > innerHeight * 0.7); }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- the bin ---------- */
  var grid = $("grid"), filters = $("filters");
  var KINDS = [["all", "All"], ["hype", "Hype videos"], ["recap", "Recaps"], ["player", "Player highlights"]];
  function inKind(w, k) {
    if (k === "all") return true;
    var kind = w.kind.toLowerCase();
    return k === "hype" ? kind.indexOf("hype") > -1 : k === "recap" ? kind.indexOf("recap") > -1 : kind.indexOf("player") > -1;
  }
  WORK.forEach(function (w) {
    var a = document.createElement("a");
    a.className = "card"; a.href = "#watch/" + w.slug; a.style.setProperty("--a", ratio(w).toFixed(4));
    a.innerHTML = '<span class="clip" aria-hidden="true"></span>' +
      '<p class="card__t"><span>' + w.title + '</span><span class="card__time">' + clock(w.dur) + '</span></p>' +
      '<dl class="card__m">' + credits(w, "card") + '</dl>';
    dressClip(a.firstChild, w); w.card = a; grid.appendChild(a);
  });
  KINDS.forEach(function (k, i) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = k[1]; b.setAttribute("aria-pressed", i === 0);
    b.addEventListener("click", function () {
      if (b.getAttribute("aria-pressed") === "true") return;
      filters.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      WORK.forEach(function (w) { w.card.hidden = !inKind(w, k[0]); });
      if (!calm && grid.animate) grid.animate([{ opacity: .65, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: "ease-out" });
    });
    filters.appendChild(b);
  });

  /* ---------- theater: the site's own player, files in assets/video ---------- */
  var theater = $("theater"), screen = $("screen"), current = null, vid = null;
  function stop() {
    if (vid) { var v = vid; vid = null; v.pause(); v.removeAttribute("src"); v.load(); }
    screen.innerHTML = "";
  }
  function embed(w) { // only if a video file will not load: Adobe's player (it starts muted)
    stop();
    screen.innerHTML = '<iframe title="' + w.title + '" allow="autoplay; fullscreen" allowfullscreen src="https://www-ccv.adobe.io/v1/player/ccv/' + w.id + '/embed?bgcolor=%23000000&api_key=BehancePro2View&autoplay=true"></iframe>';
  }
  function mount(w) {
    stop();
    var v = vid = document.createElement("video");
    v.controls = true; v.playsInline = true; v.preload = "auto";
    v.setAttribute("controlslist", "nodownload");
    v.setAttribute("aria-label", w.title);
    v.poster = "assets/posters/" + w.slug + ".jpg";
    v.src = "assets/video/" + w.slug + ".mp4";
    v.addEventListener("error", function () { if (vid === v) embed(w); });
    screen.appendChild(v);
    v.focus({ preventScroll: true });
    var p = v.play(); // opened by a click, so it may start with sound
    if (p && p.catch) p.catch(function (err) {
      if (vid !== v || !err || err.name !== "NotAllowedError") return;
      // opened from a pasted link: the browser wants one click before sound
      var go = document.createElement("button");
      go.type = "button"; go.className = "theater__go"; go.setAttribute("aria-label", "Play " + w.title); go.innerHTML = '<i class="tri"></i>';
      go.addEventListener("click", function () { v.play(); });
      v.addEventListener("play", function () { go.remove(); }, { once: true });
      screen.appendChild(go);
    });
  }
  function openWatch(slug) {
    var w = bySlug[slug]; if (!w) return;
    if (current === w && theater.open) return;
    current = w;
    screen.style.setProperty("--ar", w.vertical ? "4/5" : "16/9");
    theater.classList.toggle("is-vert", !!w.vertical);
    $("ttitle").textContent = w.title;
    $("tslate").innerHTML = credits(w, "player");
    $("copy").textContent = "Copy link";
    if (!theater.open) theater.showModal();
    mount(w);
  }
  function closeWatch() { stop(); current = null; if (theater.open) theater.close(); }
  /* open straight from the click (not from the address change), so the browser lets the sound start */
  function show(slug, push) {
    if (!bySlug[slug]) return;
    history[push ? "pushState" : "replaceState"](null, "", location.pathname + location.search + "#watch/" + slug);
    openWatch(slug);
  }
  function step(d) { if (!current) return; var i = WORK.indexOf(current); show(WORK[(i + d + WORK.length) % WORK.length].slug, false); }
  function route() {
    var m = location.hash.match(/^#watch\/([\w-]+)/);
    if (m) openWatch(m[1]); else closeWatch();
  }
  function leave() { history.replaceState(null, "", location.pathname + location.search + "#work"); closeWatch(); }
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href^="#watch/"]') : null;
    if (!a) return;
    e.preventDefault(); show(a.getAttribute("href").slice(7), true);
  });
  $("close").addEventListener("click", leave);
  $("prev").addEventListener("click", function () { step(-1); });
  $("next").addEventListener("click", function () { step(1); });
  $("copy").addEventListener("click", function () {
    var b = this; navigator.clipboard.writeText(location.href).then(function () { b.textContent = "Link copied"; });
  });
  theater.addEventListener("cancel", function (e) { e.preventDefault(); leave(); });
  theater.addEventListener("click", function (e) { if (e.target === theater) leave(); });
  theater.addEventListener("keydown", function (e) {
    if (e.target === vid) return; // with the video in focus the arrows scrub it and space pauses
    if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1);
  });
  addEventListener("hashchange", route); addEventListener("popstate", route); route();

  /* hide the headshot frame and resume button until their files exist */
  var img = document.querySelector("#pic img");
  if (img) { var gone = function () { $("about").classList.add("no-pic"); }; img.addEventListener("error", gone); if (img.complete && !img.naturalWidth) gone(); }
  var res = $("resume");
  if (res && location.protocol !== "file:") fetch(res.href, { method: "HEAD" }).then(function (r) { if (!r.ok) res.hidden = true; }).catch(function () { res.hidden = true; });
})();
