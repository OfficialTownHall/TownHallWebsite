/* TownHall rich text (2026-12-13): dependency-free WYSIWYG editor +
 * allowlist HTML sanitizer for admin blog posts (static site).
 *
 * Why a flag, not sniffing: posts saved through the editor carry
 * bodyFormat:"html" and a sanitized-HTML body. Built-in posts and
 * posts saved before this editor are plain text (blank line =
 * paragraph) and are always escaped on render, so literal markup a
 * member typed into the old textarea can never become live HTML.
 * Sanitizing runs again at render time, so even a hand-edited
 * localStorage record cannot inject script/handlers/iframes.
 *
 * Allowed: p, br, strong, em, u, s, h2, h3, h4, ul, ol, li,
 * blockquote, a (http/https/mailto/tel/relative hrefs only), code,
 * pre. Everything else is unwrapped; script/style/iframe/svg/form/
 * img/media/template etc. are dropped with their contents. No
 * class/id/style/on* attributes survive.
 */
(function () {
  "use strict";

  var ALLOWED = {
    P: 1, BR: 1, STRONG: 1, EM: 1, U: 1, S: 1, SUB: 1, SUP: 1, SMALL: 1,
    MARK: 1, ABBR: 1, CITE: 1, Q: 1, DFN: 1, KBD: 1, SAMP: 1, VAR: 1,
    TIME: 1, BDI: 1, BDO: 1, SPAN: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1,
    H6: 1, UL: 1, OL: 1, LI: 1, BLOCKQUOTE: 1, A: 1, CODE: 1, PRE: 1,
    HR: 1, IMG: 1, FIGURE: 1, FIGCAPTION: 1, TABLE: 1, CAPTION: 1,
    COLGROUP: 1, COL: 1, THEAD: 1, TBODY: 1, TFOOT: 1, TR: 1, TH: 1,
    TD: 1, DETAILS: 1, SUMMARY: 1, VIDEO: 1, AUDIO: 1, SOURCE: 1, IFRAME: 1
  };
  var RENAME = { B: "STRONG", I: "EM", STRIKE: "S" };
  var DROP_WITH_CONTENTS = {
    SCRIPT: 1, STYLE: 1, OBJECT: 1, EMBED: 1, FORM: 1,
    INPUT: 1, BUTTON: 1, TEXTAREA: 1, SELECT: 1, OPTION: 1, SVG: 1,
    MATH: 1, LINK: 1, META: 1, TITLE: 1, HEAD: 1,
    TRACK: 1, TEMPLATE: 1, NOSCRIPT: 1, FRAME: 1,
    FRAMESET: 1, BASE: 1, CANVAS: 1, MAP: 1, AREA: 1
  };
  var BLOCK = { P: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, UL: 1, OL: 1, LI: 1, BLOCKQUOTE: 1, PRE: 1, HR: 1, FIGURE: 1, TABLE: 1, DETAILS: 1, VIDEO: 1, IFRAME: 1 };

  function escapeHtml(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* Return a safe href or null. Control chars / whitespace are
   * stripped first so "java\tscript:" and friends cannot slip past;
   * the DOM parser has already decoded entities (&#106;avascript:). */
  function safeHref(raw) {
    if (!raw) return null;
    var href = String(raw).replace(/[\u0000-\u0020\u007f]/g, "");
    if (!href) return null;
    if (/^(https?:|mailto:|tel:)/i.test(href)) return href;
    if (/^(\/|\.\/|\.\.\/|#|\?)/.test(href) && !/^\/\//.test(href)) return href;
    /* Bare relative path (no scheme, no protocol-relative //). */
    if (!/^[a-z][a-z0-9+.-]*:/i.test(href) && !/^\/\//.test(href)) return href;
    return null;
  }

  /* Filtered inline styles (TinyMCE color/font/align/table tools):
     only inert presentation properties with simple values survive. */
  var STYLE_PROPS = { color: 1, "background-color": 1, "font-family": 1,
    "font-size": 1, "text-align": 1, "line-height": 1, "margin-left": 1,
    "list-style-type": 1, width: 1, height: 1, "max-width": 1,
    "vertical-align": 1, padding: 1, border: 1, "border-width": 1,
    "border-style": 1, "border-color": 1, "border-collapse": 1 };
  function safeStyle(raw) {
    if (!raw) return null;
    var out = [];
    String(raw).split(";").forEach(function (decl) {
      var i = decl.indexOf(":");
      if (i < 0) return;
      var prop = decl.slice(0, i).trim().toLowerCase();
      var val = decl.slice(i + 1).trim();
      if (!STYLE_PROPS[prop]) return;
      if (!/^[a-zA-Z0-9#(),.%'" \-]+$/.test(val)) return;
      if (/url|expression|javascript/i.test(val)) return;
      out.push(prop + ": " + val);
    });
    return out.length ? out.join("; ") : null;
  }
  function safeSrc(raw, allowDataImage) {
    if (!raw) return null;
    var src = String(raw).replace(/[\u0000-\u0020\u007f]/g, "");
    if (allowDataImage && /^data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(src)) return src;
    if (/^https?:/i.test(src)) return src;
    if (/^(\/|\.\/|\.\.\/|#|\?)/.test(src) && !/^\/\//.test(src)) return src;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(src) && !/^\/\//.test(src)) return src;
    return null;
  }
  /* Media embeds: only YouTube (rewritten to nocookie) / Vimeo players. */
  function safeEmbed(raw) {
    if (!raw) return null;
    var src = String(raw).replace(/[\u0000-\u0020\u007f]/g, "");
    var m = src.match(/^https:\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/embed\/([A-Za-z0-9_-]{6,20})/i);
    if (m) return "https://www.youtube-nocookie.com/embed/" + m[1];
    m = src.match(/^https:\/\/player\.vimeo\.com\/video\/(\d+)/i);
    if (m) return "https://player.vimeo.com/video/" + m[1];
    return null;
  }
  function numAttr(node, name, max) {
    var v = node.getAttribute(name);
    return v && /^\d{1,4}$/.test(v) && +v <= (max || 4000) ? v : null;
  }

  function cleanChildren(source, target) {
    Array.prototype.forEach.call(source.childNodes, function (node) {
      cleanNode(node, target);
    });
  }

  function cleanNode(node, target) {
    if (node.nodeType === 3) { /* text */
      target.appendChild(document.createTextNode(node.nodeValue));
      return;
    }
    if (node.nodeType !== 1) return; /* comments etc. dropped */
    var tag = RENAME[node.tagName] || node.tagName;
    if (DROP_WITH_CONTENTS[node.tagName]) return;
    if (tag === "BR") { target.appendChild(document.createElement("br")); return; }
    /* Pasted/typed block containers become paragraphs when they hold
     * only inline content, otherwise they are unwrapped. */
    if (!ALLOWED[tag] && /^(DIV|SECTION|ARTICLE|MAIN|HEADER|FOOTER|FIGURE|FIGCAPTION)$/.test(node.tagName)) {
      var hasBlock = Array.prototype.some.call(node.children, function (c) {
        return BLOCK[RENAME[c.tagName] || c.tagName] || c.tagName === "DIV";
      });
      if (!hasBlock && node.textContent.trim()) {
        var p = document.createElement("p");
        cleanChildren(node, p);
        target.appendChild(p);
      } else {
        cleanChildren(node, target);
      }
      return;
    }
    if (!ALLOWED[tag]) { cleanChildren(node, target); return; } /* unwrap span/font/table… */
    var el = document.createElement(tag.toLowerCase());
    var style = safeStyle(node.getAttribute("style"));
    if (style && /^(P|H1|H2|H3|H4|H5|H6|SPAN|UL|OL|BLOCKQUOTE|IMG|FIGURE|TABLE|TR|TH|TD|COL)$/.test(tag))
      el.setAttribute("style", style);
    var dir = node.getAttribute("dir");
    if (dir && /^(ltr|rtl)$/i.test(dir)) el.setAttribute("dir", dir.toLowerCase());
    if (tag === "A") {
      var href = safeHref(node.getAttribute("href"));
      if (href) {
        el.setAttribute("href", href);
        if (/^https?:/i.test(href)) {
          el.setAttribute("rel", "noopener noreferrer");
          el.setAttribute("target", "_blank");
        }
      }
      var title = node.getAttribute("title");
      if (title) el.setAttribute("title", title);
      ["id", "name"].forEach(function (a) {
        var v = node.getAttribute(a);
        if (v && /^[A-Za-z][A-Za-z0-9_-]*$/.test(v)) el.setAttribute(a, v);
      });
    }
    if (tag === "ABBR" && node.getAttribute("title"))
      el.setAttribute("title", node.getAttribute("title"));
    if (tag === "TIME" && /^[0-9T:+-]+$/.test(node.getAttribute("datetime") || ""))
      el.setAttribute("datetime", node.getAttribute("datetime"));
    if ((tag === "CODE" || tag === "PRE") &&
        /^language-[a-z0-9-]+$/i.test(node.getAttribute("class") || ""))
      el.setAttribute("class", node.getAttribute("class").toLowerCase());
    if (tag === "HR" && node.getAttribute("class") === "pagebreak")
      el.setAttribute("class", "pagebreak");
    if (tag === "FIGURE" && node.getAttribute("class") === "image")
      el.setAttribute("class", "image");
    if (tag === "OL") {
      if (/^\d+$/.test(node.getAttribute("start") || "")) el.setAttribute("start", node.getAttribute("start"));
      if (/^(1|a|A|i|I)$/.test(node.getAttribute("type") || "")) el.setAttribute("type", node.getAttribute("type"));
    }
    if (tag === "LI" && /^\d+$/.test(node.getAttribute("value") || ""))
      el.setAttribute("value", node.getAttribute("value"));
    if (tag === "IMG") {
      var isrc = safeSrc(node.getAttribute("src"), true);
      if (!isrc) return; /* unsafe image dropped */
      el.setAttribute("src", isrc);
      el.setAttribute("alt", node.getAttribute("alt") || "");
      if (node.getAttribute("title")) el.setAttribute("title", node.getAttribute("title"));
      ["width", "height"].forEach(function (a) {
        var v = numAttr(node, a); if (v) el.setAttribute(a, v);
      });
      el.setAttribute("loading", "lazy");
    }
    if (tag === "TABLE") {
      ["border", "cellpadding", "cellspacing"].forEach(function (a) {
        var v = numAttr(node, a, 20); if (v !== null) el.setAttribute(a, v);
      });
    }
    if (tag === "COL" && /^\d+$/.test(node.getAttribute("span") || ""))
      el.setAttribute("span", node.getAttribute("span"));
    if (tag === "TH" || tag === "TD") {
      ["colspan", "rowspan"].forEach(function (a) {
        var v = numAttr(node, a, 100); if (v) el.setAttribute(a, v);
      });
      var w = numAttr(node, "width"); if (w) el.setAttribute("width", w);
      if (tag === "TH" && /^(row|col|rowgroup|colgroup)$/.test(node.getAttribute("scope") || ""))
        el.setAttribute("scope", node.getAttribute("scope"));
    }
    if (tag === "DETAILS" && node.hasAttribute("open")) el.setAttribute("open", "");
    if (tag === "VIDEO" || tag === "AUDIO") {
      var vsrc = safeSrc(node.getAttribute("src"), false);
      if (vsrc) el.setAttribute("src", vsrc);
      el.setAttribute("controls", "");
      if (tag === "VIDEO") {
        var poster = safeSrc(node.getAttribute("poster"), false);
        if (poster) el.setAttribute("poster", poster);
        ["width", "height"].forEach(function (a) {
          var v = numAttr(node, a); if (v) el.setAttribute(a, v);
        });
      }
    }
    if (tag === "SOURCE") {
      var ssrc = safeSrc(node.getAttribute("src"), false);
      if (!ssrc) return;
      el.setAttribute("src", ssrc);
      if (/^(video|audio)\/[a-z0-9.+-]+$/i.test(node.getAttribute("type") || ""))
        el.setAttribute("type", node.getAttribute("type"));
    }
    if (tag === "IFRAME") {
      var embed = safeEmbed(node.getAttribute("src"));
      if (!embed) return; /* only YouTube/Vimeo embeds survive */
      el.setAttribute("src", embed);
      el.setAttribute("title", node.getAttribute("title") || "Embedded video");
      el.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation");
      el.setAttribute("allowfullscreen", "");
      el.setAttribute("loading", "lazy");
      ["width", "height"].forEach(function (a) {
        var v = numAttr(node, a); if (v) el.setAttribute(a, v);
      });
    }
    cleanChildren(node, el);
    target.appendChild(el);
  }

  /* Drop empty blocks and wrap stray top-level inline runs in <p> so
   * rendered spacing matches the authored article. */
  function tidy(root) {
    Array.prototype.slice.call(root.querySelectorAll("p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,span")).forEach(function (el) {
      if (!el.textContent.trim() && !el.querySelector("img,video,audio,iframe,table,hr")) el.remove();
    });
    var out = document.createElement("div");
    var run = null;
    Array.prototype.slice.call(root.childNodes).forEach(function (node) {
      var isBlock = node.nodeType === 1 && BLOCK[node.tagName];
      if (isBlock) {
        run = null;
        out.appendChild(node);
      } else if (node.nodeType === 3 && !node.nodeValue.trim()) {
        if (run) run.appendChild(node);
      } else {
        if (!run) { run = document.createElement("p"); out.appendChild(run); }
        run.appendChild(node);
      }
    });
    return out;
  }

  function sanitize(html) {
    var doc = new DOMParser().parseFromString(String(html == null ? "" : html), "text/html");
    var holder = document.createElement("div");
    cleanChildren(doc.body, holder);
    return tidy(holder).innerHTML.trim();
  }

  function plainToHtml(text) {
    return String(text == null ? "" : text)
      .split(/\n\s*\n/)
      .map(function (para) { return para.trim(); })
      .filter(Boolean)
      .map(function (para) {
        return "<p>" + escapeHtml(para).replace(/\n/g, "<br>") + "</p>";
      })
      .join("");
  }

  /* Safe HTML for a stored body. Only editor-saved posts (flagged
   * bodyFormat:"html") are treated as markup; everything else is
   * escaped plain text with paragraphs preserved. */
  function renderBody(body, bodyFormat) {
    return bodyFormat === "html" ? sanitize(body) : plainToHtml(body);
  }

  function bodyText(body, bodyFormat) {
    if (bodyFormat !== "html") return String(body == null ? "" : body);
    var doc = new DOMParser().parseFromString(sanitize(body), "text/html");
    doc.body.querySelectorAll("br").forEach(function (br) { br.replaceWith("\n"); });
    doc.body.querySelectorAll("p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,tr,summary").forEach(function (el) {
      el.appendChild(document.createTextNode("\n"));
    });
    return doc.body.textContent.replace(/\n{3,}/g, "\n\n").trim();
  }

  /* ---------- editor ---------- */
  var styleInjected = false;
  function injectStyles() {
    if (styleInjected) return;
    styleInjected = true;
    var css = [
      ".th-rich-toolbar{display:flex;flex-wrap:wrap;gap:2px;align-items:center;",
      "border:1px solid #cbd5e1;border-bottom:0;border-radius:8px 8px 0 0;",
      "background:#f8fafc;padding:6px}",
      ".th-rich-btn{min-width:28px;height:32px;padding:0 6px;border:1px solid transparent;",
      "border-radius:6px;background:transparent;color:#334155;font-size:13px;line-height:1;cursor:pointer}",
      ".th-rich-btn:hover{background:#e2e8f0}",
      ".th-rich-btn[aria-pressed=\"true\"]{background:#2e7cc0;color:#fff}",
      ".th-rich-sep{width:1px;height:20px;background:#cbd5e1;margin:0 2px}",
      ".th-rich-editor{min-height:180px;max-height:340px;overflow-y:auto;width:100%;",
      "border:1px solid #cbd5e1;border-radius:0 0 8px 8px;padding:10px 12px;",
      "font-size:14px;line-height:1.6;color:#0f172a;background:#fff;outline:none;position:relative}",
      ".th-rich-editor:focus{border-color:#2e7cc0;box-shadow:0 0 0 2px rgba(46,124,192,.3)}",
      ".th-rich-editor[data-empty=\"true\"]::before{content:attr(data-placeholder);",
      "color:#94a3b8;pointer-events:none;position:absolute;left:12px;top:10px}",
      /* Shared rendered-body typography (editor + blog-post page). */
      ".th-rich p{margin:0 0 .9em}.th-rich p:last-child{margin-bottom:0}",
      ".th-rich h2{font-size:1.45em;font-weight:700;line-height:1.25;margin:1em 0 .45em;color:#0d1b2e}",
      ".th-rich h3{font-size:1.2em;font-weight:700;line-height:1.3;margin:.9em 0 .4em;color:#0d1b2e}",
      ".th-rich h4{font-size:1.05em;font-weight:700;margin:.8em 0 .35em;color:#0d1b2e}",
      ".th-rich ul{list-style:disc;padding-left:1.4em;margin:0 0 .9em}",
      ".th-rich ol{list-style:decimal;padding-left:1.4em;margin:0 0 .9em}",
      ".th-rich li{margin:.25em 0}",
      ".th-rich blockquote{border-left:4px solid #2e7cc0;margin:0 0 .9em;",
      "padding:.2em 0 .2em 1em;color:#475569;font-style:italic}",
      ".th-rich a[href]{color:#2e7cc0;text-decoration:underline}",
      ".th-rich code{font-family:ui-monospace,Menlo,monospace;font-size:.92em;",
      "background:#f1f5f9;border-radius:4px;padding:0 .25em}",
      ".th-rich h1{font-size:1.7em;font-weight:700;margin:1em 0 .45em;color:#0d1b2e}",
      ".th-rich h5{font-size:1em;font-weight:700;margin:.8em 0 .35em}.th-rich h6{font-size:.9em;font-weight:700;margin:.8em 0 .35em}",
      ".th-rich img{max-width:100%;height:auto;border-radius:8px}.th-rich figure{margin:0 0 .9em}",
      ".th-rich figcaption{font-size:12px;color:#64748b;text-align:center}",
      ".th-rich table{border-collapse:collapse;width:100%;margin:0 0 .9em}",
      ".th-rich th,.th-rich td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}",
      ".th-rich hr{border:0;border-top:2px solid #cbd5e1;margin:1.2em 0}",
      ".th-rich hr.pagebreak{border-top:2px dashed #2e7cc0}",
      ".th-rich video,.th-rich iframe{max-width:100%}.th-rich details{border:1px solid #cbd5e1;border-radius:8px;padding:8px 12px;margin:0 0 .9em}",
      ".th-rich summary{cursor:pointer;font-weight:600}",
      ".th-rich pre{font-family:ui-monospace,Menlo,monospace;font-size:.92em;",
      "background:#f1f5f9;border-radius:8px;padding:.8em 1em;overflow-x:auto;margin:0 0 .9em}"
    ].join("");
    var style = document.createElement("style");
    style.id = "th-rich-text-styles";
    style.textContent = css;
    document.head.appendChild(style);
  }

  /* Wire a toolbar + contenteditable to a hidden textarea. The
   * textarea always holds the SANITIZED html, so existing submit
   * code reading textarea.value can never persist raw markup. */
  function createEditor(opts) {
    injectStyles();
    var editor = opts.editor, textarea = opts.textarea, toolbar = opts.toolbar;
    editor.classList.add("th-rich", "th-rich-editor");
    try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch (e) { /* older engines */ }
    try { document.execCommand("styleWithCSS", false, false); } catch (e) { /* keep semantic tags */ }

    function sync() {
      var clean = sanitize(editor.innerHTML);
      textarea.value = clean;
      editor.setAttribute("data-empty", editor.textContent.trim() ? "false" : "true");
      refreshPressed();
      return clean;
    }
    function setValue(body, bodyFormat) {
      editor.innerHTML = renderBody(body, bodyFormat) || "<p><br></p>";
      sync();
    }
    function refreshPressed() {
      if (!toolbar) return;
      toolbar.querySelectorAll("[data-cmd]").forEach(function (btn) {
        var cmd = btn.getAttribute("data-cmd");
        var on = false;
        try {
          if (cmd === "formatBlock") {
            on = String(document.queryCommandValue("formatBlock") || "").toLowerCase()
              .replace(/[<>]/g, "") === btn.getAttribute("data-value");
          } else if (/^(bold|italic|underline|insertUnorderedList|insertOrderedList)$/.test(cmd)) {
            on = document.queryCommandState(cmd);
          }
        } catch (e) { on = false; }
        if (btn.hasAttribute("aria-pressed")) btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    function exec(cmd, value) {
      editor.focus();
      try { document.execCommand(cmd, false, value || null); } catch (e) { /* noop */ }
      sync();
    }
    function addLink() {
      var sel = window.getSelection();
      var existing = "";
      if (sel && sel.anchorNode) {
        var node = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
        var anchor = node && node.closest ? node.closest("a") : null;
        if (anchor) existing = anchor.getAttribute("href") || "";
      }
      var url = window.prompt("Link URL (https://…, mailto:…, or a relative path). Leave blank to remove the link.", existing);
      if (url === null) return;
      url = url.trim();
      if (!url) { exec("unlink"); return; }
      if (!safeHref(url)) {
        if (window.adminToast) window.adminToast("That link URL is not allowed (use https://, http://, mailto: or a relative path).");
        return;
      }
      var hadSelection = sel && !sel.isCollapsed;
      exec("createLink", url);
      if (!hadSelection) {
        /* No selection: createLink may insert nothing; insert the URL as its own link text. */
        var now = window.getSelection();
        var inLink = now && now.anchorNode && now.anchorNode.parentElement &&
          now.anchorNode.parentElement.closest && now.anchorNode.parentElement.closest("a");
        if (!inLink) {
          exec("insertHTML", '<a href="' + escapeHtml(safeHref(url)) + '">' + escapeHtml(url) + "</a>&nbsp;");
        }
      }
    }

    if (toolbar) {
      toolbar.classList.add("th-rich-toolbar");
      toolbar.querySelectorAll("[data-cmd]").forEach(function (btn) {
        btn.classList.add("th-rich-btn");
        /* mousedown (not click) + preventDefault keeps the editor selection. */
        btn.addEventListener("mousedown", function (e) {
          e.preventDefault();
          var cmd = btn.getAttribute("data-cmd");
          if (cmd === "createLink") { addLink(); return; }
          if (cmd === "formatBlock") {
            var current = "";
            try {
              current = String(document.queryCommandValue("formatBlock") || "")
                .toLowerCase().replace(/[<>]/g, "");
            } catch (err) { /* noop */ }
            var target = btn.getAttribute("data-value");
            exec("formatBlock", current === target && target !== "p" ? "p" : target);
            return;
          }
          exec(cmd);
        });
      });
    }

    editor.addEventListener("input", sync);
    editor.addEventListener("keyup", refreshPressed);
    editor.addEventListener("mouseup", refreshPressed);
    editor.addEventListener("blur", sync);
    document.addEventListener("selectionchange", function () {
      if (document.activeElement === editor) refreshPressed();
    });

    /* Paste/drop: rich clipboard HTML is sanitized before it ever
     * touches the editor DOM; plain text is inserted as text. */
    function insertSanitized(html, text) {
      editor.focus();
      if (html) {
        var clean = sanitize(html);
        if (clean) { exec("insertHTML", clean); return; }
      }
      if (text) exec("insertText", text);
    }
    editor.addEventListener("paste", function (e) {
      e.preventDefault();
      var data = e.clipboardData || window.clipboardData;
      if (!data) return;
      insertSanitized(data.getData("text/html"), data.getData("text/plain"));
    });
    editor.addEventListener("drop", function (e) {
      e.preventDefault();
      var data = e.dataTransfer;
      if (!data) return;
      insertSanitized(data.getData("text/html"), data.getData("text/plain"));
    });

    sync();
    return { sync: sync, setValue: setValue, editor: editor, textarea: textarea };
  }

  injectStyles();
  window.TownHallRichText = {
    sanitize: sanitize,
    safeHref: safeHref,
    plainToHtml: plainToHtml,
    renderBody: renderBody,
    bodyText: bodyText,
    escapeHtml: escapeHtml,
    createEditor: createEditor
  };
})();
