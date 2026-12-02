/* ==========================================================
   PROJECT: DOOMSDAY — shared utilities / header / index page
   Vanilla JS only. Exposes window.SHIELD for page scripts.
   ========================================================== */
(function () {
  "use strict";

  /* ---------- DOM helper (never uses innerHTML for data) ---------- */
  function el(tag, opts, children) {
    var node = document.createElement(tag);
    opts = opts || {};
    if (opts.className) node.className = opts.className;
    if (opts.text != null) node.textContent = String(opts.text);
    if (opts.attrs) {
      Object.keys(opts.attrs).forEach(function (k) {
        if (opts.attrs[k] != null) node.setAttribute(k, opts.attrs[k]);
      });
    }
    (children || []).forEach(function (c) {
      if (c == null || c === false) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  /* ---------- Data loading ---------- */
  function fetchJSON(path) {
    return fetch(path, { cache: "no-cache" }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status + " : " + path);
      return res.json();
    });
  }

  /* ---------- Search normalisation ----------
     - NFKC (full-width → half-width etc.)
     - lower-case
     - hiragana → katakana (so "ばっきー" matches "バッキー")
     - strips spaces, middle dots, hyphens and similar separators */
  function normalize(str) {
    if (str == null) return "";
    var s = String(str);
    if (s.normalize) s = s.normalize("NFKC");
    s = s.toLowerCase();
    s = s.replace(/[ぁ-ゖ]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) + 0x60);
    });
    return s.replace(/[\s・･\-‐‑–—_.'’"“”、。,／/()（）*＊]/g, "");
  }

  /* Append text to `parent`, wrapping case-insensitive matches of `query` in <mark>.
     Text is always inserted as text nodes. */
  function appendHighlighted(parent, text, query) {
    text = String(text == null ? "" : text);
    var q = (query || "").trim();
    if (!q) { parent.appendChild(document.createTextNode(text)); return parent; }
    var lowerText = text.toLowerCase();
    var lowerQ = q.toLowerCase();
    var idx = 0;
    var hit;
    while ((hit = lowerText.indexOf(lowerQ, idx)) !== -1) {
      if (hit > idx) parent.appendChild(document.createTextNode(text.slice(idx, hit)));
      parent.appendChild(el("mark", { text: text.slice(hit, hit + q.length) }));
      idx = hit + q.length;
    }
    if (idx < text.length) parent.appendChild(document.createTextNode(text.slice(idx)));
    return parent;
  }

  function pad(n, len) {
    var s = String(n);
    while (s.length < (len || 2)) s = "0" + s;
    return s;
  }

  function debounce(fn, wait) {
    var t;
    return function () {
      var ctx = this, args = arguments;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, wait);
    };
  }

  /* Shared error view */
  function renderError(container, err) {
    clear(container);
    var isFile = location.protocol === "file:";
    container.appendChild(
      el("div", { className: "state" }, [
        el("div", { className: "state__code", text: "ERROR // DATA LINK FAILED" }),
        el("p", { className: "state__title", text: "データを読み込めませんでした" }),
        el("p", {
          text: isFile
            ? "file:// で直接開くとJSONを読み込めません。ローカルサーバー（例：python -m http.server）またはGitHub Pagesで開いてください。"
            : "通信状況を確認して再読み込みしてください。（" + (err && err.message ? err.message : "unknown") + "）"
        })
      ])
    );
  }

  /* ---------- Header: hamburger ---------- */
  function initNav() {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;

    function setOpen(open) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
      nav.classList.toggle("is-open", open);
    }
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("is-open") && !e.target.closest(".site-header")) setOpen(false);
    });
    window.addEventListener("resize", debounce(function () {
      if (window.innerWidth > 860) setOpen(false);
    }, 150));

    // mark current page
    var here = location.pathname.split("/").pop() || "index.html";
    nav.querySelectorAll(".nav__link").forEach(function (a) {
      if (a.getAttribute("href") === here) a.setAttribute("aria-current", "page");
    });
  }

  /* ---------- System bar clock ---------- */
  function initClock() {
    var node = document.querySelector("[data-clock]");
    if (!node) return;
    function tick() {
      var d = new Date();
      node.textContent =
        d.getFullYear() + "." + pad(d.getMonth() + 1) + "." + pad(d.getDate()) + " " +
        pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
    }
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Index: countdown ---------- */
  function initCountdown() {
    var box = document.querySelector("[data-countdown]");
    if (!box) return;
    var target = new Date(box.getAttribute("data-countdown")).getTime();
    var units = {
      d: box.querySelector("[data-unit='d']"),
      h: box.querySelector("[data-unit='h']"),
      m: box.querySelector("[data-unit='m']"),
      s: box.querySelector("[data-unit='s']")
    };
    var status = document.querySelector("[data-countdown-status]");
    function tick() {
      var diff = target - Date.now();
      if (diff <= 0) {
        units.d.textContent = units.h.textContent = units.m.textContent = units.s.textContent = "00";
        if (status) status.textContent = "THREAT ACTIVE — NOW SHOWING";
        return false;
      }
      var sec = Math.floor(diff / 1000);
      units.d.textContent = pad(Math.floor(sec / 86400), 2);
      units.h.textContent = pad(Math.floor((sec % 86400) / 3600));
      units.m.textContent = pad(Math.floor((sec % 3600) / 60));
      units.s.textContent = pad(sec % 60);
      return true;
    }
    if (tick()) {
      var id = setInterval(function () { if (!tick()) clearInterval(id); }, 1000);
    }
  }

  /* ---------- Index: database stats (from JSON) ---------- */
  function initStats() {
    var box = document.querySelector("[data-stats]");
    if (!box) return;
    Promise.all([
      fetchJSON("data/characters.json"),
      fetchJSON("data/timeline.json"),
      fetchJSON("data/glossary.json")
    ]).then(function (res) {
      var set = function (key, val) {
        var n = box.querySelector("[data-stat='" + key + "']");
        if (n) n.textContent = val;
      };
      set("characters", res[0].length);
      set("events", res[1].length);
      set("terms", res[2].length);
      var confirmed = res[0].filter(function (c) { return c.doomsday && c.doomsday.status === "CONFIRMED"; }).length;
      var cf = document.querySelector("[data-stat='confirmed']");
      if (cf) cf.textContent = confirmed + " / " + res[0].length;
    }).catch(function () {
      box.querySelectorAll("[data-stat]").forEach(function (n) { n.textContent = "--"; });
    });
  }

  window.SHIELD = {
    el: el,
    clear: clear,
    fetchJSON: fetchJSON,
    normalize: normalize,
    appendHighlighted: appendHighlighted,
    debounce: debounce,
    pad: pad,
    renderError: renderError
  };

  document.addEventListener("DOMContentLoaded", function () {
    initNav();
    initClock();
    initCountdown();
    initStats();
  });
})();
