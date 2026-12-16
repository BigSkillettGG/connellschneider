/* Connell Schneider site. Data comes from js/work.js (window.WORK). No libraries. */
(function () {
  var WORK = window.WORK || [];
  var $ = function (id) { return document.getElementById(id); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NAME = "Connell Schneider";
  var bySlug = {};
  WORK.forEach(function (w) { bySlug[w.slug] = w; });

  /* entrances: headings, timeline entries and skills settle in the first time they are seen */
  var rv = document.querySelectorAll("[data-rv]");
  document.documentElement.classList.add("js");
  if (calm || !("IntersectionObserver" in window)) {
    rv.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var arrive = function (entries, watcher) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in"); watcher.unobserve(e.target);
      });
    };
    var seen = new IntersectionObserver(arrive, { rootMargin: "0px 0px -10% 0px", threshold: .1 });
    // The favorite labels and section headers wait until they are well up the screen, so their shimmer is not missed at the bottom edge.
    var seenLabel = new IntersectionObserver(arrive, { rootMargin: "0px 0px -28% 0px", threshold: .1 });
    rv.forEach(function (el) { (el.matches(".feature__tag, .h2") ? seenLabel : seen).observe(el); });
    // On a tall screen the last header may never climb that far, so the bottom of the page brings it in.
    var foot = document.querySelector(".contact .h2[data-rv]");
    var atEnd = function () {
      if (innerHeight + scrollY < document.documentElement.scrollHeight - 60) return;
      foot.classList.add("is-in"); seenLabel.unobserve(foot); removeEventListener("scroll", atEnd);
    };
    if (foot) addEventListener("scroll", atEnd, { passive: true });
  }

  function clock(sec) { var m = Math.floor(sec / 60), s = Math.floor(sec % 60); return m + ":" + (s < 10 ? "0" : "") + s; }
  function ratio(w) { return w.ca || (w.vertical ? 4 / 5 : 16 / 9); }
  /* Map a frame to a background position, allowing a 1% bleed at the edges. */
  function fx(f, n, z) { return n * z > 1 ? (f * z + (z - 1) / 2) / (n * z - 1) * 100 : 0; }
  /* All three views share the same credits, including the featured video. */
  function credits(w, view) {
    var rows = [];
    if (w.who === "A") rows.push(["Shot by:", NAME]);
    if (w.who === "B") rows.push(["Selected shots filmed by:", NAME]);
    rows.push(["Edited by:", NAME]);
    if (w.wrote) rows.push(["Written by:", NAME]);
    if (view === "player" && w.slug !== "reel") rows.push(["Made for", "Alabama Athletics, Crimson Tide Productions"]);
    if (view !== "card") rows.push(["Runtime", clock(w.dur)]);
    return rows.map(function (r) {
      return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>";
    }).join("");
  }

  /* The preview sheets are sampled once per second, ten frames per row. */
  function second(w, value) {
    return Math.max(0, Math.min(w.dur - 1, Math.floor(value) || 0));
  }
  function frame(el, w, sec) {
    var rows = Math.ceil(w.dur / 10);
    if (!el.style.backgroundImage) {
      el.style.backgroundImage = "url(assets/sprites/" + w.slug + "-seek.webp)";
      el.style.backgroundSize = "1000% " + rows * 100 + "%";
    }
    el.style.backgroundPosition = (sec % 10) * 100 / 9 + "% " + Math.floor(sec / 10) * 100 / Math.max(1, rows - 1) + "%";
  }
  function watchLink(w, sec) {
    return "#watch/" + w.slug + (sec ? "?t=" + sec : "");
  }

  /* ---------- a clip: poster + scrub frames + playhead ---------- */
  function dressClip(el, w) {
    var wide = el.classList.contains("clip--wide");
    el.style.setProperty("--ar", ratio(w).toFixed(4));
    el.style.backgroundImage = "url(assets/posters/" + w.slug + ".jpg)";
    el.innerHTML = '<span class="clip__play"><i class="tri"></i></span>';
    if (wide) return;

    var card = el.parentNode;
    el.insertAdjacentHTML("afterbegin", '<span class="clip__scrub"></span><span class="clip__head"></span><span class="clip__time tc"></span>');
    var scrub = el.children[0], time = el.children[2], selected = null, touch = null, dragged = false;
    var play = el.querySelector(".clip__play");
    play.title = "Play from the beginning";
    function clear() {
      selected = null;
      el.classList.remove("is-scrub");
      card.href = watchLink(w, 0);
      card.removeAttribute("aria-label");
    }
    function preview(value, position) {
      var sec = second(w, value);
      el.style.setProperty("--px", (position == null ? sec / w.dur : position) * 100 + "%");
      if (selected === sec) return;
      selected = sec;
      frame(scrub, w, sec);
      time.textContent = clock(sec);
      card.href = watchLink(w, sec);
      card.setAttribute("aria-label", "Play " + w.title + " from " + clock(sec));
      el.classList.add("is-scrub");
    }
    function atPointer(e) {
      var r = el.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      preview(p * w.dur, p);
    }
    el.addEventListener("pointerdown", function (e) {
      dragged = false;
      if (e.pointerType === "touch") touch = { x: e.clientX, y: e.clientY };
      else if (play.contains(e.target)) clear();
      else atPointer(e);
    });
    el.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") {
        if (!touch) return;
        var dx = Math.abs(e.clientX - touch.x), dy = Math.abs(e.clientY - touch.y);
        if (!dragged && (dx < 8 || dx < dy)) return;
        dragged = true;
      } else if (play.contains(e.target)) {
        clear(); return;
      }
      atPointer(e);
    });
    el.addEventListener("pointerup", function () { touch = null; });
    el.addEventListener("pointercancel", function () { touch = null; dragged = false; clear(); });
    el.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") clear(); });
    card.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape") clear();
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      preview((selected || 0) + (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 5 : 1));
    });
    card.addEventListener("blur", clear);
    card.addEventListener("click", function (e) {
      if (dragged && e.detail) {
        dragged = false; e.preventDefault(); return;
      }
      if (e.detail && (!el.contains(e.target) || play.contains(e.target))) clear();
    });
    w.resetPreview = clear;
  }
  var featured = document.querySelector(".feature .clip[data-slug]");
  if (featured) {
    var pick = bySlug[featured.dataset.slug];
    dressClip(featured, pick);
    $("feature-credits").innerHTML = credits(pick, "feature");
  }

  /* The favorite shot: silent, so it plays by itself while it is on screen. It waits for a click
     when the visitor asks for less motion or to save data, or when the browser blocks autoplay. */
  var shot = $("shot"), shotVideo = shot && shot.querySelector("video"), shotSeen = false;
  var shotWanted = !calm && !(navigator.connection && navigator.connection.saveData);
  function syncShot() {
    if (!shotVideo) return;
    if (!shotWanted || !shotSeen || theater.open) { shotVideo.pause(); return; }
    if (!shotVideo.src) shotVideo.src = "assets/video/walk-of-champions" + (matchMedia("(max-width:640px)").matches ? "-720" : "") + ".mp4";
    var p = shotVideo.play();
    if (p && p.catch) p.catch(function (err) { if (err && err.name === "NotAllowedError") shotWanted = false; });
  }
  if (shot) {
    var shotButton = shot.querySelector("button");
    var paintShot = function () {
      shot.classList.toggle("is-playing", !shotVideo.paused);
      shotButton.setAttribute("aria-label", shotVideo.paused ? "Play clip" : "Pause clip");
    };
    shotVideo.muted = true;
    shotVideo.addEventListener("play", paintShot); shotVideo.addEventListener("pause", paintShot);
    shotButton.addEventListener("click", function () { shotWanted = shotVideo.paused; shotSeen = true; syncShot(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) {
      shotSeen = e[e.length - 1].isIntersecting; syncShot();
    }, { threshold: .25 }).observe(shot);
  }

  /* The opening uses a 9 x 8 sheet of 72 handpicked frames, all from footage Connell shot.
     Frame 0 is his chest-bump shot from the SEC opener; it holds its place while the rest trade.
     The first frames are composed for the space above and to the right of the name. */
  var sheet = $("sheet"), cells = [], live = true;
  var positions = Array.from({ length: 72 }, function (_, n) {
    return fx(n % 9, 9, 1.01) + "% " + fx(Math.floor(n / 9), 8, 1.01) + "%";
  });
  var deck = [], cursor = 0, nextCut = 0;
  function buildSheet() {
    var W = sheet.clientWidth, H = sheet.clientHeight;
    var cols = Math.max(4, Math.min(12, Math.round(W / 190)));
    var rowHeight = (W - (cols - 1) * 2) / cols * 9 / 16 + 2;
    var rows = Math.ceil((H + 2) / rowHeight);
    if (sheet.style.getPropertyValue("--c") === String(cols) && cells.length === cols * rows) return;
    sheet.style.setProperty("--c", cols);
    var fragment = document.createDocumentFragment();
    cells = [];
    var focusY = Math.max(1, Math.round(rows * .21) - 1);
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var el = document.createElement("i");
      el.style.cssText = "--x:" + x + ";--y:" + y;
      fragment.appendChild(el);
      var dx = x - (cols - 1.92), dy = y - focusY - .18;
      cells.push({ el: el, distance: dx * dx + dy * dy });
    }
    cells.sort(function (a, b) { return a.distance - b.distance; });
    // Include spare frames in the rotation even on small screens.
    deck = Array.from({ length: Math.max(cells.length, positions.length) }, function (_, i) {
      return i % positions.length;
    });
    cells.forEach(function (cell, index) { cell.el.style.backgroundPosition = positions[deck[index]]; });
    sheet.replaceChildren(fragment);
    cursor = deck.length - 1;
    nextCut = performance.now() + 3200;
  }
  function tick() {
    if (!live || calm || document.hidden || (theater && theater.open) || performance.now() < nextCut) return;
    // Trade complete frames, keeping frame 0 in the opening composition.
    var other = 1 + Math.floor(Math.random() * (deck.length - 1));
    var a = cursor, b = other;
    cursor = cursor > 1 ? cursor - 1 : deck.length - 1;
    if (a === b || deck[a] === deck[b]) return;
    var tmp = deck[a]; deck[a] = deck[b]; deck[b] = tmp;
    if (cells[a]) cells[a].el.style.backgroundPosition = positions[deck[a]];
    if (cells[b]) cells[b].el.style.backgroundPosition = positions[deck[b]];
  }
  if (sheet) {
    buildSheet();
    if (!calm) setInterval(tick, 220);
    var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(buildSheet, 180); });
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
      WORK.forEach(function (w) { w.resetPreview(); w.card.hidden = !inKind(w, k[0]); });
      justify();
      if (!calm && grid.animate) grid.animate([{ opacity: .65, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: "ease-out" });
    });
    filters.appendChild(b);
  });

  /* Rows: split the visible videos into balanced rows that each fill the width,
     so no video is left alone on a row with dead space beside it. */
  var TRIO = ["track-ncaa-indoor", "xc-ncaa", "xc-sec"];
  function span(list) { return list.reduce(function (t, w) { return t + ratio(w); }, 0); }
  function split(items, target, W) {
    var n = items.length, P = [0], cost = [], cut = [], rows = [], i, j, m;
    if (!n) return rows;
    items.forEach(function (w, x) { P[x + 1] = P[x] + ratio(w); });
    var k = Math.max(1, Math.min(n, Math.round(P[n] * target / W))), ideal = P[n] / k;
    for (j = 0; j <= k; j++) { cost[j] = []; cut[j] = []; for (i = 0; i <= n; i++) cost[j][i] = Infinity; }
    cost[0][0] = 0;
    for (j = 1; j <= k; j++) for (i = j; i <= n; i++) for (m = j - 1; m < i; m++) {
      var s = P[i] - P[m], c = cost[j - 1][m] + (s - ideal) * (s - ideal) + 1e-4 * s * (k - j);
      if (c < cost[j][i]) { cost[j][i] = c; cut[j][i] = m; }
    }
    for (j = k, i = n; j > 0; j--) { m = cut[j][i]; rows.unshift(items.slice(m, i)); i = m; }
    return rows;
  }
  var lastWidth = -1;
  function justify() {
    grid.querySelectorAll(".grid__fill").forEach(function (f) { f.remove(); });
    WORK.forEach(function (w) { w.card.style.flex = ""; });
    var shown = WORK.filter(function (w) { return !w.card.hidden; });
    var single = matchMedia("(max-width:30rem)").matches;
    grid.classList.toggle("is-just", !single);
    lastWidth = grid.clientWidth;
    if (single || !shown.length) return;
    var W = lastWidth, gap = parseFloat(getComputedStyle(grid).columnGap) || 14;
    var target = Math.max(250, Math.min(330, innerWidth * .21)), cap = target * 1.7;
    // The track recap and both cross country recaps share the last row when all three are showing.
    var tail = shown.slice(-3);
    var keep = shown.length > 5 && tail.every(function (w, x) { return w.slug === TRIO[x]; }) && (W - 2 * gap) / span(tail) >= 200;
    var rows = split(keep ? shown.slice(0, -3) : shown, target, W);
    if (keep) rows.push(tail);
    rows.forEach(function (row, r) {
      var total = span(row), between = (row.length - 1) * gap, tall = (W - between) / total > cap;
      row.forEach(function (w) {
        var a = ratio(w);
        w.card.style.flex = tall ? "0 0 " + (a * cap).toFixed(1) + "px"
          : a.toFixed(3) + " 1 calc(" + (a / total * 100).toFixed(4) + "% - " + (between * a / total + .5).toFixed(2) + "px)";
      });
      if (tall && r < rows.length - 1) {
        var fill = document.createElement("i"); fill.className = "grid__fill";
        row[row.length - 1].card.after(fill);
      }
    });
  }
  justify();
  if (window.ResizeObserver) new ResizeObserver(function () { if (grid.clientWidth !== lastWidth) justify(); }).observe(grid);
  else addEventListener("resize", justify);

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
  function mount(w, start) {
    stop();
    var v = vid = document.createElement("video");
    v.controls = true; v.playsInline = true; v.preload = "auto";
    v.setAttribute("controlslist", "nodownload");
    v.setAttribute("aria-label", w.title);
    if (start) {
      // Bridge buffering with the selected frame. Keep play() inside the original user gesture.
      var still = document.createElement("span");
      still.className = "theater__still";
      still.style.aspectRatio = ratio(w);
      frame(still, w, start);
      screen.appendChild(still);
      function reveal() { still.remove(); }
      v.addEventListener("loadedmetadata", function () {
        if (vid !== v) return;
        v.currentTime = Math.min(start, Math.max(0, v.duration - 0.1));
      }, { once: true });
      v.addEventListener("seeked", reveal, { once: true });
      v.addEventListener("playing", reveal, { once: true });
    } else {
      v.poster = "assets/posters/" + w.slug + ".jpg";
    }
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
  function openWatch(slug, start) {
    var w = bySlug[slug]; if (!w) return;
    start = second(w, start);
    if (current === w && theater.open) {
      if (vid && vid.readyState && vid.currentTime !== start) vid.currentTime = start;
      return;
    }
    current = w;
    screen.style.setProperty("--ar", w.vertical ? "4/5" : "16/9");
    theater.classList.toggle("is-vert", !!w.vertical);
    $("ttitle").textContent = w.title;
    $("tslate").innerHTML = credits(w, "player");
    $("copy").textContent = "Copy link";
    if (!theater.open) theater.showModal();
    syncShot();
    mount(w, start);
  }
  function closeWatch() { stop(); current = null; if (theater.open) { theater.close(); syncShot(); } }
  /* open straight from the click (not from the address change), so the browser lets the sound start */
  function show(slug, push, start) {
    if (!bySlug[slug]) return;
    history[push ? "pushState" : "replaceState"](null, "", location.pathname + location.search + watchLink(bySlug[slug], start));
    openWatch(slug, start);
  }
  function step(d) { if (!current) return; var i = WORK.indexOf(current); show(WORK[(i + d + WORK.length) % WORK.length].slug, false); }
  function watchTarget(hash) {
    return hash.match(/^#watch\/([\w-]+)(?:\?t=(\d+))?$/);
  }
  function route() {
    var m = watchTarget(location.hash);
    if (m) openWatch(m[1], Number(m[2]) || 0); else closeWatch();
  }
  function leave() { history.replaceState(null, "", location.pathname + location.search + "#work"); closeWatch(); }
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href^="#watch/"]') : null;
    if (!a) return;
    var target = watchTarget(a.hash);
    if (!target || !bySlug[target[1]]) return;
    e.preventDefault(); show(target[1], true, Number(target[2]) || 0);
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
