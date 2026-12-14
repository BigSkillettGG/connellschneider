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
    if (w.who === "B") rows.push(["Additional camera:", NAME]);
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
    /* Selected moments from the featured edit, in order. */
    [10, 15, 20, 26, 32, 39, 46, 58, 66, 69].forEach(function (sec) {
      var cut = document.createElement("a");
      cut.href = watchLink(pick, sec);
      cut.setAttribute("aria-label", "Play " + pick.title + " from " + clock(sec));
      cut.innerHTML = '<span class="cut__frame"></span><span class="cut__time">' + clock(sec) + '</span>';
      frame(cut.firstChild, pick, sec);
      $("cuts").appendChild(cut);
    });
  }

  /* ---------- opening: live contact sheet, frames he shot alone ---------- */
  var sheet = $("sheet");
  var solo = WORK.filter(function (w) { return w.who === "A" && !w.vertical; });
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
    if (!live || calm || document.hidden || (theater && theater.open)) return;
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
      WORK.forEach(function (w) { w.resetPreview(); w.card.hidden = !inKind(w, k[0]); });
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
    mount(w, start);
  }
  function closeWatch() { stop(); current = null; if (theater.open) theater.close(); }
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
