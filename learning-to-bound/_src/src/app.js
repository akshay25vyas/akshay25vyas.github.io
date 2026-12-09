/* Learning to Bound page: confidence-level toggles, row read-outs, BibTeX copy.
   The page is complete without this script; it only switches between pre-drawn views. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- Toggles: each .seg[data-seg=X] switches the .gv views inside .plot[data-plot=X] ---- */
  $$(".seg[data-seg]").forEach(function (seg) {
    var plot = $('.plot[data-plot="' + seg.dataset.seg + '"]');
    if (!plot) return;
    $$("button", seg).forEach(function (b) {
      b.addEventListener("click", function () {
        $$("button", seg).forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        $$(".gv", plot).forEach(function (v) { v.hidden = v.dataset.g !== b.dataset.g; });
        var tip = $(".tip", plot); if (tip) tip.hidden = true;
      });
    });
  });

  /* ---- Row read-outs on the bound-quality chart ---- */
  $$(".plot").forEach(function (plot) {
    var tip = $(".tip", plot);
    if (!tip) return;
    var clear = function () { $$(".row.on", plot).forEach(function (r) { r.classList.remove("on"); }); };
    var show = function (row, cx, cy) {
      var parts = row.dataset.tip.split("|");
      tip.textContent = "";
      var b = document.createElement("b"); b.textContent = parts[0]; tip.appendChild(b);
      parts.slice(1).forEach(function (p) { var d = document.createElement("div"); d.textContent = p; tip.appendChild(d); });
      tip.hidden = false;
      var box = plot.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
      var x = Math.min(Math.max(cx - box.left + 14, 0), Math.max(box.width - w, 0)), y = cy - box.top - h - 12;
      if (y < 0) y = cy - box.top + 16;
      tip.style.transform = "translate(" + x + "px," + y + "px)";
      clear(); row.classList.add("on");
    };
    var hide = function () { tip.hidden = true; clear(); };
    plot.addEventListener("pointermove", function (e) {
      var row = e.target.closest ? e.target.closest(".row[data-tip]") : null;
      if (row) show(row, e.clientX, e.clientY); else hide();
    });
    plot.addEventListener("pointerleave", hide);
  });

  /* ---- Copy the citation ---- */
  $$("[data-copy-from]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = $("#" + btn.dataset.copyFrom).textContent, label = btn.dataset.label || (btn.dataset.label = btn.textContent);
      var done = function (ok) { btn.textContent = ok ? "Copied" : "Press Ctrl+C to copy"; clearTimeout(btn._t); btn._t = setTimeout(function () { btn.textContent = label; }, 1800); };
      var legacy = function () {
        var ta = document.createElement("textarea"), ok = false; ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
        document.body.appendChild(ta); try { ta.select(); ok = document.execCommand("copy"); } catch (e) { ok = false; } document.body.removeChild(ta);
        if (!ok) { try { var r = document.createRange(); r.selectNodeContents($("#" + btn.dataset.copyFrom)); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e2) { /* selection unavailable */ } }
        done(ok);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, legacy); else legacy();
    });
  });
})();
