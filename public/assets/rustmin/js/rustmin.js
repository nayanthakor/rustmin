/*!
 * Rustmin Admin Theme v0.3.0
 * Dependency-free behaviour for the Rustmin theme, wired with data attributes so it works with
 * any server-rendered markup.
 *
 *   data-rm-theme-toggle            toggles dark/light (persisted)
 *   data-rm-sidebar-collapse        collapses the sidebar to icons on desktop (persisted)
 *   data-rm-sidebar-open            opens the sidebar drawer below 1100px; .rm-backdrop closes it
 *   data-rm-search                  input focused by Ctrl/Cmd+K or "/"
 *   data-rm-chart                   line/area chart from a child <script type="application/json">
 *   data-rm-chart-range="key"       button that switches the chart in the same .rm-card to a range
 *   data-rm-spark="1,4,2,..."       sparkline (colour from the element's tone class)
 *   data-rm-donut                   donut chart from a child <script type="application/json">
 *   data-rm-dropdown                wrapper; its [data-rm-dropdown-trigger] opens it
 *   data-rm-modal-open="id"         opens .rm-modal#id; [data-rm-modal-close] closes it
 *     (opener's data-rm-modal-action sets the modal form's action; -text fills [data-rm-modal-text])
 *   data-rm-toast="message"         shows a toast on click (optional data-rm-toast-tone)
 *   data-rm-flash="message"         shows a toast on page load (server flash; -tone="red" for errors)
 *   data-rm-perm-form               role editor: [data-rm-perm-group] > [data-rm-perm-all] toggles
 *                                   its [data-rm-perm] boxes; [data-rm-perm-count] shows the total
 *   data-rm-tabs                    wrapper of .rm-tab buttons; data-target="#panel" toggles panels
 *   data-rm-dismiss                 removes its closest .rm-alert
 *   data-rm-check-all/-check        table select-all; updates [data-rm-bulkbar] in the same card
 *   data-rm-theme-option="dark"     radio that sets the theme; checked state is kept in sync
 *   data-rm-glass-option="liquid"   radio that sets the glass mode (liquid | frost | off)
 *
 * Liquid glass: panels get a specular rim and a pointer sheen everywhere; in Chromium they also
 * refract the page at their edges through a displacement filter generated for each element.
 *
 * Public API: window.Rustmin.toast(message, tone), .setTheme("dark" | "light"),
 *             .setGlass("liquid" | "frost" | "off"), .refract(element), .charts
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };
  var css = function (name) { return getComputedStyle(root).getPropertyValue(name).trim(); };

  /* Theme ----------------------------------------------------------------- */
  function setTheme(theme) {
    root.setAttribute("data-theme", theme);
    store.set("rm-theme", theme);
    document.dispatchEvent(new CustomEvent("rm:theme", { detail: theme }));
  }
  $$("[data-rm-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setTheme(root.getAttribute("data-theme") === "light" ? "dark" : "light");
    });
  });

  /* Sidebar --------------------------------------------------------------- */
  $$("[data-rm-sidebar-collapse]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var collapsed = root.getAttribute("data-sidebar") !== "collapsed";
      if (collapsed) root.setAttribute("data-sidebar", "collapsed"); else root.removeAttribute("data-sidebar");
      store.set("rm-sidebar", collapsed ? "collapsed" : "expanded");
      btn.setAttribute("aria-expanded", String(!collapsed));
      // Charts size to their container; let the width transition finish first.
      setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 320);
    });
  });
  function setDrawer(open) {
    document.body.classList.toggle("rm-nav-open", open);
    $$("[data-rm-sidebar-open]").forEach(function (b) { b.setAttribute("aria-expanded", String(open)); });
  }
  $$("[data-rm-sidebar-open]").forEach(function (btn) {
    btn.addEventListener("click", function () { setDrawer(!document.body.classList.contains("rm-nav-open")); });
  });
  $$(".rm-backdrop").forEach(function (b) { b.addEventListener("click", function () { setDrawer(false); }); });

  /* Search shortcut ------------------------------------------------------- */
  var search = document.querySelector("[data-rm-search]");
  document.addEventListener("keydown", function (e) {
    var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (search && ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing))) {
      e.preventDefault();
      search.focus();
    }
  });

  /* SVG helpers ----------------------------------------------------------- */
  var NS = "http://www.w3.org/2000/svg";
  function el(name, attrs, parent) {
    var node = document.createElementNS(NS, name);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }
  var uid = 0;
  function niceTicks(max, count) {
    if (max <= 0) return [0, 1];
    var raw = max / count;
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var step = [1, 2, 2.5, 5, 10].map(function (m) { return m * mag; }).find(function (s) { return s >= raw; });
    var ticks = [];
    for (var v = 0; v <= max + step * 0.001; v += step) ticks.push(v);
    if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
    return ticks;
  }
  function fmtShort(v) {
    var a = Math.abs(v);
    if (a >= 1e6) return (v / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M";
    if (a >= 1e3) return (v / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace(/\.0$/, "") + "k";
    return String(Math.round(v * 100) / 100);
  }
  function smoothPath(pts) {
    // Monotone-ish cubic smoothing that never overshoots far between points.
    if (pts.length < 2) return "";
    var d = "M" + pts[0][0] + "," + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var t = 0.18;
      d += " C" + (p1[0] + (p2[0] - p0[0]) * t) + "," + (p1[1] + (p2[1] - p0[1]) * t) +
        " " + (p2[0] - (p3[0] - p1[0]) * t) + "," + (p2[1] - (p3[1] - p1[1]) * t) +
        " " + p2[0] + "," + p2[1];
    }
    return d;
  }

  /* Line / area chart ----------------------------------------------------- */
  // Config: { prefix?, suffix?, ranges: { key: { labels: [], series: [{ name, values, color, dashed? }] } }, range? }
  // or a single range at the top level: { labels, series }.
  function Chart(host) {
    var src = host.querySelector("script[type='application/json']");
    this.host = host;
    this.cfg = JSON.parse(src.textContent);
    this.ranges = this.cfg.ranges || { default: this.cfg };
    this.range = this.cfg.range || Object.keys(this.ranges)[0];
    this.tip = document.createElement("div");
    this.tip.className = "rm-chart__tip rm-glass";
    this.tip.style.opacity = "0";
    host.appendChild(this.tip);
    this.render();
    var self = this, t;
    window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(function () { self.render(); }, 100); });
    document.addEventListener("rm:theme", function () { self.render(); });
  }
  Chart.prototype.setRange = function (key) { if (this.ranges[key]) { this.range = key; this.render(); } };
  Chart.prototype.render = function () {
    var host = this.host, data = this.ranges[this.range], cfg = this.cfg, tip = this.tip;
    var old = host.querySelector("svg");
    if (old) old.remove();
    var W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return;
    var pad = { t: 10, r: 8, b: 28, l: 44 };
    var iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    var n = data.labels.length;
    var max = 0;
    data.series.forEach(function (s) { s.values.forEach(function (v) { if (v > max) max = v; }); });
    var ticks = niceTicks(max, 4), top = ticks[ticks.length - 1];
    var x = function (i) { return pad.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw); };
    var y = function (v) { return pad.t + ih - (v / top) * ih; };
    var fmt = function (v) { return (cfg.prefix || "") + fmtShort(v) + (cfg.suffix || ""); };
    var fmtFull = function (v) { return (cfg.prefix || "") + Number(v).toLocaleString() + (cfg.suffix || ""); };

    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": cfg.label || "Chart" });
    var defs = el("defs", {}, svg);
    var axis = el("g", { class: "rm-axis" }, svg);
    ticks.forEach(function (t) {
      el("line", { class: "rm-gridline", x1: pad.l, x2: W - pad.r, y1: y(t), y2: y(t) }, svg);
      var label = el("text", { x: pad.l - 10, y: y(t) + 4, "text-anchor": "end" }, axis);
      label.textContent = fmt(t);
    });
    var every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 64))));
    data.labels.forEach(function (l, i) {
      if (i % every !== 0 && i !== n - 1) return;
      if (i === n - 1 && i % every !== 0 && (n - 1) % every < every / 2) return;
      var label = el("text", { x: x(i), y: H - 6, "text-anchor": i === 0 ? "start" : i === n - 1 ? "end" : "middle" }, axis);
      label.textContent = l;
    });

    data.series.forEach(function (s, si) {
      var color = s.color || "var(--rm-pink)";
      var pts = s.values.map(function (v, i) { return [x(i), y(v)]; });
      var d = smoothPath(pts);
      if (!s.dashed) {
        var id = "rm-area-" + (++uid);
        var g = el("linearGradient", { id: id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
        var s1 = el("stop", { offset: "0%" }, g); s1.style.stopColor = color; s1.style.stopOpacity = si === 0 ? 0.32 : 0.14;
        var s2 = el("stop", { offset: "100%" }, g); s2.style.stopColor = color; s2.style.stopOpacity = 0;
        el("path", { d: d + " L" + x(n - 1) + "," + y(0) + " L" + x(0) + "," + y(0) + " Z", fill: "url(#" + id + ")" }, svg);
      }
      var line = el("path", { d: d, class: "rm-series" + (s.dashed ? " rm-series--dashed" : "") }, svg);
      line.style.stroke = color;
    });

    var cursor = el("line", { class: "rm-cursor", y1: pad.t, y2: pad.t + ih, opacity: 0 }, svg);
    var dots = data.series.map(function (s) {
      var c = el("circle", { r: 5, class: "rm-hover-dot", opacity: 0 }, svg);
      c.style.fill = s.color || "var(--rm-pink)";
      return c;
    });
    var hit = el("rect", { x: pad.l, y: pad.t, width: iw, height: ih, fill: "transparent" }, svg);

    function show(i) {
      cursor.setAttribute("x1", x(i)); cursor.setAttribute("x2", x(i)); cursor.setAttribute("opacity", 1);
      var rows = "";
      data.series.forEach(function (s, si) {
        dots[si].setAttribute("cx", x(i)); dots[si].setAttribute("cy", y(s.values[i])); dots[si].setAttribute("opacity", 1);
        rows += '<div class="rm-chart__tip-row"><span class="rm-swatch" style="--_c:' + (s.color || "var(--rm-pink)") + '"></span>' +
          s.name + "<strong>" + fmtFull(s.values[i]) + "</strong></div>";
      });
      tip.innerHTML = '<div class="rm-chart__tip-title">' + data.labels[i] + "</div>" + rows;
      tip.style.opacity = "1";
      var tw = tip.offsetWidth;
      var left = x(i) + 14;
      if (left + tw > W) left = x(i) - tw - 14;
      tip.style.left = left + "px";
      tip.style.top = pad.t + "px";
    }
    function hide() {
      tip.style.opacity = "0"; cursor.setAttribute("opacity", 0);
      dots.forEach(function (d) { d.setAttribute("opacity", 0); });
    }
    hit.addEventListener("mousemove", function (e) {
      var r = svg.getBoundingClientRect();
      var i = Math.round(((e.clientX - r.left - pad.l) / iw) * (n - 1));
      show(Math.max(0, Math.min(n - 1, i)));
    });
    hit.addEventListener("mouseleave", hide);
    host.insertBefore(svg, host.firstChild);
  };

  var charts = $$("[data-rm-chart]").map(function (h) { return new Chart(h); });
  $$("[data-rm-chart-range]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var card = btn.closest(".rm-card") || document;
      var host = card.querySelector("[data-rm-chart]");
      var chart = charts.find(function (c) { return c.host === host; });
      if (chart) chart.setRange(btn.getAttribute("data-rm-chart-range"));
    });
  });

  /* Sparklines ------------------------------------------------------------ */
  $$("[data-rm-spark]").forEach(function (node) {
    var v = node.getAttribute("data-rm-spark").split(",").map(Number);
    var W = 104, H = 40, max = Math.max.apply(null, v), min = Math.min.apply(null, v), span = max - min || 1;
    var pts = v.map(function (val, i) { return [(i / (v.length - 1)) * W, 4 + (1 - (val - min) / span) * (H - 8)]; });
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, class: "rm-spark", "aria-hidden": "true" });
    var id = "rm-spark-" + (++uid);
    var g = el("linearGradient", { id: id, x1: 0, y1: 0, x2: 0, y2: 1 }, el("defs", {}, svg));
    el("stop", { offset: "0%", "stop-color": "currentColor", "stop-opacity": 0.3 }, g);
    el("stop", { offset: "100%", "stop-color": "currentColor", "stop-opacity": 0 }, g);
    var d = smoothPath(pts);
    el("path", { d: d + " L" + W + "," + H + " L0," + H + " Z", fill: "url(#" + id + ")" }, svg);
    el("path", { d: d, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round" }, svg);
    node.replaceWith(svg);
    svg.classList.add.apply(svg.classList, node.className.split(" ").filter(Boolean));
  });

  /* Donut ----------------------------------------------------------------- */
  // Config: { label?, center?, items: [{ label, value, color }] }
  $$("[data-rm-donut]").forEach(function (host) {
    var cfg = JSON.parse(host.querySelector("script[type='application/json']").textContent);
    var total = cfg.items.reduce(function (a, b) { return a + b.value; }, 0);
    var R = 42, C = 2 * Math.PI * R, gap = cfg.items.length > 1 ? 1.6 : 0, offset = 0;
    var svg = el("svg", { viewBox: "0 0 100 100", role: "img", "aria-label": cfg.label || "Breakdown" });
    var track = el("circle", { cx: 50, cy: 50, r: R }, svg);
    track.style.stroke = "var(--rm-surface-2)";
    cfg.items.forEach(function (it) {
      var len = (it.value / total) * C;
      var c = el("circle", { cx: 50, cy: 50, r: R, "stroke-dashoffset": -offset, "stroke-linecap": "round" }, svg);
      c.style.stroke = it.color;
      c.setAttribute("stroke-dasharray", reduceMotion ? Math.max(0, len - gap) + " " + C : "0 " + C);
      if (!reduceMotion) requestAnimationFrame(function () { requestAnimationFrame(function () { c.setAttribute("stroke-dasharray", Math.max(0, len - gap) + " " + C); }); });
      offset += len;
    });
    host.insertBefore(svg, host.firstChild);
    var center = document.createElement("div");
    center.className = "rm-donut__center";
    center.innerHTML = "<strong></strong><span></span>";
    center.firstChild.textContent = cfg.center || total.toLocaleString();
    center.lastChild.textContent = cfg.caption || "Total";
    host.appendChild(center);
  });


  /* Liquid glass ---------------------------------------------------------- */
  var GLASS_PANELS = ".rm-card, .rm-glass, .rm-modal__dialog, .rm-dropdown__menu, .rm-toast, .rm-auth__card";
  var GLASS_SHEEN = GLASS_PANELS + ", .rm-btn, .rm-icon-btn";
  // Backdrop refraction needs SVG filters in backdrop-filter, which only Chromium supports.
  var canRefract = /Chrome\/\d+/.test(navigator.userAgent) && !/Firefox\//.test(navigator.userAgent) &&
    !window.matchMedia("(prefers-reduced-transparency: reduce)").matches;
  var glassMode = function () { return root.getAttribute("data-rm-glass") || "liquid"; };
  var defs = null, lgId = 0;

  function filterHost() {
    if (defs) return defs;
    // Not display:none — filters inside a hidden <svg> stop resolving.
    var svg = el("svg", { width: 0, height: 0, "aria-hidden": "true", style: "position:absolute;width:0;height:0;overflow:hidden" });
    defs = el("defs", {}, svg);
    document.body.appendChild(svg);
    return defs;
  }

  // Displacement map for a rounded rectangle: neutral (128) inside, pushing samples inward within
  // the bezel so the backdrop bends at the edges like the rim of a lens.
  function lensMap(w, h, r, bezel) {
    var s = Math.max(1, Math.ceil(Math.max(w, h) / 360));
    var cw = Math.ceil(w / s), ch = Math.ceil(h / s);
    var cv = document.createElement("canvas");
    cv.width = cw; cv.height = ch;
    var ctx = cv.getContext("2d"), img = ctx.createImageData(cw, ch), d = img.data;
    var hw = w / 2, hh = h / 2;
    for (var y = 0; y < ch; y++) {
      for (var x = 0; x < cw; x++) {
        var px = (x + 0.5) * s - hw, py = (y + 0.5) * s - hh;
        var qx = Math.abs(px) - (hw - r), qy = Math.abs(py) - (hh - r);
        var nx, ny, dist;
        if (qx > 0 && qy > 0) { var l = Math.hypot(qx, qy) || 1; dist = r - l; nx = qx / l; ny = qy / l; }
        else if (qx > qy) { dist = r - qx; nx = 1; ny = 0; }
        else { dist = r - qy; nx = 0; ny = 1; }
        nx *= px < 0 ? -1 : 1; ny *= py < 0 ? -1 : 1;
        var t = dist < bezel ? 1 - Math.max(0, dist) / bezel : 0;
        var m = t * t;
        var i = (y * cw + x) * 4;
        d[i] = 128 - nx * m * 127;     // R: x displacement (inward)
        d[i + 1] = 128 - ny * m * 127; // G: y displacement (inward)
        d[i + 2] = 128;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL();
  }

  function refract(node) {
    if (!canRefract || glassMode() !== "liquid") {
      node.style.removeProperty("backdrop-filter"); node.style.removeProperty("-webkit-backdrop-filter");
      node._lgKey = null;
      return;
    }
    var w = node.offsetWidth, h = node.offsetHeight;
    if (w < 24 || h < 24) return;
    var cs = getComputedStyle(node);
    var r = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, w / 2, h / 2);
    var key = w + "x" + h + "r" + r;
    if (node._lgKey === key) return;
    node._lgKey = key;
    var bezel = Math.max(12, Math.min(30, r * 1.1));
    var scale = parseFloat(cs.getPropertyValue("--rm-lg-refraction")) || 44;
    if (!node._lgFilter) {
      var id = "rm-lg-" + (++lgId);
      node._lgFilter = el("filter", { id: id, x: 0, y: 0, filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" }, filterHost());
      el("feImage", { x: 0, y: 0, preserveAspectRatio: "none", result: "map" }, node._lgFilter);
      el("feDisplacementMap", { in: "SourceGraphic", in2: "map", xChannelSelector: "R", yChannelSelector: "G" }, node._lgFilter);
    }
    var f = node._lgFilter, img = f.firstChild, disp = f.lastChild;
    f.setAttribute("width", w); f.setAttribute("height", h);
    img.setAttribute("width", w); img.setAttribute("height", h);
    img.setAttribute("href", lensMap(w, h, r, bezel));
    disp.setAttribute("scale", scale);
    var base = cs.getPropertyValue("--rm-lg-filter").trim() || "blur(14px)";
    var value = "url(#" + f.id + ") " + base;
    node.style.setProperty("backdrop-filter", value);
    node.style.setProperty("-webkit-backdrop-filter", value);
  }

  var pending = new Set(), frame = 0;
  function schedule(node) {
    pending.add(node);
    if (!frame) frame = requestAnimationFrame(function () {
      frame = 0;
      pending.forEach(refract);
      pending.clear();
    });
  }
  var ro = "ResizeObserver" in window ? new ResizeObserver(function (entries) {
    entries.forEach(function (e) { schedule(e.target); });
  }) : null;
  function glassify(node) { if (ro) ro.observe(node); schedule(node); }
  function unglass(node) {
    if (ro) ro.unobserve(node);
    if (node._lgFilter) { node._lgFilter.remove(); node._lgFilter = null; }
  }
  $$(GLASS_PANELS).forEach(glassify);

  function setGlass(mode) {
    if (mode === "liquid") root.removeAttribute("data-rm-glass"); else root.setAttribute("data-rm-glass", mode);
    store.set("rm-glass", mode);
    $$(GLASS_PANELS).forEach(function (n) { n._lgKey = null; schedule(n); });
    syncOptions();
  }
  document.addEventListener("rm:theme", function () { $$(GLASS_PANELS).forEach(function (n) { n._lgKey = null; schedule(n); }); });

  // Pointer sheen: the highlight follows the cursor across glass.
  var sheenFrame = 0, sheenEvent = null;
  document.addEventListener("pointermove", function (e) {
    sheenEvent = e;
    if (sheenFrame) return;
    sheenFrame = requestAnimationFrame(function () {
      sheenFrame = 0;
      var t = sheenEvent.target;
      var g = t && t.closest ? t.closest(GLASS_SHEEN) : null;
      if (!g) return;
      var r = g.getBoundingClientRect();
      g.style.setProperty("--mx", ((sheenEvent.clientX - r.left) / r.width) * 100 + "%");
      g.style.setProperty("--my", ((sheenEvent.clientY - r.top) / r.height) * 100 + "%");
    });
  }, { passive: true });

  // Settings radios for theme and glass mode.
  function syncOptions() {
    var theme = root.getAttribute("data-theme") || "dark";
    $$("[data-rm-theme-option]").forEach(function (i) { i.checked = i.getAttribute("data-rm-theme-option") === theme; });
    $$("[data-rm-glass-option]").forEach(function (i) { i.checked = i.getAttribute("data-rm-glass-option") === glassMode(); });
  }
  $$("[data-rm-theme-option]").forEach(function (i) { i.addEventListener("change", function () { if (i.checked) setTheme(i.getAttribute("data-rm-theme-option")); }); });
  $$("[data-rm-glass-option]").forEach(function (i) { i.addEventListener("change", function () { if (i.checked) setGlass(i.getAttribute("data-rm-glass-option")); }); });
  document.addEventListener("rm:theme", syncOptions);
  syncOptions();

  /* Dropdowns ------------------------------------------------------------- */
  $$("[data-rm-dropdown]").forEach(function (dd) {
    var trigger = dd.querySelector("[data-rm-dropdown-trigger]");
    if (!trigger) return;
    trigger.setAttribute("aria-haspopup", "true");
    trigger.setAttribute("aria-expanded", "false");
    trigger.addEventListener("click", function (e) {
      e.stopPropagation();
      $$("[data-rm-dropdown].is-open").forEach(function (o) { if (o !== dd) o.classList.remove("is-open"); });
      trigger.setAttribute("aria-expanded", String(dd.classList.toggle("is-open")));
    });
  });
  document.addEventListener("click", function (e) {
    $$("[data-rm-dropdown].is-open").forEach(function (dd) { if (!dd.contains(e.target)) dd.classList.remove("is-open"); });
  });

  /* Modals ---------------------------------------------------------------- */
  function openModal(m) { m.classList.add("is-open"); var f = m.querySelector("input, button, [tabindex]"); if (f) f.focus(); }
  function closeModal(m) { m.classList.remove("is-open"); }
  $$("[data-rm-modal-open]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var m = document.getElementById(btn.getAttribute("data-rm-modal-open"));
      if (!m) return;
      // Per-row confirm: point the modal's form at this row and name the item.
      var action = btn.getAttribute("data-rm-modal-action"), text = btn.getAttribute("data-rm-modal-text");
      var form = m.querySelector("form");
      if (action && form) form.setAttribute("action", action);
      if (text) $$("[data-rm-modal-text]", m).forEach(function (el) { el.textContent = text; });
      openModal(m);
    });
  });
  $$(".rm-modal").forEach(function (m) {
    m.addEventListener("click", function (e) {
      if (e.target === m || e.target.closest("[data-rm-modal-close]")) closeModal(m);
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    $$(".rm-modal.is-open").forEach(closeModal);
    $$("[data-rm-dropdown].is-open").forEach(function (d) { d.classList.remove("is-open"); });
    setDrawer(false);
  });

  /* Toasts ---------------------------------------------------------------- */
  var ICONS = { green: "M20 6 9 17l-5-5", red: "M18 6 6 18M6 6l12 12", info: "M12 16v-5M12 8h.01" };
  function toast(message, tone) {
    tone = tone || "green";
    var host = document.querySelector(".rm-toasts");
    if (!host) { host = document.createElement("div"); host.className = "rm-toasts"; host.setAttribute("aria-live", "polite"); document.body.appendChild(host); }
    var t = document.createElement("div");
    t.className = "rm-toast rm-glass";
    t.innerHTML = '<span class="rm-icon-tile rm-tone-' + tone + '" style="width:32px;height:32px;border-radius:10px"><svg class="rm-icon rm-icon--sm" viewBox="0 0 24 24"><path d="' + (ICONS[tone] || ICONS.info) + '"/></svg></span><span></span>';
    t.lastChild.textContent = message;
    host.appendChild(t);
    glassify(t);
    setTimeout(function () {
      t.classList.add("is-leaving");
      t.addEventListener("animationend", function () { unglass(t); t.remove(); });
    }, 3200);
  }
  $$("[data-rm-toast]").forEach(function (btn) {
    btn.addEventListener("click", function () { toast(btn.getAttribute("data-rm-toast"), btn.getAttribute("data-rm-toast-tone")); });
  });

  /* Tabs ------------------------------------------------------------------ */
  $$("[data-rm-tabs]").forEach(function (group) {
    group.setAttribute("role", "tablist");
    var tabs = $$(".rm-tab", group);
    var pill = document.createElement("span");
    pill.className = "rm-tabs__pill";
    group.insertBefore(pill, group.firstChild);
    group.classList.add("has-pill");
    var place = function () {
      var a = group.querySelector(".rm-tab.is-active");
      if (!a) { pill.style.width = "0"; return; }
      pill.style.width = a.offsetWidth + "px";
      pill.style.transform = "translateX(" + a.offsetLeft + "px)";
    };
    place();
    if (ro) new ResizeObserver(place).observe(group);
    tabs.forEach(function (tab) {
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(tab.classList.contains("is-active")));
      tab.addEventListener("click", function () {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle("is-active", on);
          t.setAttribute("aria-selected", String(on));
          var panel = t.getAttribute("data-target") && document.querySelector(t.getAttribute("data-target"));
          if (panel) panel.hidden = !on;
        });
        place();
      });
    });
  });

  /* Alerts ---------------------------------------------------------------- */
  $$("[data-rm-dismiss]").forEach(function (btn) {
    btn.addEventListener("click", function () { var a = btn.closest(".rm-alert"); if (a) a.remove(); });
  });

  /* Server flash messages -------------------------------------------------- */
  $$("[data-rm-flash]").forEach(function (el) { toast(el.getAttribute("data-rm-flash"), el.getAttribute("data-rm-flash-tone") || "green"); el.remove(); });

  /* Role editor: per-group "All" toggles and a live count ------------------- */
  $$("[data-rm-perm-form]").forEach(function (form) {
    var count = form.querySelector("[data-rm-perm-count]");
    var groups = $$("[data-rm-perm-group]", form);
    function sync() {
      groups.forEach(function (g) {
        var all = g.querySelector("[data-rm-perm-all]");
        var boxes = $$("[data-rm-perm]:not(:disabled)", g);
        if (!all || all.disabled) return;
        var on = boxes.filter(function (b) { return b.checked; }).length;
        all.disabled = boxes.length === 0;
        all.checked = boxes.length > 0 && on === boxes.length;
        all.indeterminate = on > 0 && on < boxes.length;
      });
      if (count) count.textContent = $$("[data-rm-perm]:checked", form).length + " selected";
    }
    groups.forEach(function (g) {
      var all = g.querySelector("[data-rm-perm-all]");
      if (all) all.addEventListener("change", function () {
        $$("[data-rm-perm]:not(:disabled)", g).forEach(function (b) { b.checked = all.checked; });
        sync();
      });
    });
    form.addEventListener("change", function (e) { if (e.target.matches("[data-rm-perm]")) sync(); });
    sync();
  });

  /* Table select-all + bulk bar ------------------------------------------- */
  $$("[data-rm-check-all]").forEach(function (all) {
    var table = all.closest("table");
    var scope = table.closest(".rm-card") || document;
    var bar = scope.querySelector("[data-rm-bulkbar]");
    var boxes = $$("[data-rm-check]", table);
    var sync = function () {
      boxes.forEach(function (b) { b.closest("tr").classList.toggle("is-selected", b.checked); });
      var n = boxes.filter(function (b) { return b.checked; }).length;
      all.checked = n === boxes.length;
      all.indeterminate = n > 0 && n < boxes.length;
      if (bar) {
        bar.classList.toggle("is-visible", n > 0);
        var count = bar.querySelector("[data-rm-bulk-count]");
        if (count) count.textContent = n;
      }
    };
    all.addEventListener("change", function () { boxes.forEach(function (b) { b.checked = all.checked; }); sync(); });
    boxes.forEach(function (b) { b.addEventListener("change", sync); });
  });

  window.Rustmin = { toast: toast, setTheme: setTheme, setGlass: setGlass, refract: function (n) { n._lgKey = null; refract(n); }, charts: charts, css: css };
})();
