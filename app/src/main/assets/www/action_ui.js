/* Thunder Gamepad Visual Action Studio:
   Lets anyone build Pad, Keyboard, Mouse, Combo, Macro (including Repeat loops),
   Auto-Click, Stick/Trigger, Limit, Wheel, Page, and Chat actions visually — zero JSON needed. */
(function (global) {
  "use strict";
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const clone = o => JSON.parse(JSON.stringify(o));

  const PAD_GROUPS = [
    {title: "Face Buttons", items: [
      {v: "A", l: "A / ✕", cls: "p-a"}, {v: "B", l: "B / ○", cls: "p-b"},
      {v: "X", l: "X / □", cls: "p-x"}, {v: "Y", l: "Y / △", cls: "p-y"}
    ]},
    {title: "Shoulders & Triggers", items: [
      {v: "LB", l: "LB / L1"}, {v: "RB", l: "RB / R1"},
      {v: "LT", l: "LT / L2"}, {v: "RT", l: "RT / R2"}
    ]},
    {title: "D-Pad", items: [
      {v: "UP", l: "▲ Up"}, {v: "DOWN", l: "▼ Down"},
      {v: "LEFT", l: "◀ Left"}, {v: "RIGHT", l: "▶ Right"}
    ]},
    {title: "Sticks & System", items: [
      {v: "LS", l: "L3 (Left Stick)"}, {v: "RS", l: "R3 (Right Stick)"},
      {v: "START", l: "Start / Options"}, {v: "BACK", l: "Back / Share"},
      {v: "GUIDE", l: "Guide / PS"}, {v: "TOUCHPAD", l: "Touchpad"}
    ]}
  ];

  const KEY_GROUPS = [
    {title: "Common Game Keys", items: [
      ["space", "Space"], ["shift", "Shift"], ["ctrl", "Ctrl"], ["alt", "Alt"],
      ["esc", "Esc"], ["tab", "Tab"], ["enter", "Enter"], ["backspace", "Back"],
      ["cmd", "Win"]
    ]},
    {title: "Arrows & Navigation", items: [
      ["up", "↑"], ["down", "↓"], ["left", "←"], ["right", "→"],
      ["home", "Home"], ["end", "End"], ["page_up", "PgUp"], ["page_down", "PgDn"],
      ["insert", "Ins"], ["delete", "Del"]
    ]},
    {title: "Letters", items: "abcdefghijklmnopqrstuvwxyz".split("").map(c => [c, c.toUpperCase()])},
    {title: "Numbers", items: "1234567890".split("").map(c => [c, c])},
    {title: "Function Keys", items: Array.from({length: 12}, (_, i) => ["f" + (i + 1), "F" + (i + 1)])},
    {title: "Symbols & Numpad", items: [
      ["minus", "-"], ["equals", "="], ["lbracket", "["], ["rbracket", "]"],
      ["semicolon", ";"], ["quote", "'"], ["comma", ","], ["period", "."],
      ["slash", "/"], ["backslash", "\\"], ["backtick", "`"], ["caps_lock", "Caps"],
      ["print_screen", "PrtSc"],
      ["num0", "Num0"], ["num1", "Num1"], ["num2", "Num2"], ["num3", "Num3"], ["num4", "Num4"],
      ["num5", "Num5"], ["num6", "Num6"], ["num7", "Num7"], ["num8", "Num8"], ["num9", "Num9"],
      ["numadd", "Num+"], ["numsub", "Num-"], ["nummul", "Num*"], ["numdiv", "Num/"]
    ]}
  ];

  const MOUSE_ITEMS = [
    {v: "left", l: "Left Click"}, {v: "right", l: "Right Click"}, {v: "middle", l: "Middle Click"},
    {v: "x1", l: "Side Back (X1)"}, {v: "x2", l: "Side Forward (X2)"},
    {v: "scrollup", l: "Scroll Up"}, {v: "scrolldown", l: "Scroll Down"},
    {v: "scrollleft", l: "Scroll Left"}, {v: "scrollright", l: "Scroll Right"}
  ];

  const TABS = [
    {id: "pad", label: "Gamepad"},
    {id: "key", label: "Keyboard"},
    {id: "mouse", label: "Mouse"},
    {id: "combo", label: "Combo"},
    {id: "macro", label: "Macro"},
    {id: "autoclick", label: "Auto-Click"},
    {id: "analog", label: "Stick / Trigger"},
    {id: "special", label: "Page / Chat / More"}
  ];

  function toAct(a) {
    if (a == null || a === "") return {kind: "none"};
    if (typeof a === "string") {
      const i = a.indexOf(":");
      if (i > 0) return {kind: a.slice(0, i), value: a.slice(i + 1)};
      return {kind: "key", value: a};
    }
    return typeof a === "object" ? clone(a) : {kind: "none"};
  }

  function toShortStr(a) {
    a = toAct(a);
    if (a.kind === "pad") return "pad:" + String(a.value || "A").toUpperCase();
    if (a.kind === "key") return "key:" + String(a.value || "space");
    if (a.kind === "mouse") return "mouse:" + String(a.value || "left");
    return null;
  }

  function describe(a) {
    if (a == null || a === "") return "None";
    a = toAct(a);
    switch (a.kind) {
      case "pad": return "Pad: " + String(a.value || "A").toUpperCase() + (a.amount != null ? " (" + Math.round(a.amount * 100) + "%)" : "");
      case "key": return "Key: " + (a.value || "(none)");
      case "mouse": return "Mouse: " + (a.value || "left");
      case "combo": return "Combo: " + (a.value || "(empty)");
      case "multi": return "Multi (" + ((a.actions || []).length) + " inputs)";
      case "macro": return "Macro (" + ((a.steps || []).length) + " steps)";
      case "autoclick": return "Auto-Click: " + describe(a.target || "pad:B");
      case "limit": return "Limit " + (a.stick || "left") + " stick (" + Math.round((a.radius != null ? a.radius : 0.4) * 100) + "%)";
      case "stick": return "Push " + (a.side || "right") + " stick (" + (a.x || 0) + ", " + (a.y || 0) + ")";
      case "trigger": return "Trigger " + (a.value || "RT") + " (" + Math.round((a.amount == null ? 1 : a.amount) * 100) + "%)";
      case "wheel": return "Wheel " + (a.value || 0) + "° (" + (a.button || "LB") + ")";
      case "page": return "Page → " + (a.value || "main");
      case "chat": return "Chat bar (" + (a.open ? describe(a.open) : (a.value || "t")) + ")";
      case "text": return 'Type "' + String(a.value || "").slice(0, 14) + '"';
      case "mousemove": return "Mouse move (" + (a.dx || 0) + ", " + (a.dy || 0) + ")";
      case "mouseto": return "Mouse to (" + (a.x ?? 0.5) + ", " + (a.y ?? 0.5) + ")";
      case "ui": return "UI: " + (a.value || "edit");
      case "none": return "None";
      default: return a.kind || "Action";
    }
  }

  function tabForKind(k) {
    if (k === "pad" || k === "key" || k === "mouse" || k === "combo" || k === "macro" || k === "autoclick") return k;
    if (k === "multi") return "combo";
    if (k === "stick" || k === "trigger" || k === "limit" || k === "wheel") return "analog";
    return "special";
  }

  /* ---------- Modal DOM ---------- */
  let modal = null;
  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "actModal";
    modal.hidden = true;
    modal.innerHTML =
      '<div class="am-box">' +
        '<div class="am-head">' +
          '<div class="am-title"><b id="amTitle">Choose Action</b><small id="amPreview"></small></div>' +
          '<div class="am-hacts"><button id="amCancel" class="eb">Cancel</button><button id="amSave" class="eb pri">Apply</button></div>' +
        '</div>' +
        '<div class="am-tabs" id="amTabs"></div>' +
        '<div class="am-body" id="amBody"></div>' +
      '</div>';
    document.body.appendChild(modal);
    return modal;
  }

  /* ---------- Macro Step Helpers ---------- */
  function stepLabel(st) {
    if (typeof st === "number") return {type: "wait", ms: st};
    if (typeof st === "string") return {type: "tap", act: st, ms: 40};
    if (!st || typeof st !== "object") return {type: "wait", ms: 100};
    if ("wait" in st) return {type: "wait", ms: st.wait};
    if ("down" in st) return {type: "down", act: st.down};
    if ("up" in st) return {type: "up", act: st.up};
    if ("tap" in st) return {type: "tap", act: st.tap, ms: st.ms != null ? st.ms : 40};
    if ("stick" in st) return {type: "stick", side: st.stick || "right", x: st.x || 0, y: st.y || 0};
    if ("trigger" in st) return {type: "trigger", side: st.trigger || "RT", amount: st.amount == null ? 1 : st.amount};
    if ("text" in st) return {type: "text", text: st.text || ""};
    if ("move" in st) return {type: "move", dx: (st.move && st.move[0]) || 0, dy: (st.move && st.move[1]) || 0};
    if ("moveto" in st) return {type: "moveto", x: (st.moveto && st.moveto[0]) ?? 0.5, y: (st.moveto && st.moveto[1]) ?? 0.5};
    if ("scroll" in st) return {type: "scroll", v: st.scroll || 1};
    if ("hscroll" in st) return {type: "hscroll", v: st.hscroll || 1};
    if ("repeat" in st) return {type: "repeat", count: st.repeat || 2, steps: Array.isArray(st.steps) ? st.steps : []};
    return {type: "wait", ms: 100};
  }

  /* ---------- Open Studio Modal ---------- */
  function openPicker(initialAction, opts, onApply) {
    opts = opts || {};
    ensureModal();
    let draft = toAct(initialAction);
    if (!draft.kind || draft.kind === "none") draft = {kind: opts.defaultKind || "pad", value: "A"};
    let curTab = tabForKind(draft.kind);
    const pages = opts.pages || ["main"];
    const simpleOnly = !!opts.simpleOnly; // e.g. for autoclick target or combo item

    function updatePreview() {
      $("amTitle").textContent = opts.title || "Assign Action";
      $("amPreview").textContent = describe(draft);
    }

    function renderTabs() {
      const list = simpleOnly ? TABS.filter(t => ["pad", "key", "mouse", "combo"].includes(t.id)) : TABS;
      $("amTabs").innerHTML = list.map(t =>
        '<button class="am-tab' + (t.id === curTab ? " on" : "") + '" data-tab="' + t.id + '">' + esc(t.label) + '</button>'
      ).join("");
      $("amTabs").querySelectorAll("[data-tab]").forEach(b => b.onclick = () => {
        curTab = b.dataset.tab;
        if (curTab === "pad" && draft.kind !== "pad") draft = {kind: "pad", value: "A"};
        else if (curTab === "key" && draft.kind !== "key") draft = {kind: "key", value: "space"};
        else if (curTab === "mouse" && draft.kind !== "mouse") draft = {kind: "mouse", value: "left"};
        else if (curTab === "combo" && draft.kind !== "combo" && draft.kind !== "multi") draft = {kind: "multi", actions: ["pad:LB", "pad:A"]};
        else if (curTab === "macro" && draft.kind !== "macro") draft = {kind: "macro", steps: [{tap: "pad:A", ms: 60}, {wait: 100}]};
        else if (curTab === "autoclick" && draft.kind !== "autoclick") draft = {kind: "autoclick", target: {kind: "pad", value: "B"}, min: 400, max: 900, holdMin: 28, holdMax: 85, pauses: true};
        else if (curTab === "analog" && !["stick", "trigger", "limit", "wheel"].includes(draft.kind)) draft = {kind: "limit", stick: "left", radius: 0.4};
        else if (curTab === "special" && !["page", "chat", "text", "mousemove", "mouseto", "none"].includes(draft.kind)) draft = {kind: "page", value: pages[0] || "main"};
        renderTabs();
        renderBody();
        updatePreview();
      });
    }

    function renderBody() {
      const body = $("amBody");
      let h = "";
      if (curTab === "pad") {
        const curV = String(draft.value || "A").toUpperCase();
        h += PAD_GROUPS.map(g =>
          '<div class="am-sec">' + esc(g.title) + '</div><div class="am-grid">' +
          g.items.map(it => '<button class="am-chip ' + (it.cls || "") + (curV === it.v ? " on" : "") + '" data-pad="' + it.v + '">' + esc(it.l) + '</button>').join("") +
          '</div>'
        ).join("");
        if (curV === "LT" || curV === "RT") {
          const amt = draft.amount == null ? 1 : draft.amount;
          h += '<div class="am-sec">Trigger Pull Strength</div><div class="am-row"><input type="range" id="amTrigAmt" min="0.1" max="1" step="0.05" value="' + amt + '"><span>' + Math.round(amt * 100) + '%</span></div>';
        }
        body.innerHTML = h;
        body.querySelectorAll("[data-pad]").forEach(b => b.onclick = () => {
          draft = {kind: "pad", value: b.dataset.pad};
          renderBody(); updatePreview();
        });
        if ($("amTrigAmt")) $("amTrigAmt").oninput = e => { draft.amount = parseFloat(e.target.value); updatePreview(); e.target.nextElementSibling.textContent = Math.round(draft.amount * 100) + "%"; };
      } else if (curTab === "key") {
        const curV = String(draft.value || "").toLowerCase();
        const parts = curV.split("+").map(s => s.trim()).filter(Boolean);
        h += '<div class="am-bar"><div class="am-row" style="flex:1"><input id="amKeyInput" placeholder="Type key or combo (e.g. w, space, ctrl+c)" value="' + esc(draft.value || "") + '"></div>' +
          '<button class="eb" id="amKeyClear">Clear</button></div>' +
          '<div class="am-note">Tip: Tap modifier keys (Ctrl / Shift / Alt) + a key to build shortcuts like <b>ctrl+shift+s</b>, or tap any key below.</div>';
        h += KEY_GROUPS.map(g =>
          '<div class="am-sec">' + esc(g.title) + '</div><div class="am-kgrid">' +
          g.items.map(([v, l]) => '<button class="am-key' + (parts.includes(v) ? " on" : "") + '" data-key="' + esc(v) + '">' + esc(l) + '</button>').join("") +
          '</div>'
        ).join("");
        body.innerHTML = h;
        const inp = $("amKeyInput");
        inp.oninput = () => { draft = {kind: "key", value: inp.value.trim()}; updatePreview(); };
        $("amKeyClear").onclick = () => { draft = {kind: "key", value: ""}; renderBody(); updatePreview(); };
        const MODS = new Set(["ctrl", "shift", "alt", "cmd"]);
        body.querySelectorAll("[data-key]").forEach(b => b.onclick = () => {
          const k = b.dataset.key;
          if (MODS.has(k)) {
            const set = new Set(String(draft.value || "").split("+").map(s => s.trim().toLowerCase()).filter(Boolean));
            if (set.has(k)) set.delete(k); else set.add(k);
            draft = {kind: "key", value: Array.from(set).join("+")};
          } else {
            const mods = String(draft.value || "").split("+").map(s => s.trim().toLowerCase()).filter(x => MODS.has(x));
            mods.push(k);
            draft = {kind: "key", value: mods.join("+")};
          }
          renderBody(); updatePreview();
        });
      } else if (curTab === "mouse") {
        const curV = String(draft.value || "left").toLowerCase();
        h += '<div class="am-sec">Mouse Button or Wheel</div><div class="am-grid">' +
          MOUSE_ITEMS.map(m => '<button class="am-chip' + (curV === m.v ? " on" : "") + '" data-mb="' + m.v + '">' + esc(m.l) + '</button>').join("") +
          '</div>';
        if (curV.startsWith("scroll")) {
          h += '<div class="am-sec">Scroll Amount</div><div class="am-row"><input type="number" id="amScrollAmt" min="1" max="20" value="' + (draft.amount || 1) + '"></div>';
        }
        body.innerHTML = h;
        body.querySelectorAll("[data-mb]").forEach(b => b.onclick = () => { draft = {kind: "mouse", value: b.dataset.mb}; renderBody(); updatePreview(); });
        if ($("amScrollAmt")) $("amScrollAmt").oninput = e => { draft.amount = Math.max(1, parseInt(e.target.value, 10) || 1); updatePreview(); };
      } else if (curTab === "combo") {
        // Normalize combo string or multi array into an array of actions for visual editing!
        let list = [];
        if (draft.kind === "multi") list = (draft.actions || []).map(x => toAct(x));
        else if (draft.kind === "combo") {
          list = String(draft.value || "").split("+").map(s => s.trim()).filter(Boolean).map(tok => {
            if (tok.includes(":")) return toAct(tok);
            if (tok === tok.toUpperCase() && tok !== tok.toLowerCase()) return {kind: "pad", value: tok};
            return {kind: "key", value: tok};
          });
        }
        const syncMulti = () => {
          const compact = list.map(x => toShortStr(x) || x);
          draft = {kind: "multi", actions: compact};
          updatePreview();
        };
        h += '<div class="am-note">All inputs below are pressed together at the same time when you hold this button.</div>';
        h += '<div class="am-chips">' + (list.length ? list.map((it, idx) =>
          '<div class="am-cchip"><span>' + esc(describe(it)) + '</span><button data-cdel="' + idx + '">✕</button></div>'
        ).join("") : '<div class="am-empty">No inputs in combo yet. Tap + Add Input below.</div>') + '</div>';
        h += '<div class="am-row" style="margin-top:10px"><button class="eb pri" id="amComboAdd">＋ Add Input</button></div>';
        body.innerHTML = h;
        body.querySelectorAll("[data-cdel]").forEach(b => b.onclick = () => { list.splice(+b.dataset.cdel, 1); syncMulti(); renderBody(); });
        $("amComboAdd").onclick = () => {
          openPicker({kind: "pad", value: "A"}, {title: "Add Input to Combo", simpleOnly: true, pages}, chosen => {
            list.push(chosen);
            syncMulti();
            openPicker(draft, opts, onApply);
          });
        };
      } else if (curTab === "macro") {
        const steps = Array.isArray(draft.steps) ? draft.steps : [];
        const renderSteps = (arr, prefix) => arr.map((raw, idx) => {
          const st = stepLabel(raw);
          const p = prefix + idx;
          let inner = "";
          if (st.type === "wait") {
            inner = '<b>Wait</b> <input class="ms" type="number" min="0" max="60000" step="10" data-ms="' + p + '" value="' + st.ms + '"> ms';
          } else if (st.type === "tap" || st.type === "down" || st.type === "up") {
            const label = st.type === "tap" ? "Tap" : st.type === "down" ? "Hold" : "Release";
            inner = '<b>' + label + '</b> <button class="eb sm" data-pick="' + p + '">' + esc(describe(st.act)) + '</button>' +
              (st.type === "tap" ? ' <input class="ms" type="number" min="10" max="5000" step="10" data-ms="' + p + '" value="' + st.ms + '"> ms' : '');
          } else if (st.type === "stick") {
            inner = '<b>Stick</b> <select data-side="' + p + '"><option value="left"' + (st.side === "left" ? " selected" : "") + '>Left</option><option value="right"' + (st.side !== "left" ? " selected" : "") + '>Right</option></select>' +
              ' X <input class="num" type="number" step="0.1" min="-1" max="1" data-sx="' + p + '" value="' + st.x + '">' +
              ' Y <input class="num" type="number" step="0.1" min="-1" max="1" data-sy="' + p + '" value="' + st.y + '">';
          } else if (st.type === "trigger") {
            inner = '<b>Trigger</b> <select data-side="' + p + '"><option value="LT"' + (st.side === "LT" ? " selected" : "") + '>LT</option><option value="RT"' + (st.side !== "LT" ? " selected" : "") + '>RT</option></select>' +
              ' <input class="num" type="number" step="0.1" min="0" max="1" data-amt="' + p + '" value="' + st.amount + '">';
          } else if (st.type === "text") {
            inner = '<b>Type</b> <input class="txt" type="text" data-txt="' + p + '" value="' + esc(st.text) + '">';
          } else if (st.type === "move") {
            inner = '<b>Mouse Move</b> dx <input class="num" type="number" data-dx="' + p + '" value="' + st.dx + '"> dy <input class="num" type="number" data-dy="' + p + '" value="' + st.dy + '">';
          } else if (st.type === "moveto") {
            inner = '<b>Mouse To</b> x <input class="num" type="number" step="0.05" min="0" max="1" data-dx="' + p + '" value="' + st.x + '"> y <input class="num" type="number" step="0.05" min="0" max="1" data-dy="' + p + '" value="' + st.y + '">';
          } else if (st.type === "scroll" || st.type === "hscroll") {
            inner = '<b>' + (st.type === "scroll" ? "Scroll V" : "Scroll H") + '</b> <input class="num" type="number" data-scr="' + p + '" value="' + st.v + '">';
          } else if (st.type === "repeat") {
            inner = '<b>Repeat</b> <input class="ms" type="number" min="1" max="100" data-rep="' + p + '" value="' + st.count + '"> ×' +
              '<div class="am-sub">' + renderSteps(st.steps, p + ".") +
              '<button class="eb sm" data-radd="' + p + '">＋ Step in loop</button></div>';
          }
          return '<div class="am-step"><div class="am-step-main">' + inner + '</div>' +
            '<div class="am-step-ctl"><button class="eb sm" data-up="' + p + '">↑</button><button class="eb sm" data-dn="' + p + '">↓</button><button class="eb sm danger" data-del="' + p + '">✕</button></div></div>';
        }).join("");

        const getArr = path => {
          if (!path) return {arr: steps, idx: -1};
          const parts = path.split(".").map(Number);
          let arr = steps;
          for (let i = 0; i < parts.length - 1; i++) arr = arr[parts[i]].steps;
          return {arr, idx: parts[parts.length - 1]};
        };

        h += '<div class="am-note">Runs steps in order when pressed. No coding needed!</div>';
        h += '<div class="am-steps">' + (steps.length ? renderSteps(steps, "") : '<div class="am-empty">No steps yet. Add a step below.</div>') + '</div>';
        h += '<div class="am-sec">Add Step</div><div class="am-addgrid">' +
          '<button class="eb" data-madd="tap">＋ Tap Button/Key</button>' +
          '<button class="eb" data-madd="wait">＋ Wait (ms)</button>' +
          '<button class="eb" data-madd="down">＋ Hold Down</button>' +
          '<button class="eb" data-madd="up">＋ Release</button>' +
          '<button class="eb" data-madd="stick">＋ Stick Push</button>' +
          '<button class="eb" data-madd="trigger">＋ Trigger</button>' +
          '<button class="eb" data-madd="text">＋ Type Text</button>' +
          '<button class="eb" data-madd="move">＋ Mouse Move</button>' +
          '<button class="eb" data-madd="repeat">＋ Repeat Loop</button>' +
          '</div>';
        body.innerHTML = h;

        const addStepTo = (targetArr, kind) => {
          if (kind === "wait") targetArr.push({wait: 150});
          else if (kind === "tap") targetArr.push({tap: "pad:A", ms: 60});
          else if (kind === "down") targetArr.push({down: "pad:LB"});
          else if (kind === "up") targetArr.push({up: "pad:LB"});
          else if (kind === "stick") targetArr.push({stick: "right", x: 0, y: -1});
          else if (kind === "trigger") targetArr.push({trigger: "RT", amount: 1});
          else if (kind === "text") targetArr.push({text: "gg"});
          else if (kind === "move") targetArr.push({move: [50, 0]});
          else if (kind === "repeat") targetArr.push({repeat: 2, steps: [{tap: "pad:A", ms: 60}, {wait: 100}]});
          draft = {kind: "macro", steps};
          renderBody(); updatePreview();
        };

        body.querySelectorAll("[data-madd]").forEach(b => b.onclick = () => addStepTo(steps, b.dataset.madd));
        body.querySelectorAll("[data-radd]").forEach(b => b.onclick = () => {
          const {arr, idx} = getArr(b.dataset.radd);
          if (!arr[idx].steps) arr[idx].steps = [];
          addStepTo(arr[idx].steps, "tap");
        });
        body.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
          const {arr, idx} = getArr(b.dataset.del); arr.splice(idx, 1); draft = {kind: "macro", steps}; renderBody(); updatePreview();
        });
        body.querySelectorAll("[data-up]").forEach(b => b.onclick = () => {
          const {arr, idx} = getArr(b.dataset.up); if (idx > 0) { const t = arr[idx - 1]; arr[idx - 1] = arr[idx]; arr[idx] = t; renderBody(); }
        });
        body.querySelectorAll("[data-dn]").forEach(b => b.onclick = () => {
          const {arr, idx} = getArr(b.dataset.dn); if (idx < arr.length - 1) { const t = arr[idx + 1]; arr[idx + 1] = arr[idx]; arr[idx] = t; renderBody(); }
        });
        body.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => {
          const {arr, idx} = getArr(b.dataset.pick);
          const item = arr[idx];
          const curAct = item.tap || item.down || item.up || "pad:A";
          openPicker(curAct, {title: "Pick Input for Step", simpleOnly: true, pages}, chosen => {
            const val = toShortStr(chosen) || chosen;
            if ("tap" in item) item.tap = val;
            else if ("down" in item) item.down = val;
            else if ("up" in item) item.up = val;
            openPicker(draft, opts, onApply);
          });
        });
        body.querySelectorAll("[data-ms]").forEach(i => i.oninput = () => {
          const {arr, idx} = getArr(i.dataset.ms), v = Math.max(0, parseInt(i.value, 10) || 0);
          if ("wait" in arr[idx]) arr[idx].wait = v; else arr[idx].ms = v;
        });
        body.querySelectorAll("[data-rep]").forEach(i => i.oninput = () => {
          const {arr, idx} = getArr(i.dataset.rep); arr[idx].repeat = Math.max(1, parseInt(i.value, 10) || 1);
        });
        body.querySelectorAll("[data-side]").forEach(s => s.onchange = () => {
          const {arr, idx} = getArr(s.dataset.side);
          if ("stick" in arr[idx]) arr[idx].stick = s.value; else arr[idx].trigger = s.value;
        });
        body.querySelectorAll("[data-sx]").forEach(i => i.oninput = () => { const {arr, idx} = getArr(i.dataset.sx); arr[idx].x = parseFloat(i.value) || 0; });
        body.querySelectorAll("[data-sy]").forEach(i => i.oninput = () => { const {arr, idx} = getArr(i.dataset.sy); arr[idx].y = parseFloat(i.value) || 0; });
        body.querySelectorAll("[data-amt]").forEach(i => i.oninput = () => { const {arr, idx} = getArr(i.dataset.amt); arr[idx].amount = parseFloat(i.value) || 0; });
        body.querySelectorAll("[data-txt]").forEach(i => i.oninput = () => { const {arr, idx} = getArr(i.dataset.txt); arr[idx].text = i.value; });
        body.querySelectorAll("[data-dx]").forEach(i => i.oninput = () => {
          const {arr, idx} = getArr(i.dataset.dx);
          if ("move" in arr[idx]) arr[idx].move[0] = parseFloat(i.value) || 0; else arr[idx].moveto[0] = parseFloat(i.value) || 0;
        });
        body.querySelectorAll("[data-dy]").forEach(i => i.oninput = () => {
          const {arr, idx} = getArr(i.dataset.dy);
          if ("move" in arr[idx]) arr[idx].move[1] = parseFloat(i.value) || 0; else arr[idx].moveto[1] = parseFloat(i.value) || 0;
        });
        body.querySelectorAll("[data-scr]").forEach(i => i.oninput = () => {
          const {arr, idx} = getArr(i.dataset.scr);
          if ("scroll" in arr[idx]) arr[idx].scroll = parseInt(i.value, 10) || 0; else arr[idx].hscroll = parseInt(i.value, 10) || 0;
        });
      } else if (curTab === "autoclick") {
        const tgt = toAct(draft.target || "pad:B");
        h += '<div class="am-sec">Target Input to Auto-Click</div>' +
          '<div class="am-row"><button class="eb pri" id="amAcPick">' + esc(describe(tgt)) + ' (Change)</button></div>' +
          '<div class="am-sec">Random Gap Between Clicks (ms)</div>' +
          '<div class="am-two"><label>Min ms<input type="number" id="amAcMin" min="25" step="10" value="' + (draft.min ?? 400) + '"></label>' +
          '<label>Max ms<input type="number" id="amAcMax" min="30" step="10" value="' + (draft.max ?? 900) + '"></label></div>' +
          '<div class="am-sec">Press Hold Duration (ms)</div>' +
          '<div class="am-two"><label>Min ms<input type="number" id="amAcHMin" min="10" step="1" value="' + (draft.holdMin ?? 28) + '"></label>' +
          '<label>Max ms<input type="number" id="amAcHMax" min="14" step="1" value="' + (draft.holdMax ?? 85) + '"></label></div>' +
          '<label class="am-chk"><input type="checkbox" id="amAcPauses"' + (draft.pauses !== false ? " checked" : "") + '> Occasional human-like pauses</label>';
        body.innerHTML = h;
        $("amAcPick").onclick = () => openPicker(tgt, {title: "Auto-Click Target", simpleOnly: true, pages}, chosen => {
          draft.target = chosen;
          openPicker(draft, opts, onApply);
        });
        $("amAcMin").oninput = e => { draft.min = parseFloat(e.target.value) || 400; };
        $("amAcMax").oninput = e => { draft.max = parseFloat(e.target.value) || 900; };
        $("amAcHMin").oninput = e => { draft.holdMin = parseFloat(e.target.value) || 28; };
        $("amAcHMax").oninput = e => { draft.holdMax = parseFloat(e.target.value) || 85; };
        $("amAcPauses").onchange = e => { draft.pauses = e.target.checked; };
      } else if (curTab === "analog") {
        const sub = draft.kind;
        h += '<div class="am-sec">Type</div><div class="am-grid">' +
          [["limit", "Limit Stick (Walk/Slow Cam)"], ["stick", "Fixed Stick Push"], ["trigger", "Analog Trigger"], ["wheel", "Radial Wheel Flick"]].map(([k, l]) =>
            '<button class="am-chip' + (sub === k ? " on" : "") + '" data-asub="' + k + '">' + esc(l) + '</button>'
          ).join("") + '</div>';
        if (sub === "limit") {
          h += '<div class="am-sec">Stick to Limit</div><select id="amLimS"><option value="left"' + (draft.stick === "left" ? " selected" : "") + '>Left Stick</option><option value="right"' + (draft.stick === "right" ? " selected" : "") + '>Right Stick</option><option value="both"' + (draft.stick === "both" ? " selected" : "") + '>Both Sticks</option></select>' +
            '<div class="am-sec">Max Speed / Radius (' + Math.round((draft.radius ?? 0.4) * 100) + '%)</div>' +
            '<input type="range" id="amLimR" min="0.05" max="1" step="0.05" value="' + (draft.radius ?? 0.4) + '">' +
            '<div class="am-note">Caps stick output while toggled on (e.g. 40% = Walk instead of Run).</div>';
        } else if (sub === "stick") {
          h += '<div class="am-sec">Stick & Direction</div><select id="amStSide"><option value="left"' + (draft.side === "left" ? " selected" : "") + '>Left Stick</option><option value="right"' + (draft.side !== "left" ? " selected" : "") + '>Right Stick</option></select>' +
            '<div class="am-two"><label>X (-1 to 1)<input type="number" id="amStX" step="0.1" min="-1" max="1" value="' + (draft.x || 0) + '"></label>' +
            '<label>Y (-1 to 1)<input type="number" id="amStY" step="0.1" min="-1" max="1" value="' + (draft.y || 0) + '"></label></div>';
        } else if (sub === "trigger") {
          h += '<div class="am-sec">Trigger & Amount</div><select id="amTrSide"><option value="LT"' + (draft.value === "LT" ? " selected" : "") + '>Left Trigger (LT)</option><option value="RT"' + (draft.value !== "LT" ? " selected" : "") + '>Right Trigger (RT)</option></select>' +
            '<div class="am-sec">Pull Amount (' + Math.round((draft.amount ?? 1) * 100) + '%)</div>' +
            '<input type="range" id="amTrAmt" min="0" max="1" step="0.05" value="' + (draft.amount ?? 1) + '">';
        } else if (sub === "wheel") {
          h += '<div class="am-two"><label>Angle (0=Up, 90=Right, 180=Down, 270=Left)<input type="number" id="amWhAng" min="0" max="360" step="15" value="' + (draft.value || 0) + '"></label>' +
            '<label>Hold Button<select id="amWhBtn">' + ["LB", "RB", "LT", "RT", "BACK", "A", "B", "X", "Y"].map(b => '<option value="' + b + '"' + ((draft.button || "LB") === b ? " selected" : "") + '>' + b + '</option>').join("") + '</select></label></div>' +
            '<div class="am-two"><label>Stick<select id="amWhSt"><option value="right"' + (draft.stick !== "left" ? " selected" : "") + '>Right</option><option value="left"' + (draft.stick === "left" ? " selected" : "") + '>Left</option></select></label>' +
            '<label>Aim delay (ms)<input type="number" id="amWhAim" min="20" step="10" value="' + (draft.aim ?? 120) + '"></label></div>' +
            '<label>Hold time (ms)<input type="number" id="amWhHold" min="50" step="10" value="' + (draft.hold ?? 330) + '"></label>';
        }
        body.innerHTML = h;
        body.querySelectorAll("[data-asub]").forEach(b => b.onclick = () => {
          const k = b.dataset.asub;
          if (k === "limit") draft = {kind: "limit", stick: "left", radius: 0.4};
          else if (k === "stick") draft = {kind: "stick", side: "right", x: 0, y: -1};
          else if (k === "trigger") draft = {kind: "trigger", value: "RT", amount: 1};
          else if (k === "wheel") draft = {kind: "wheel", value: "0", button: "LB", stick: "right", aim: 120, hold: 330};
          renderBody(); updatePreview();
        });
        if ($("amLimS")) $("amLimS").onchange = e => { draft.stick = e.target.value; updatePreview(); };
        if ($("amLimR")) $("amLimR").oninput = e => { draft.radius = parseFloat(e.target.value); updatePreview(); e.target.previousElementSibling.textContent = "Max Speed / Radius (" + Math.round(draft.radius * 100) + "%)"; };
        if ($("amStSide")) $("amStSide").onchange = e => { draft.side = e.target.value; updatePreview(); };
        if ($("amStX")) $("amStX").oninput = e => { draft.x = parseFloat(e.target.value) || 0; updatePreview(); };
        if ($("amStY")) $("amStY").oninput = e => { draft.y = parseFloat(e.target.value) || 0; updatePreview(); };
        if ($("amTrSide")) $("amTrSide").onchange = e => { draft.value = e.target.value; updatePreview(); };
        if ($("amTrAmt")) $("amTrAmt").oninput = e => { draft.amount = parseFloat(e.target.value); updatePreview(); e.target.previousElementSibling.textContent = "Pull Amount (" + Math.round(draft.amount * 100) + "%)"; };
        if ($("amWhAng")) $("amWhAng").oninput = e => { draft.value = e.target.value; updatePreview(); };
        if ($("amWhBtn")) $("amWhBtn").onchange = e => { draft.button = e.target.value; updatePreview(); };
        if ($("amWhSt")) $("amWhSt").onchange = e => { draft.stick = e.target.value; updatePreview(); };
        if ($("amWhAim")) $("amWhAim").oninput = e => { draft.aim = parseInt(e.target.value, 10) || 120; };
        if ($("amWhHold")) $("amWhHold").oninput = e => { draft.hold = parseInt(e.target.value, 10) || 330; };
      } else {
        const sub = draft.kind;
        h += '<div class="am-sec">Special Action</div><div class="am-grid">' +
          [["page", "Switch Page"], ["chat", "Game Chat Bar"], ["text", "Type Text"], ["mousemove", "Mouse Move"], ["mouseto", "Mouse Jump To"], ["none", "None (Disabled)"]].map(([k, l]) =>
            '<button class="am-chip' + (sub === k ? " on" : "") + '" data-ssub="' + k + '">' + esc(l) + '</button>'
          ).join("") + '</div>';
        if (sub === "page") {
          const allP = Array.from(new Set(pages.concat(["next", "prev", "back"])));
          h += '<div class="am-sec">Target Page</div><div class="am-grid">' +
            allP.map(p => '<button class="am-chip' + (draft.value === p ? " on" : "") + '" data-pg="' + esc(p) + '">' + esc(p) + '</button>').join("") +
            '</div>';
        } else if (sub === "chat") {
          h += '<div class="am-sec">Chat Bar Settings (No JSON needed)</div>' +
            '<div class="am-two"><label>Open Game Chat<button class="eb sm" id="amChatOpen">' + esc(describe(draft.open || ("key:" + (draft.value || "t")))) + '</button></label>' +
            '<label>Send Action<button class="eb sm" id="amChatSend">' + esc(describe(draft.send || "key:enter")) + '</button></label></div>' +
            '<div class="am-two"><label>Close / Exit Action<button class="eb sm" id="amChatClose">' + esc(describe(draft.close || "key:esc")) + '</button></label>' +
            '<label>Re-open After Send (optional)<button class="eb sm" id="amChatReopen">' + esc(describe(draft.reopen || {kind: "none"})) + '</button></label></div>' +
            '<label class="am-chk"><input type="checkbox" id="amChatKeep"' + (draft.keep ? " checked" : "") + '> Keep chat bar open after Send</label>';
        } else if (sub === "text") {
          h += '<div class="am-sec">Text to Type on PC</div><input id="amTxtVal" type="text" value="' + esc(draft.value || "") + '" placeholder="e.g. gg">';
        } else if (sub === "mousemove") {
          h += '<div class="am-two"><label>dx (pixels)<input type="number" id="amMmX" value="' + (draft.dx || 0) + '"></label>' +
            '<label>dy (pixels)<input type="number" id="amMmY" value="' + (draft.dy || 0) + '"></label></div>';
        } else if (sub === "mouseto") {
          h += '<div class="am-two"><label>Screen X (0 to 1)<input type="number" step="0.05" min="0" max="1" id="amMtX" value="' + (draft.x ?? 0.5) + '"></label>' +
            '<label>Screen Y (0 to 1)<input type="number" step="0.05" min="0" max="1" id="amMtY" value="' + (draft.y ?? 0.5) + '"></label></div>';
        }
        body.innerHTML = h;
        body.querySelectorAll("[data-ssub]").forEach(b => b.onclick = () => {
          const k = b.dataset.ssub;
          if (k === "page") draft = {kind: "page", value: pages[0] || "main"};
          else if (k === "chat") draft = {kind: "chat", value: "t", keep: false};
          else if (k === "text") draft = {kind: "text", value: ""};
          else if (k === "mousemove") draft = {kind: "mousemove", dx: 100, dy: 0};
          else if (k === "mouseto") draft = {kind: "mouseto", x: 0.5, y: 0.5};
          else draft = {kind: "none"};
          renderBody(); updatePreview();
        });
        body.querySelectorAll("[data-pg]").forEach(b => b.onclick = () => { draft = {kind: "page", value: b.dataset.pg}; renderBody(); updatePreview(); });
        if ($("amChatOpen")) $("amChatOpen").onclick = () => openPicker(draft.open || ("key:" + (draft.value || "t")), {title: "Open Chat Input", simpleOnly: true, pages}, c => { draft.open = c; openPicker(draft, opts, onApply); });
        if ($("amChatSend")) $("amChatSend").onclick = () => openPicker(draft.send || "key:enter", {title: "Send Chat Input", simpleOnly: true, pages}, c => { draft.send = c; openPicker(draft, opts, onApply); });
        if ($("amChatClose")) $("amChatClose").onclick = () => openPicker(draft.close || "key:esc", {title: "Close Chat Input", simpleOnly: true, pages}, c => { draft.close = c; openPicker(draft, opts, onApply); });
        if ($("amChatReopen")) $("amChatReopen").onclick = () => openPicker(draft.reopen || {kind: "none"}, {title: "Re-open After Send", pages}, c => { if (c.kind === "none") delete draft.reopen; else draft.reopen = c; openPicker(draft, opts, onApply); });
        if ($("amChatKeep")) $("amChatKeep").onchange = e => { draft.keep = e.target.checked; };
        if ($("amTxtVal")) $("amTxtVal").oninput = e => { draft.value = e.target.value; updatePreview(); };
        if ($("amMmX")) $("amMmX").oninput = e => { draft.dx = parseFloat(e.target.value) || 0; updatePreview(); };
        if ($("amMmY")) $("amMmY").oninput = e => { draft.dy = parseFloat(e.target.value) || 0; updatePreview(); };
        if ($("amMtX")) $("amMtX").oninput = e => { draft.x = parseFloat(e.target.value) || 0; updatePreview(); };
        if ($("amMtY")) $("amMtY").oninput = e => { draft.y = parseFloat(e.target.value) || 0; updatePreview(); };
      }
    }

    renderTabs();
    renderBody();
    updatePreview();
    modal.hidden = false;

    $("amCancel").onclick = () => { modal.hidden = true; };
    $("amSave").onclick = () => { modal.hidden = true; onApply(clone(draft)); };
  }

  global.ActionUI = {openPicker, describe, toAct, toShortStr};
})(window);
