/* ==========================================================
   PROJECT: DOOMSDAY — Timeline
   Grouped by release year (公開順). In-universe order is a future extension.
   ========================================================== */
(function () {
  "use strict";

  var S = window.SHIELD;
  var el = S.el;

  var UNIVERSES = [
    { key: "ALL",        label: "ALL" },
    { key: "EARTH-616",  label: "EARTH-616", cls: "" },
    { key: "FOX",        label: "FOX X-MEN", cls: "uni--fox" },
    { key: "TVA",        label: "TVA / VOID", cls: "uni--tva" },
    { key: "EARTH-838",  label: "EARTH-838", cls: "uni--838" },
    { key: "EARTH-828",  label: "EARTH-828", cls: "uni--828" }
  ];
  var UNI_CLASS = { FOX: "uni--fox", TVA: "uni--tva", "EARTH-838": "uni--838", "EARTH-828": "uni--828", MULTIVERSE: "uni--multiverse" };
  var IMPORTANCE = { high: "PRIORITY", mid: "STANDARD", low: "REFERENCE", target: "TARGET" };

  var state = { all: [], uni: "ALL", highOnly: false };
  var dom = {};

  function eventCard(ev) {
    var imp = ev.importance || "mid";
    var meta = el("div", { className: "tl-event__meta" }, [
      el("span", { className: "tl-event__work", text: ev.work }),
      el("span", { className: "uni " + (UNI_CLASS[ev.universe] || ""), text: ev.universe }),
      imp === "high" ? el("span", { className: "badge badge--reported", text: IMPORTANCE.high }) : null,
      imp === "target" ? el("span", { className: "badge badge--threat", text: IMPORTANCE.target }) : null
    ]);
    var chars = null;
    if (ev.characters && ev.characters.length) {
      chars = el("div", { className: "tl-event__chars", attrs: { "aria-label": "関係キャラクター" } });
      ev.characters.forEach(function (n) { chars.appendChild(el("span", { text: n })); });
    }
    return el("article", { className: "tl-event tl-event--" + imp }, [
      meta,
      el("h3", { className: "tl-event__title", text: ev.title }),
      el("p", { className: "tl-event__desc", text: ev.description }),
      chars
    ]);
  }

  function render() {
    S.clear(dom.list);
    var list = state.all.filter(function (ev) {
      if (state.uni !== "ALL" && ev.universe !== state.uni && ev.importance !== "target") return false;
      if (state.highOnly && !(ev.importance === "high" || ev.importance === "target")) return false;
      return true;
    });

    if (!list.length) {
      dom.list.appendChild(el("div", { className: "state" }, [
        el("div", { className: "state__code", text: "NO MATCH // 0 EVENTS" }),
        el("p", { className: "state__title", text: "該当する記録はありません" })
      ]));
      return;
    }

    // group by year, keep JSON order inside a year
    var years = [];
    var byYear = {};
    list.forEach(function (ev) {
      if (!byYear[ev.year]) { byYear[ev.year] = []; years.push(ev.year); }
      byYear[ev.year].push(ev);
    });
    years.sort(function (a, b) { return String(a).localeCompare(String(b), "en", { numeric: true }); });

    years.forEach(function (y) {
      var events = el("div", { className: "tl-events" });
      byYear[y].forEach(function (ev) { events.appendChild(eventCard(ev)); });
      dom.list.appendChild(el("section", { className: "tl-year", attrs: { "aria-label": y + "年公開" } }, [
        el("div", { className: "tl-year__label" }, [
          el("div", { className: "tl-year__num", text: y }),
          el("span", { className: "mono", text: "RELEASE" })
        ]),
        events
      ]));
    });
  }

  function renderControls() {
    S.clear(dom.controls);
    UNIVERSES.forEach(function (u) {
      dom.controls.appendChild(el("button", {
        className: "chip",
        text: u.label,
        attrs: { type: "button", "data-uni": u.key, "aria-pressed": String(state.uni === u.key) }
      }));
    });
    dom.controls.appendChild(el("button", {
      className: "chip",
      text: "PRIORITY ONLY",
      attrs: { type: "button", "data-high": "1", "aria-pressed": String(state.highOnly) }
    }));
  }

  document.addEventListener("DOMContentLoaded", function () {
    dom.list = document.getElementById("timeline");
    dom.controls = document.getElementById("tl-controls");

    dom.controls.addEventListener("click", function (e) {
      var u = e.target.closest("[data-uni]");
      var h = e.target.closest("[data-high]");
      if (u) state.uni = u.getAttribute("data-uni");
      else if (h) state.highOnly = !state.highOnly;
      else return;
      renderControls();
      render();
    });

    S.fetchJSON("data/timeline.json")
      .then(function (data) {
        state.all = data;
        renderControls();
        render();
      })
      .catch(function (err) { S.renderError(dom.list, err); });
  });
})();
