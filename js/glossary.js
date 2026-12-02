/* ==========================================================
   PROJECT: DOOMSDAY — Glossary
   ========================================================== */
(function () {
  "use strict";

  var S = window.SHIELD;
  var el = S.el;

  var CATEGORIES = ["ALL", "OBJECT", "CONCEPT", "ORGANIZATION", "PLACE", "ENTITY", "EVENT"];

  var state = { all: [], query: "", cat: "ALL" };
  var dom = {};

  function render() {
    var q = S.normalize(state.query);
    var list = state.all.filter(function (t) {
      if (state.cat !== "ALL" && t.category !== state.cat) return false;
      return !q || t._index.indexOf(q) !== -1;
    });

    dom.count.textContent = S.pad(list.length) + " / " + S.pad(state.all.length) + " TERMS";
    S.clear(dom.list);

    if (!list.length) {
      dom.list.appendChild(el("div", { className: "state", attrs: { role: "status" } }, [
        el("div", { className: "state__code", text: "NO MATCH // 0 TERMS" }),
        el("p", { className: "state__title", text: "該当する用語はありません" }),
        el("p", { text: "別のキーワードで検索してください。" })
      ]));
      dom.list.style.display = "block";
      return;
    }
    dom.list.style.display = "";

    list.forEach(function (t, i) {
      var name = el("h3", { className: "term__name" });
      S.appendHighlighted(name, t.term, state.query);
      var desc = el("p", { className: "term__desc" });
      S.appendHighlighted(desc, t.description, state.query);
      dom.list.appendChild(el("article", { className: "term frame" }, [
        el("div", { className: "term__head" }, [
          el("div", {}, [name, el("div", { className: "term__en", text: t.english })]),
          el("span", { className: "badge", text: t.category })
        ]),
        desc
      ]));
    });
  }

  function renderChips() {
    S.clear(dom.chips);
    CATEGORIES.forEach(function (c) {
      var n = c === "ALL" ? state.all.length : state.all.filter(function (t) { return t.category === c; }).length;
      if (!n) return;
      dom.chips.appendChild(el("button", {
        className: "chip",
        attrs: { type: "button", "data-cat": c, "aria-pressed": String(state.cat === c) }
      }, [c, el("span", { className: "chip__count", text: n })]));
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    dom.list = document.getElementById("glossary");
    dom.search = document.getElementById("term-search");
    dom.count = document.getElementById("term-count");
    dom.chips = document.getElementById("gl-index");

    dom.search.addEventListener("input", function () { state.query = dom.search.value; render(); });
    dom.chips.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cat]");
      if (!b) return;
      state.cat = b.getAttribute("data-cat");
      renderChips();
      render();
    });

    S.fetchJSON("data/glossary.json")
      .then(function (data) {
        state.all = data.map(function (t) {
          t._index = S.normalize([t.term, t.english, t.description].join(" "));
          return t;
        });
        renderChips();
        render();
      })
      .catch(function (err) {
        dom.count.textContent = "-- TERMS";
        S.renderError(dom.list, err);
        dom.list.style.display = "block";
      });
  });
})();
