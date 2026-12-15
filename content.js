/* Element Context Picker - content script (MV3) */
(() => {
  if (window.__ecpLoaded) return;
  window.__ecpLoaded = true;

  const OVL = "__ecp_overlay";
  const LBL = "__ecp_label";
  const TST = "__ecp_toast";
  const FENCE = String.fromCharCode(96, 96, 96);
  const VERSION = (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.getManifest)
    ? chrome.runtime.getManifest().version
    : "dev";

  let active = false;
  let rafPending = false;
  let lastX = 0;
  let lastY = 0;
  let selected = [];
  let toastTimer = null;

  const overlay = document.createElement("div");
  overlay.id = OVL;
  Object.assign(overlay.style, {
    position: "fixed",
    zIndex: "2147483646",
    pointerEvents: "none",
    border: "1px solid #4c9aff",
    background: "rgba(76,154,255,0.10)",
    borderRadius: "2px",
    display: "none",
    boxSizing: "border-box"
  });

  const labelEl = document.createElement("div");
  labelEl.id = LBL;
  Object.assign(labelEl.style, {
    position: "fixed",
    zIndex: "2147483647",
    pointerEvents: "none",
    background: "#10151f",
    color: "#e8eef8",
    font: "11px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    padding: "2px 6px",
    borderRadius: "3px",
    display: "none",
    boxShadow: "0 2px 10px rgba(0,0,0,.4)",
    whiteSpace: "nowrap"
  });

  function mount() {
    const root = document.documentElement;
    if (!overlay.isConnected) root.appendChild(overlay);
    if (!labelEl.isConnected) root.appendChild(labelEl);
  }

  function toast(text, ms) {
    let t = document.getElementById(TST);
    if (!t) {
      t = document.createElement("div");
      t.id = TST;
      Object.assign(t.style, {
        position: "fixed",
        left: "50%",
        bottom: "24px",
        transform: "translateX(-50%)",
        zIndex: "2147483647",
        pointerEvents: "none",
        background: "#10151f",
        color: "#e8eef8",
        border: "1px solid #2b3a55",
        font: "12px/1.5 ui-sans-serif, system-ui, sans-serif",
        padding: "7px 12px",
        borderRadius: "8px",
        boxShadow: "0 4px 20px rgba(0,0,0,.45)",
        maxWidth: "80vw",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis"
      });
      document.documentElement.appendChild(t);
    }
    t.textContent = text;
    t.style.display = "block";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.style.display = "none"; }, ms || 1800);
  }

  function isOurs(el) {
    return !!(el && el.closest && el.closest("#" + OVL + ",#" + LBL + ",#" + TST));
  }

  function uniqueId(el) {
    if (!el.id) return null;
    try {
      return document.querySelectorAll("#" + CSS.escape(el.id)).length === 1 ? el.id : null;
    } catch (e) {
      return null;
    }
  }

  function isUnique(sel) {
    try {
      return document.querySelectorAll(sel).length === 1;
    } catch (e) {
      return false;
    }
  }

  function attrValue(v) {
    return "\"" + String(v).replace(/\\/g, "\\\\").replace(/"/g, "\\\"") + "\"";
  }

  const STATE_CLASS = /^(is-|has-|active$|selected$|flex$|grid$|hidden$|block$|inline|absolute$|relative$|fixed$|sticky$|w-|h-|z-|p-|m-|gap-|text-|bg-|border-|rounded|shadow|opacity-|transition|duration-|ease-|transform|translate|rotate|scale)/;

  function stableSelector(el) {
    if (!(el instanceof Element)) return "";
    const tag = el.tagName.toLowerCase();
    const id = uniqueId(el);
    if (id) return "#" + CSS.escape(id);

    const attrs = [];
    for (const a of el.attributes) {
      if (
        a.name.indexOf("data-") === 0 ||
        a.name === "aria-label" ||
        a.name === "name" ||
        a.name === "role" ||
        a.name === "type"
      ) {
        if (a.value !== null) attrs.push(a.name);
      }
    }
    const rank = (n) => (n.indexOf("data-") === 0 ? 0 : n === "aria-label" ? 1 : n === "name" ? 2 : n === "role" ? 3 : 4);
    attrs.sort((a, b) => rank(a) - rank(b));

    for (let i = 0; i < attrs.length; i++) {
      for (let j = i; j < attrs.length; j++) {
        const sel = tag + attrs.slice(i, j + 1).map((n) => {
          const v = el.getAttribute(n);
          return v ? "[" + n + "=" + attrValue(v) + "]" : "[" + n + "]";
        }).join("");
        if (isUnique(sel)) return sel;
      }
    }

    const classes = Array.from(el.classList).filter((c) => !STATE_CLASS.test(c) && c.indexOf(":") === -1);
    for (let k = classes.length; k >= 1; k--) {
      const sel = tag + classes.slice(0, k).map((c) => "." + CSS.escape(c)).join("");
      if (isUnique(sel)) return sel;
    }
    return "";
  }

  function cssPath(el) {
    if (!(el instanceof Element)) return "";
    const parts = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const id = uniqueId(cur);
      if (id) { parts.unshift("#" + CSS.escape(id)); break; }
      const anchor = stableSelector(cur);
      if (anchor && anchor !== cur.tagName.toLowerCase()) { parts.unshift(anchor); break; }
      let part = cur.tagName.toLowerCase();
      const parent = cur.parentElement;
      if (parent) {
        const same = Array.from(parent.children).filter((c) => c.tagName === cur.tagName);
        if (same.length > 1) part += ":nth-of-type(" + (same.indexOf(cur) + 1) + ")";
      }
      parts.unshift(part);
      cur = parent;
      if (cur === document.documentElement) { parts.unshift("html"); break; }
    }
    return parts.join(" > ");
  }

  const LANDMARKS = "main, header, nav, aside, footer, section, article, form, dialog, [role='main'], [role='navigation'], [role='region'], [role='contentinfo']";

  function landmark(el) {
    let cur = el.parentElement;
    while (cur && cur !== document.documentElement) {
      try {
        if (cur.matches(LANDMARKS)) {
          const sel = stableSelector(cur) || cssPath(cur);
          let heading = "";
          let dynamic = false;
          const h = cur.querySelector("h1, h2, h3, [role='heading']");
          if (h) {
            heading = (h.innerText || h.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80);
            try {
              dynamic = h.matches("[data-hero-headline], [data-hero-copy], [data-dynamic-heading]") ||
                !!h.closest("[data-hero-headline]");
            } catch (e) {}
          }
          return { sel: sel, heading: heading, dynamic: dynamic };
        }
      } catch (e) {}
      cur = cur.parentElement;
    }
    return null;
  }

  function attrsOf(el) {
    const out = [];
    for (const a of el.attributes) {
      const n = a.name;
      if (
        n.indexOf("data-") === 0 ||
        n === "aria-label" || n === "role" || n === "name" ||
        n === "href" || n === "src" || n === "alt" || n === "type"
      ) {
        let v = a.value || "";
        if (v.length > 120) v = v.slice(0, 117) + "...";
        out.push(n + "=" + JSON.stringify(v));
      }
    }
    return out.join("; ");
  }

  function domPath(el) {
    const out = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      let s = cur.tagName.toLowerCase();
      if (cur.id) s += "#" + cur.id;
      if (cur.classList && cur.classList.length) {
        s += "." + Array.from(cur.classList).slice(0, 3).join(".");
      }
      out.unshift(s);
      cur = cur.parentElement;
      if (out.length >= 8) break;
    }
    return out.join(" > ");
  }

  const STYLE_PROPS = [
    "display", "position", "width", "height", "color", "background-color",
    "font-family", "font-size", "font-weight", "line-height", "padding",
    "margin", "border", "border-radius", "gap", "flex-direction",
    "align-items", "justify-content", "box-shadow", "z-index"
  ];

  function stylesOf(el) {
    const cs = getComputedStyle(el);
    return STYLE_PROPS.map((p) => {
      let v = cs.getPropertyValue(p);
      if (!v) return null;
      v = v.trim();
      if (v.length > 80) v = v.slice(0, 77) + "...";
      return p + "=" + v;
    }).filter(Boolean).join("; ");
  }

  function reactComponent(el) {
    try {
      const key = Object.keys(el).find((k) => k.indexOf("__reactFiber$") === 0);
      if (!key) return "";
      let f = el[key];
      for (let i = 0; f && i < 40; i++, f = f.return) {
        const t = f.type;
        let name = "";
        if (typeof t === "function") name = t.displayName || t.name || "";
        else if (t && typeof t === "object") {
          name = t.displayName || (t.render && (t.render.displayName || t.render.name)) || "";
        }
        if (name && name.length > 1 && /^[A-Z]/.test(name)) return name;
      }
    } catch (e) {}
    return "";
  }

  function truncate(s, n) {
    return s.length > n ? s.slice(0, n) + " ... [truncated]" : s;
  }

  function blockFor(el) {
    const r = el.getBoundingClientRect();
    const html = el.outerHTML || "";
    const text = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
    const comp = reactComponent(el);
    const primary = stableSelector(el);
    const positional = cssPath(el);
    const lm = landmark(el);
    const al = attrsOf(el);

    const lines = [];
    lines.push("Selector: " + (primary || positional));
    if (primary && primary !== positional) lines.push("Fallback selector: " + positional);
    if (lm) {
      const hd = lm.heading
        ? (lm.dynamic ? " - heading (hover state): " : " - heading: ") + JSON.stringify(lm.heading)
        : "";
      lines.push("Landmark: " + lm.sel + hd);
    }
    lines.push("DOM path: " + domPath(el));
    if (comp) lines.push("React component: " + comp);
    let tagLine = "<" + el.tagName.toLowerCase();
    if (el.id) tagLine += " id=\"" + el.id + "\"";
    if (typeof el.className === "string" && el.className.trim()) {
      tagLine += " class=\"" + el.className.trim().replace(/\s+/g, " ") + "\"";
    }
    tagLine += ">";
    lines.push("Tag: " + tagLine);
    if (al) lines.push("Attributes: " + al);
    lines.push(
      "Box: " + Math.round(r.width) + "x" + Math.round(r.height) +
      " at (" + Math.round(r.left + window.scrollX) + ", " + Math.round(r.top + window.scrollY) + ")"
    );
    if (text) lines.push("Text: " + JSON.stringify(text.slice(0, 300)));
    lines.push("Styles: " + stylesOf(el));
    lines.push("HTML:");
    lines.push(FENCE + "html");
    lines.push(truncate(html, 4000));
    lines.push(FENCE);
    return lines.join("\n");
  }

  function screenInfo() {
    const s = window.screen || {};
    const dpr = window.devicePixelRatio || 1;
    const parts = [];
    if (s.width && s.height) parts.push(s.width + "x" + s.height);
    if (s.availWidth && s.availHeight) parts.push("available " + s.availWidth + "x" + s.availHeight);
    parts.push("DPR " + (Math.round(dpr * 100) / 100));
    if (window.outerWidth && window.outerHeight) parts.push("window " + window.outerWidth + "x" + window.outerHeight);
    parts.push("viewport " + window.innerWidth + "x" + window.innerHeight);
    return parts.join(" - ");
  }

  function payload(elements) {
    const head = [
      "## Browser element context",
      "URL: " + location.href,
      "Title: " + document.title,
      "Screen: " + screenInfo(),
      "Picker: v" + VERSION,
      ""
    ].join("\n");
    if (elements.length === 1) return head + "\n### Element\n" + blockFor(elements[0]);
    return head + elements.map((el, i) => "\n### Element " + (i + 1) + "\n" + blockFor(el)).join("\n");
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.cssText = "position:fixed;opacity:0;pointer-events:none";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        return ok;
      } catch (e2) {
        return false;
      }
    }
  }

  function place(el) {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) {
      overlay.style.display = "none";
      labelEl.style.display = "none";
      return;
    }
    overlay.style.display = "block";
    overlay.style.left = r.left + "px";
    overlay.style.top = r.top + "px";
    overlay.style.width = r.width + "px";
    overlay.style.height = r.height + "px";

    const tag = el.tagName.toLowerCase();
    const id = el.id ? "#" + el.id : "";
    const cls = el.classList && el.classList.length
      ? "." + Array.from(el.classList).slice(0, 2).join(".")
      : "";
    labelEl.textContent = "<" + tag + ">" + id + cls + "  " + Math.round(r.width) + "x" + Math.round(r.height);
    labelEl.style.display = "block";

    let ly = r.top - 22;
    if (ly < 4) ly = Math.min(window.innerHeight - 20, r.bottom + 4);
    const lx = Math.max(4, Math.min(r.left, window.innerWidth - 40));
    labelEl.style.left = lx + "px";
    labelEl.style.top = ly + "px";
  }

  function onMove(e) {
    if (!active) return;
    lastX = e.clientX;
    lastY = e.clientY;
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      const el = document.elementFromPoint(lastX, lastY);
      if (!el || isOurs(el)) return;
      place(el);
    });
  }

  async function onClick(e) {
    if (!active) return;
    const target = e.target;
    if (!target || !(target instanceof Element) || isOurs(target)) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    if (e.shiftKey && selected.length) {
      if (selected.indexOf(target) === -1) selected.push(target);
      const ok = await copyText(payload(selected));
      toast((ok ? "Copied " : "Copy failed: ") + selected.length + " element(s) - Shift+click to add, Esc to exit");
    } else {
      selected = [target];
      const ok = await copyText(payload(selected));
      toast((ok ? "Copied <" + target.tagName.toLowerCase() + ">" : "Clipboard blocked") + " - click another or Esc to exit");
    }
  }

  function onKey(e) {
    if (!active) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setActive(false);
    }
  }

  function setActive(v) {
    active = v;
    mount();
    overlay.style.display = "none";
    labelEl.style.display = "none";
    if (active) {
      selected = [];
      document.documentElement.style.cursor = "crosshair";
      toast("Picker ON - hover, click to copy, Shift+click to add, Esc to exit", 2600);
    } else {
      document.documentElement.style.cursor = "";
      toast("Picker OFF", 900);
    }
  }

  window.addEventListener("mousemove", onMove, { capture: true, passive: true });
  window.addEventListener("click", onClick, true);
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("scroll", () => {
    if (!active) return;
    overlay.style.display = "none";
    labelEl.style.display = "none";
  }, { capture: true, passive: true });

  if (chrome && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg && msg.type === "ECP_TOGGLE") {
        setActive(!active);
        sendResponse({ active: active });
      }
      return true;
    });
  }
})();
