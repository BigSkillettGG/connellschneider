/* Connell Schneider site. Data comes from js/work.js (window.WORK). No libraries. */
(function () {
  var WORK = window.WORK || [];
  var $ = function (id) { return document.getElementById(id); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NAME = "Connell Schneider";
  var bySlug = {};
  WORK.forEach(function (w) { bySlug[w.slug] = w; });

  function clock(sec) { var m = Math.floor(sec / 60), s = Math.floor(sec % 60); return m + ":" + (s < 10 ? "0" : "") + s; }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function ratio(w) { return w.ca || (w.vertical ? 4 / 5 : 16 / 9); }
  /* where frame f sits in a strip of n frames drawn z times wider than the box */
  function fx(f, n, z) { return n * z > 1 ? (f * z + (z - 1) / 2) / (n * z - 1) * 100 : 0; }
  function credits(w) {
    var rows = [];
    if (w.who === "W") rows.push(["Written by", NAME]);
    if (w.narr) rows.push(["Narrated by", w.narr]);
    rows.push(["Shot by", w.who === "C" ? NAME + " and the Crimson Tide Productions crew" : NAME]);
    rows.push(["Edited by", NAME]);
    return rows;
  }
  function shortCredit(w) {
    if (w.who === "W") return "Written, shot and edited by Connell";
    if (w.who === "A") return "Shot and edited by Connell";
    return "Edited by Connell, shot with the CTP crew";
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
  document.querySelectorAll(".clip[data-slug]").forEach(function (el) { var w = bySlug[el.dataset.slug]; if (w) dressClip(el, w); });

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

  /* timecode counts up to the total runtime of the work on the site */
  var total = WORK.reduce(function (a, w) { return a + w.dur; }, 0), tc = $("tc");
  function showTc(sec) { tc.textContent = "00:" + two(Math.floor(sec / 60)) + ":" + two(Math.floor(sec % 60)) + ":" + two(Math.floor((sec % 1) * 24)); }
  if (tc) {
    if (calm) showTc(total); else {
      var t0 = null, D = 1500, wait = 1500;
      requestAnimationFrame(function step(t) {
        if (t0 === null) t0 = t;
        var p = Math.min(1, Math.max(0, (t - t0 - wait) / D)), e = 1 - Math.pow(1 - p, 3);
        showTc(total * e); if (p < 1) requestAnimationFrame(step);
      });
    }
  }

  /* top bar turns solid after the opening */
  var bar = $("bar");
  function onScroll() { bar.classList.toggle("is-solid", scrollY > innerHeight * 0.7); }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- the bin ---------- */
  var grid = $("grid"), filters = $("filters");
  var KINDS = [["all", "All"], ["hype", "Hype videos"], ["recap", "Recaps"], ["player", "Player highlights"], ["solo", "Shot solo"]];
  function inKind(w, k) {
    if (k === "all") return true;
    if (k === "solo") return w.who !== "C";
    var kind = w.kind.toLowerCase();
    return k === "hype" ? kind.indexOf("hype") > -1 : k === "recap" ? kind.indexOf("recap") > -1 : kind.indexOf("player") > -1;
  }
  WORK.forEach(function (w) {
    var a = document.createElement("a");
    a.className = "card"; a.href = "#watch/" + w.slug; a.style.setProperty("--a", ratio(w).toFixed(4));
    a.innerHTML = '<span class="clip"></span><p class="card__t"><span>' + w.title + '</span><span class="tc">' + clock(w.dur) + '</span></p>' +
      '<p class="card__m">' + w.kind + ", " + w.sport.toLowerCase() + "<br>" + shortCredit(w) + "</p>";
    dressClip(a.firstChild, w); w.card = a; grid.appendChild(a);
  });
  KINDS.forEach(function (k, i) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = k[1]; b.setAttribute("aria-pressed", i === 0);
    b.addEventListener("click", function () {
      filters.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      WORK.forEach(function (w) { w.card.hidden = !inKind(w, k[0]); });
    });
    filters.appendChild(b);
  });

  /* ---------- theater ---------- */
  var theater = $("theater"), screen = $("screen"), current = null;
  function openWatch(slug) {
    var w = bySlug[slug]; if (!w) return;
    current = w;
    screen.style.setProperty("--ar", w.vertical ? "4/5" : "16/9");
    theater.classList.toggle("is-vert", !!w.vertical);
    screen.innerHTML = '<iframe title="' + w.title + '" allow="autoplay; fullscreen" allowfullscreen src="https://www-ccv.adobe.io/v1/player/ccv/' + w.id + '/embed?bgcolor=%23000000&api_key=BehancePro2View"></iframe>';
    $("tkind").textContent = w.kind + ", " + w.sport.toLowerCase() + ", " + clock(w.dur);
    $("ttitle").textContent = w.title;
    $("tslate").innerHTML = credits(w).map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>"; }).join("") +
      (w.slug === "reel" ? "" : "<div><dt>Made for</dt><dd>Alabama Athletics, Crimson Tide Productions</dd></div>");
    $("copy").textContent = "Copy link";
    if (!theater.open) theater.showModal();
  }
  function closeWatch() { screen.innerHTML = ""; current = null; if (theater.open) theater.close(); }
  function step(d) { if (!current) return; var i = WORK.indexOf(current); location.hash = "#watch/" + WORK[(i + d + WORK.length) % WORK.length].slug; }
  function route() {
    var m = location.hash.match(/^#watch\/([\w-]+)/);
    if (m) openWatch(m[1]); else closeWatch();
  }
  function leave() { history.replaceState(null, "", location.pathname + location.search + "#work"); closeWatch(); }
  $("close").addEventListener("click", leave);
  $("prev").addEventListener("click", function () { step(-1); });
  $("next").addEventListener("click", function () { step(1); });
  $("copy").addEventListener("click", function () {
    var b = this; navigator.clipboard.writeText(location.href).then(function () { b.textContent = "Link copied"; });
  });
  theater.addEventListener("cancel", function (e) { e.preventDefault(); leave(); });
  theater.addEventListener("click", function (e) { if (e.target === theater) leave(); });
  theater.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); });
  addEventListener("hashchange", route); route();

  /* ---------- experience as an edit timeline ---------- */
  var JOBS = [
    { k: "ctp", track: "Alabama Athletics", bama: 1, name: "Crimson Tide Productions", role: "Creative videographer and production assistant", s: [2025, 1], e: null, when: "January 2025 to now",
      pts: ["Shoot and edit video for Alabama Athletics, for social and the in-venue video boards.", "Shot every Alabama home football game of the 2026 season.", "Covered the Iron Bowl of soccer, the SEC and NCAA cross country championships and the NCAA indoor track and field championships.", "Traveled with baseball to Oklahoma, women's basketball to Tulane and track and field to Clemson.", "Sony FX6 and FX3 cameras. Premiere Pro and After Effects."] },
    { k: "fb", track: "Alabama Football", bama: 1, name: "Alabama Football video operations", lab: "Video operations", role: "Filmer", s: [2024, 7], e: [2025, 1], when: "July 2024 to January 2025",
      pts: ["Filmed team practices every day, and games at Bryant-Denny Stadium, for coaching analysis and player evaluation.", "Traveled with the team to Vanderbilt, Tennessee and the ReliaQuest Bowl."] },
    { k: "hky", track: "Duxbury High School", name: "Varsity hockey", role: "Team filmer", s: [2022, 12], e: [2024, 12], when: "December 2022 to December 2024",
      pts: ["Shot full seasons of game film for coaching review and player development.", "Cut a college recruiting highlight video for a varsity athlete."] },
    { k: "free", track: "Freelance", name: "Freelance video editor", role: "Shooter and editor", s: [2020, 9], e: null, when: "September 2020 to now",
      pts: ["Promotional video for Uptime Academy, an esports training center in Hanover, Massachusetts.", "Videography for Duxbury High School softball and track and field."] }
  ];
  var T0 = 2020 + 6 / 12, T1 = 2027 + 9 / 12, now = new Date(), NOW = now.getFullYear() + now.getMonth() / 12;
  function pos(d) { return ((d ? d[0] + (d[1] - 1) / 12 : NOW) - T0) / (T1 - T0); }
  var tl = $("tl"), jobs = $("jobs");
  if (tl) {
    var h = '<div class="tl__ruler"><div class="tl__lab">Year</div><div class="tl__lane">';
    for (var y = 2021; y <= 2027; y++) h += '<span class="tl__yr" style="--s:' + pos([y, 1]).toFixed(4) + '">' + y + "</span>";
    h += "</div></div>";
    // a clip too short to hold its own name gets the name set beside it
    function outside(tag, attrs, text, s, e, cls) {
      return "<" + tag + ' class="tl__out' + (cls ? " " + cls : "") + '" ' + attrs + ' style="--e:' + e.toFixed(4) + '"><span>' + text + '</span><i class="tl__blk" style="width:' + ((e - s) / e * 100).toFixed(2) + '%"></i></' + tag + ">";
    }
    h += '<div class="tl__track"><div class="tl__lab">Summer 2027</div><div class="tl__lane">' + outside("a", 'href="#contact"', "Open for an internship", pos([2027, 5]), pos([2027, 9]), "tl__out--open") + "</div></div>";
    JOBS.forEach(function (j) {
      var s = pos(j.s), e = pos(j.e);
      h += '<div class="tl__track"><div class="tl__lab">' + j.track + '</div><div class="tl__lane">' +
        (j.lab ? outside("button", 'type="button" data-k="' + j.k + '"', j.lab, s, e, j.bama ? "tl__out--bama" : "")
          : '<button type="button" class="tl__clip' + (j.bama ? " tl__clip--bama" : "") + '" data-k="' + j.k + '" style="--s:' + s.toFixed(4) + ";--e:" + e.toFixed(4) + '">' + j.name + "</button>") + "</div></div>";
    });
    h += '<div class="tl__now" style="--s:' + pos(null).toFixed(4) + '"><span>Today</span></div>';
    tl.innerHTML = h; tl.removeAttribute("aria-hidden");
    jobs.innerHTML = JOBS.map(function (j) {
      return '<article class="job" data-k="' + j.k + '"><h3>' + j.name + '</h3><p class="when">' + j.role + ", " + j.when + "</p><ul>" + j.pts.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ul></article>";
    }).join("");
    function pick(k) {
      tl.querySelectorAll("button[data-k]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.k === k); });
      jobs.querySelectorAll(".job").forEach(function (a) { a.classList.toggle("is-on", a.dataset.k === k); });
    }
    tl.addEventListener("click", function (e) { var b = e.target.closest("button[data-k]"); if (b) pick(b.dataset.k); });
    pick("ctp");
  }

  /* hide the headshot frame and resume button until their files exist */
  var img = document.querySelector("#pic img");
  if (img) { var gone = function () { $("about").classList.add("no-pic"); }; img.addEventListener("error", gone); if (img.complete && !img.naturalWidth) gone(); }
  var res = $("resume");
  if (res && location.protocol !== "file:") fetch(res.href, { method: "HEAD" }).then(function (r) { if (!r.ok) res.hidden = true; }).catch(function () { res.hidden = true; });
})();
