/* ==========================================================
   PROJECT: DOOMSDAY — Character Database
   - loads data/characters.json
   - faction filter + live search (combinable)
   - detail modal (ESC / backdrop / focus trap / #hash deep link)
   ========================================================== */
(function () {
  "use strict";

  var S = window.SHIELD;
  var el = S.el;

  /* Faction master. To add a faction, add a row here and use its key in JSON. */
  var FACTIONS = [
    { key: "MCU",               code: "F-01", label: "MCU",               ja: "アベンジャーズ本流" },
    { key: "NEW AVENGERS",      code: "F-02", label: "NEW AVENGERS",      ja: "ニュー・アベンジャーズ" },
    { key: "WAKANDA",           code: "F-03", label: "WAKANDA",           ja: "ワカンダ" },
    { key: "TALOKAN",           code: "F-04", label: "TALOKAN",           ja: "タロカン" },
    { key: "TIME / MULTIVERSE", code: "F-05", label: "TIME / MULTIVERSE", ja: "時間・マルチバース" },
    { key: "FOX X-MEN",         code: "F-06", label: "FOX X-MEN",         ja: "旧FOX版X-MEN" },
    { key: "EARTH-828",         code: "F-07", label: "EARTH-828",         ja: "ファンタスティック・フォー" },
    { key: "VILLAINS",          code: "F-08", label: "VILLAINS",          ja: "脅威対象", threat: true }
  ];

  var STATUS = {
    CONFIRMED:   { label: "CONFIRMED",   ja: "参戦確定",   cls: "badge--confirmed" },
    REPORTED:    { label: "REPORTED",    ja: "報道ベース", cls: "badge--reported" },
    UNCONFIRMED: { label: "UNCONFIRMED", ja: "未確認",     cls: "badge--unconfirmed" }
  };

  var state = { all: [], query: "", faction: "ALL", lastFocus: null };

  var dom = {};

  /* ---------- helpers ---------- */

  function factionsOf(c) {
    return Array.isArray(c.faction) ? c.faction : [c.faction];
  }
  function primaryFaction(c) { return factionsOf(c)[0]; }
  function factionMeta(key) {
    for (var i = 0; i < FACTIONS.length; i++) if (FACTIONS[i].key === key) return FACTIONS[i];
    return { key: key, code: "F-??", label: key, ja: key };
  }
  function isThreat(c) { return factionsOf(c).indexOf("VILLAINS") !== -1; }
  function statusOf(c) {
    var key = c.doomsday && c.doomsday.status;
    return STATUS[key] || STATUS.UNCONFIRMED;
  }

  function initials(c) {
    var parts = String(c.englishName || c.name || "?").split(/[\s\-]+/).filter(Boolean);
    var out = parts.slice(0, 2).map(function (p) { return p.replace(/[^A-Za-z0-9]/g, "").charAt(0); }).join("");
    return (out || "?").toUpperCase();
  }

  /* Searchable text for each character (pre-normalised once). */
  function buildIndex(c) {
    return S.normalize([
      c.name, c.englishName, c.alias, c.aliasEn, c.actor,
      c.ability, c.description, c.lastStatus, factionsOf(c).join(" ")
    ].join(" "));
  }

  /* Portrait: image if present, otherwise (or on error) a placeholder. */
  function placeholder(c) {
    return el("div", { className: "placeholder", attrs: { "aria-hidden": "true" } }, [
      el("div", { className: "placeholder__ring" }, [
        el("span", { className: "placeholder__initials", text: initials(c) })
      ]),
      el("span", { className: "placeholder__label", text: "IMAGE // CLASSIFIED" })
    ]);
  }
  function media(c, container) {
    if (c.image) {
      var img = el("img", { attrs: { src: c.image, alt: c.name, loading: "lazy", decoding: "async" } });
      img.addEventListener("error", function () {
        if (img.parentNode) img.parentNode.replaceChild(placeholder(c), img);
      }, { once: true });
      container.appendChild(img);
    } else {
      container.appendChild(placeholder(c));
    }
    return container;
  }

  function statusBadge(c, extraClass) {
    var st = statusOf(c);
    return el("span", {
      className: "badge " + st.cls + (extraClass ? " " + extraClass : ""),
      text: st.label,
      attrs: { title: "Doomsday: " + st.ja }
    });
  }

  /* ---------- filtering ---------- */

  function filtered() {
    var q = S.normalize(state.query);
    return state.all.filter(function (c) {
      if (state.faction !== "ALL" && factionsOf(c).indexOf(state.faction) === -1) return false;
      if (q && c._index.indexOf(q) === -1) return false;
      return true;
    });
  }

  /* ---------- rendering ---------- */

  function renderFilters() {
    S.clear(dom.filters);
    var counts = { ALL: state.all.length };
    state.all.forEach(function (c) {
      factionsOf(c).forEach(function (f) { counts[f] = (counts[f] || 0) + 1; });
    });
    var keys = ["ALL"].concat(FACTIONS.map(function (f) { return f.key; }));
    keys.forEach(function (key) {
      var btn = el("button", {
        className: "chip",
        attrs: { type: "button", "aria-pressed": String(state.faction === key), "data-faction": key }
      }, [key, el("span", { className: "chip__count", text: counts[key] || 0 })]);
      dom.filters.appendChild(btn);
    });
  }

  function card(c, fileNo) {
    var threat = isThreat(c);
    var fm = factionMeta(primaryFaction(c));
    var mediaBox = el("div", { className: "card__media" }, [
      el("span", { className: "card__fileno", text: fileNo }),
      statusBadge(c, "card__status")
    ]);
    media(c, mediaBox);

    var aliasText = c.aliasEn || c.alias;
    var btn = el("button", {
      className: "card frame" + (threat ? " card--villain" : ""),
      attrs: {
        type: "button",
        "data-id": c.id,
        "aria-haspopup": "dialog",
        "aria-label": c.name + "（" + (c.alias || c.englishName) + "）の詳細を開く"
      }
    }, [
      mediaBox,
      el("div", { className: "card__body" }, [
        el("h3", { className: "card__name", text: c.englishName }),
        el("div", { className: "card__ja", text: c.name }),
        aliasText ? el("div", { className: "card__alias", text: aliasText }) : null,
        el("div", { className: "card__faction", text: "FACTION : " + factionsOf(c).join(" / ") }),
        el("p", { className: "card__desc", text: c.description }),
        el("div", { className: "card__last", text: c.lastStatus })
      ])
    ]);
    btn._fileNo = fileNo;
    btn._faction = fm;
    return btn;
  }

  function group(meta, chars, numbering) {
    var section = el("section", {
      className: "faction-group" + (meta.threat ? " faction-group--villains" : ""),
      attrs: { "aria-labelledby": "fg-" + meta.code }
    }, [
      el("div", { className: "faction-group__head" }, [
        el("span", { className: "faction-group__code", text: meta.code }),
        el("h2", { className: "faction-group__name display", text: meta.label, attrs: { id: "fg-" + meta.code } }),
        el("span", { className: "mono", text: meta.ja }),
        el("span", { className: "faction-group__line" }),
        el("span", { className: "faction-group__count", text: S.pad(chars.length) + " FILES" })
      ])
    ]);
    var grid = el("div", { className: "card-grid" });
    chars.forEach(function (c) { grid.appendChild(card(c, numbering[c.id])); });
    section.appendChild(grid);
    return section;
  }

  function render() {
    var list = filtered();
    S.clear(dom.results);

    dom.count.textContent = S.pad(list.length) + " / " + S.pad(state.all.length) + " FILES";

    if (!list.length) {
      dom.results.appendChild(el("div", { className: "state", attrs: { role: "status" } }, [
        el("div", { className: "state__code", text: "NO MATCH // 0 RECORDS" }),
        el("p", { className: "state__title", text: "該当するファイルはありません" }),
        el("p", { text: "キーワードを変えるか、陣営フィルターを「ALL」に戻してください。" })
      ]));
      return;
    }

    if (state.faction === "ALL") {
      FACTIONS.forEach(function (meta) {
        var chars = list.filter(function (c) { return primaryFaction(c) === meta.key; });
        if (chars.length) dom.results.appendChild(group(meta, chars, state.fileNo));
      });
      // characters whose primary faction is not in master (future-proof)
      var known = FACTIONS.map(function (f) { return f.key; });
      var others = list.filter(function (c) { return known.indexOf(primaryFaction(c)) === -1; });
      if (others.length) dom.results.appendChild(group({ code: "F-XX", label: "UNSORTED", ja: "未分類" }, others, state.fileNo));
    } else {
      dom.results.appendChild(group(factionMeta(state.faction), list, state.fileNo));
    }
  }

  /* ---------- modal ---------- */

  function dossierSection(title, content) {
    return el("section", { className: "dossier__sec" }, [
      el("h3", { className: "dossier__sec-title", text: title }),
      content
    ]);
  }

  function fillModal(c) {
    var threat = isThreat(c);
    var st = statusOf(c);
    dom.modal.classList.toggle("modal--villain", threat);
    dom.modalFile.textContent = "FILE NO. " + (state.fileNo[c.id] || "----") + " // " + (threat ? "THREAT DOSSIER" : "PERSONNEL DOSSIER");

    var body = dom.modalBody;
    S.clear(body);

    var mediaBox = el("div", { className: "dossier__media" });
    media(c, mediaBox);
    if (threat) mediaBox.appendChild(el("span", { className: "stamp dossier__stamp", text: "THREAT" }));

    var facts = el("dl", { className: "dossier__facts" }, [
      el("div", {}, [el("dt", { text: "FACTION" }), el("dd", { text: factionsOf(c).join(" / ") })]),
      c.actor ? el("div", {}, [el("dt", { text: "PORTRAYED" }), el("dd", { text: c.actor })]) : null,
      el("div", {}, [
        el("dt", { text: "DOOMSDAY" }),
        el("dd", {}, [statusBadge(c)])
      ])
    ]);

    var side = el("aside", { className: "dossier__side" }, [mediaBox, facts]);

    var history = el("ol", { className: "log" });
    (c.history || []).forEach(function (h) { history.appendChild(el("li", { text: h })); });

    var works = el("ul", { className: "works" });
    (c.works || []).forEach(function (w) { works.appendChild(el("li", { text: w })); });

    var intelNote = (c.doomsday && c.doomsday.note) ? c.doomsday.note : "情報なし";

    var main = el("div", { className: "dossier__main" }, [
      el("h2", { className: "dossier__name display", text: c.englishName, attrs: { id: "modal-title" } }),
      el("div", { className: "dossier__ja", text: c.name }),
      (c.alias || c.aliasEn) ? el("div", { className: "dossier__alias", text: [c.alias, c.aliasEn].filter(Boolean).join(" ／ ") }) : null,
      el("p", { className: "dossier__lead", text: c.description }),
      dossierSection("Ability / 能力・特徴", el("p", { text: c.ability || "未公開" })),
      history.childNodes.length ? dossierSection("Record / 重要な過去の出来事", history) : null,
      dossierSection("Last Known Status / 最後に確認できる状態", el("div", { className: "status-box", text: c.lastStatus || "未公開" })),
      works.childNodes.length ? dossierSection("Appearances / 登場作品", works) : null,
      dossierSection("Doomsday Intel / 参戦情報", el("div", { className: "intel" }, [
        el("span", { className: "badge " + st.cls, text: st.label }),
        el("span", { text: st.ja + "：" + intelNote })
      ])),
      c.memo ? dossierSection("Memo / 補足・覚え方", el("div", { className: "memo", text: c.memo })) : null
    ]);

    body.appendChild(el("div", { className: "dossier" }, [side, main]));
    dom.modalPanel.scrollTop = 0;
  }

  function openModal(id, fromHash) {
    var c = state.all.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    state.lastFocus = document.activeElement;
    fillModal(c);
    dom.modal.classList.add("is-open");
    dom.modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    if (!fromHash && history.replaceState) history.replaceState(null, "", "#" + encodeURIComponent(id));
    setTimeout(function () { dom.modalClose.focus(); }, 30);
  }

  function closeModal() {
    if (!dom.modal.classList.contains("is-open")) return;
    dom.modal.classList.remove("is-open");
    dom.modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
    if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }

  function trapFocus(e) {
    if (e.key !== "Tab" || !dom.modal.classList.contains("is-open")) return;
    var f = dom.modalPanel.querySelectorAll("button, a[href], input, [tabindex]:not([tabindex='-1'])");
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- init ---------- */

  function bind() {
    dom.search.addEventListener("input", function () {
      state.query = dom.search.value;
      render();
    });

    dom.filters.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-faction]");
      if (!btn) return;
      state.faction = btn.getAttribute("data-faction");
      dom.filters.querySelectorAll("[data-faction]").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      render();
    });

    dom.results.addEventListener("click", function (e) {
      var c = e.target.closest(".card[data-id]");
      if (c) openModal(c.getAttribute("data-id"));
    });

    dom.modal.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) closeModal();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeModal();
      trapFocus(e);
    });
    window.addEventListener("hashchange", function () {
      var id = decodeURIComponent(location.hash.slice(1));
      if (id) openModal(id, true); else closeModal();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    dom.results = document.getElementById("results");
    dom.filters = document.getElementById("faction-filters");
    dom.search = document.getElementById("char-search");
    dom.count = document.getElementById("result-count");
    dom.modal = document.getElementById("char-modal");
    dom.modalPanel = dom.modal.querySelector(".modal__panel");
    dom.modalBody = document.getElementById("modal-body");
    dom.modalFile = document.getElementById("modal-file");
    dom.modalClose = dom.modal.querySelector(".modal__close");

    S.fetchJSON("data/characters.json")
      .then(function (data) {
        state.all = data.filter(function (c) { return c && c.id; });
        state.all.forEach(function (c) { c._index = buildIndex(c); });

        // stable file numbers per primary faction: e.g. F02-003
        state.fileNo = {};
        var counters = {};
        state.all.forEach(function (c) {
          var meta = factionMeta(primaryFaction(c));
          counters[meta.code] = (counters[meta.code] || 0) + 1;
          state.fileNo[c.id] = meta.code.replace("-", "") + "-" + S.pad(counters[meta.code], 3);
        });

        renderFilters();
        render();
        bind();

        var id = decodeURIComponent(location.hash.slice(1));
        if (id) openModal(id, true);
      })
      .catch(function (err) {
        dom.count.textContent = "-- FILES";
        S.renderError(dom.results, err);
      });
  });
})();
