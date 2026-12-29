// Phần không đụng giao diện của Tarot: ngẫu nhiên, sơ đồ trải bài, soi câu hỏi, ghép luận giải.
// Kiểm: node dev/team/artifacts/tarot-ui/check-core.js
window.TarotCore = (function () {
  "use strict";

  // ===== Ngẫu nhiên (crypto, không lệch modulo) =====
  function rnd(n) {
    var b = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n;
    do crypto.getRandomValues(b); while (b[0] >= lim);
    return b[0] % n;
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  // ===== Sơ đồ: [cột, hàng] tính theo tâm lá, thứ tự như positions trong spreads.json; m = bản hẹp cho điện thoại =====
  // cross: chỉ số lá nằm ngang đè lên lá đầu.
  var ring = function (c, r) { var o = [], i; for (i = 0; i < c; i++) o.push([i, 0]); for (i = 1; i < r; i++) o.push([c - 1, i]); for (i = c - 2; i >= 0; i--) o.push([i, r - 1]); for (i = r - 2; i > 0; i--) o.push([0, i]); return o; };
  var LAYOUT = {
    one: { d: [[0, 0]] },
    three: { d: [[0, 0], [1.15, 0], [2.3, 0]], m: [[0, 0], [1, 0], [2, 0]] },
    twopaths: { d: [[0, .5], [1.3, 0], [1.3, 1], [2.6, .5], [3.9, .5]], m: [[.6, 0], [0, 1], [1.2, 1], [.6, 2], [.6, 3]] },
    life: { d: [[0, 0], [2.4, 0], [0, 1], [2.4, 1], [1.2, .5]], m: [[0, 0], [2, 0], [0, 1], [2, 1], [1, .5]] },      // bốn mảng bốn góc, lời khuyên ở giữa
    love: { d: [[0, 0], [2.4, 0], [1.2, 0], [0, 1], [1.2, 1], [2.4, 1]] },
    horseshoe: { d: [[0, .8], [1, .34], [2, .08], [3, 0], [4, .08], [5, .34], [6, .8]], m: [[0, 0], [0, 1], [0, 2], [1, 2.45], [2, 2], [2, 1], [2, 0]] },
    celtic: { d: [[1.2, 1.5], [1.2, 1.5], [1.2, 2.5], [0, 1.5], [1.2, .5], [2.4, 1.5], [3.9, 3], [3.9, 2], [3.9, 1], [3.9, 0]],
      m: [[1, 1.5], [1, 1.5], [1, 2.5], [0, 1.5], [1, .5], [2, 1.5], [3.08, 3], [3.08, 2], [3.08, 1], [3.08, 0]], cross: 1 },
    year: { d: [[2.2, 1]].concat(ring(5, 3).map(function (p) { return [p[0] * 1.1, p[1]]; })), m: [[1.5, 1.5]].concat(ring(4, 4)) }
  };
  function layout(id, narrow) { var l = LAYOUT[id]; return narrow && l.m || l.d; }

  // ===== Chủ đề nào đi với trải bài nào =====
  // RECO: trải bài (và cách chia) gợi ý cho từng chủ đề. fits: spreads.json không ghi fitsTopics = hợp mọi chủ đề.
  var RECO = { general: ["life"], love: ["love"], career: ["three", "sao"], money: ["three", "sao"], self: ["three", "sao"] };
  function fits(x, topic) { return !!x && (!x.fitsTopics || x.fitsTopics.indexOf(topic) >= 0); }
  function settle(S, spreads) {      // sửa S tại chỗ để không bao giờ ra tổ hợp lệch; own = người dùng tự chọn trải bài
    var r = RECO[S.topic]; if (!S.own || !fits(spreads[S.spread], S.topic)) { S.spread = r[0]; S.own = false; if (r[1]) S.mode = r[1]; }
    var ms = spreads.three.modes; if (!fits(ms.filter(function (m) { return m.id === S.mode; })[0], S.topic)) S.mode = "sao";
    return S;
  }

  // ===== Soi câu hỏi. Không chặn, chỉ gợi ý =====
  // Có dấu tiếng Việt thì so nguyên dấu ("từ từ" khác "tự tử"); gõ không dấu mới so bản bỏ dấu.
  var CRISIS = ["tự tử", "tự sát", "tự vẫn", "tự hại", "tự làm đau", "tự làm hại", "muốn chết", "chết đi cho", "chết quách", "chết cho xong", "không muốn sống", "không thiết sống", "chẳng muốn sống", "chán sống",
    "kết thúc cuộc đời", "kết thúc cuộc sống", "kết liễu", "rạch tay", "cắt cổ tay", "sống không còn ý nghĩa", "không còn lý do sống", "không còn lý do để sống", "muốn biến mất"],
    CRISIS_EN = /suicid|(kill|hurt|harm|cut|cutting|killing|hurting|harming) myself|self[- ]?harm|end(ing)? (my life|it all)|(want|wanna|wish)( to)? (die|be dead|disappear)|(don't|dont|do not) want to (live|be alive|be here anymore)|no reason to live|better off dead/;
  var WHO = "anh ấy|anh ta|cô ấy|cô ta|chị ấy|em ấy|bạn ấy|người ấy|người ta|người kia|người đó|người yêu( cũ)?|bạn trai|bạn gái|chồng|vợ|crush|ny|nyc|sếp|hắn|họ|nó|ex",
    DOES = "yêu|thích|thương|nhớ|ghét|nghĩ|cảm thấy|ngoại tình|lừa|lừa dối|phản bội|giấu|quay lại|quay về|hẹn hò|còn tình cảm|có người khác|thật lòng|thật tâm|để ý|muốn gì",
    MINE = "tôi nên|mình nên|em nên|tôi có thể|mình có thể|em có thể|tôi cần|mình cần|em cần|làm sao để|làm thế nào|điều gì ở tôi|điều gì ở mình";
  var strip = function (s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d"); };
  function hit(q, plain, words) { return new RegExp(" (" + (plain ? strip(words) : words) + ") ").test(q); }
  function norm(q) { return " " + q.normalize("NFC").toLowerCase().replace(/[’‘]/g, "'").replace(/[?!.,;:"“”()…]+/g, " ").replace(/\s+/g, " ").trim() + " "; }
  function checkQuestion(raw) {      // -> {crisis, third, closed}
    var q = norm(raw || ""), plain = !/[^\x00-\x7f]/.test(q);
    var crisis = CRISIS.some(function (w) { return q.indexOf(" " + (plain ? strip(w) : w) + " ") >= 0; }) || CRISIS_EN.test(q);
    var mine = hit(q, plain, MINE) || / (what|how) (can|should|do|could) i /.test(q);
    var third = !mine && (new RegExp(" (" + (plain ? strip(WHO) : WHO) + ") (.* )?(" + (plain ? strip(DOES) : DOES) + ") ").test(q) ||
      / (he|she|they|my (ex|boyfriend|girlfriend|husband|wife|partner|crush|boss)) (.* )?(love|loves|like|likes|think|thinks|thinking|feel|feels|miss|misses|cheat|cheating|hiding|lying|want|wants|come back|coming back|seeing) /.test(q));
    var closed = new RegExp(" (" + (plain ? strip("không|chưa") : "không|chưa") + ")( (ạ|nhỉ|vậy|thế|a|nhi|vay|the))? $").test(q) ||
      hit(q, plain, "có nên|có phải|liệu") || /^ (will|is|are|am|do|does|did|can|could|should|would|has|have|was|were) /.test(q) || / or not $/.test(q);
    return { crisis: crisis, third: third, closed: !!closed };
  }

  // ===== Ghép luận giải =====
  // Vai trò của vị trí -> nhóm (chọn câu theo sắc của lá). obstacle/others dùng chung câu với challenge/environment.
  var ALIAS = { obstacle: "challenge", others: "environment" }, GUIDE = { advice: 1, action: 1 }, SUITS = ["wands", "cups", "swords", "pentacles"],
    GROUP = { past: "back", recent: "back", foundation: "back", future: "ahead", outcome: "ahead", direction: "ahead", near: "ahead", a: "ahead", b: "ahead", month: "ahead", theme: "ahead", challenge: "block", advice: "guide", action: "guide", other: "out", link: "out", environment: "out" },
    WEIGHT = { challenge: 3, outcome: 2, future: 2, direction: 2, hidden: 2, theme: 2, near: 1, present: 1, now: 1, message: 1 };
  // Sắc của lá theo cách đọc phổ biến, dùng để nói "nặng/sáng". Lá không có ở đây = trung tính.
  var HEAVY = " m13 m15 m16 m18 w10 c05 s03 s05 s08 s09 s10 p05 ", BRIGHT = " m03 m14 m17 m19 m21 w01 w04 w06 c01 c02 c03 c09 c10 p09 p10 ";
  // Cặp lá đáng đọc cùng nhau: [khoá câu, lá trước, lá sau]. ENDS: điểm đầu, điểm cuối của mạch.
  var PAIRS = { timeline: [["ends", 0, 2]], sao: [["sitact", 0, 1]], relation: [["sides", 0, 1]], love: [["knot", 3, 4], ["sides", 0, 1]], horseshoe: [["knot", 3, 5], ["ends", 0, 6]], twopaths: [["paths", 1, 2], ["weigh", 3, 4]], celtic: [["cross", 0, 1], ["depth", 2, 4], ["hope", 8, 9]] },
    ENDS = { timeline: [0, 2], sao: [0, 2], love: [0, 5], horseshoe: [0, 6], celtic: [3, 9] };
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return k in o ? o[k] : m; }); }
  function positions(spread, modeId) { return spread.modes ? (spread.modes.filter(function (m) { return m.id === modeId; })[0] || spread.modes[0]).positions : spread.positions; }
  function monthLabel(ts, off, lang) {
    var d = new Date(ts); d = new Date(d.getFullYear(), d.getMonth() + off, 1);
    return lang === "en" ? d.toLocaleDateString("en", { month: "short", year: "numeric" }) : "Tháng " + (d.getMonth() + 1) + "/" + d.getFullYear();
  }
  function posLabel(p, ts, lang, t) { return p.label ? p.label[lang] : monthLabel(ts, p.monthOffset, lang); }
  function posPrompt(p, lang, t) { return p.prompt ? p.prompt[lang] : t("tr.month.prompt"); }

  // r = {topic, spread, mode, ts, rev, q, cards:[{id,rev}]}; byId = lá theo id; t = hàm dịch
  // -> { open:[đoạn], items:[{i, card, rev, label, prompt, parts:[[khoá nhãn, chữ]]}], links, patterns, careLead, cautions, actions, tally }. Cùng một lượt luôn ra cùng một bài.
  function compose(r, spread, byId, lang, t) {
    var ps = positions(spread, r.mode), n = r.cards.length, said = {}, seed = r.ts % 97, key = spread.modes ? r.mode : r.spread;
    if (spread.modes && !PAIRS[key]) key = spread.modes[0].id;
    function once(k) { if (said[k]) return ""; said[k] = 1; return t(k); }
    var items = r.cards.map(function (x, i) {
      var c = byId[x.id], o = x.rev ? "rev" : "up", p = ps[i], area = !!c.topics[p.lens], topic = area ? p.lens : r.topic, kind = p.monthOffset !== undefined ? "month" : area ? (p.lens === "self" ? "selfarea" : p.lens) : ALIAS[p.id] || p.id;      // lens: vị trí tự mang chủ đề
      var k = c.keywords[o][lang], mood = HEAVY.indexOf(" " + c.id + " ") >= 0 ? "h" : BRIGHT.indexOf(" " + c.id + " ") >= 0 ? "l" : "", forms = t("tr.role." + kind);
      var role = fill(forms[(seed + i) % forms.length], { a: k[0], b: k[1], A: k[0].charAt(0).toUpperCase() + k[0].slice(1) }), extra = mood ? once("tr.tone." + (x.rev ? "rev" : GROUP[kind] || "here") + "." + mood) : "";
      var parts = [["role", extra ? role + " " + extra : role], ["explain", c.explain && c.explain[o] && c.explain[o][lang] || c.summary[o][lang]]];
      if (topic !== "general") parts.push(["topic", c.topics[topic][o][lang], topic]); else if (!x.rev) parts.push(["light", c.light[lang]]);
      parts.push(["watch", c.shadow[lang]], ["advice", c.advice[o][lang]]);
      return { i: i, card: c, rev: !!x.rev, kind: kind, label: posLabel(p, r.ts, lang), prompt: posPrompt(p, lang, t), parts: parts, k: k[0], name: c.name[lang] + (x.rev ? " " + t("tr.reversed") : ""), tone: x.rev ? "" : mood,
        weight: (WEIGHT[kind] || 0) + (x.rev ? 1 : 0) + (c.arcana === "major" ? 1 : 0) + (mood === "h" && !x.rev ? 1 : 0) };
    });
    var ranked = items.slice().sort(function (a, b) { return b.weight - a.weight || a.i - b.i; });
    var heavy = ranked.filter(function (x) { return x.tone === "h"; }), bright = ranked.filter(function (x) { return x.tone === "l"; });
    // Ba việc nhỏ: lá lời khuyên trước, rồi các lá nặng ký nhất; bài một lá thì cả ba việc từ lá đó
    var from = n === 1 ? [items[0], items[0], items[0]] : ranked.filter(function (x) { return GUIDE[x.kind]; }).concat(ranked.filter(function (x) { return !GUIDE[x.kind]; })).slice(0, 3);
    return { items: items, open: opening(), links: n > 1 ? links() : [], patterns: patterns(), tally: tally(items),
      careLead: fill(t("tr.care." + (heavy.length ? "h" : bright.length * 3 >= n ? "l" : "m")), { l: names(heavy) }), cautions: ranked.map(function (x) { return { item: x, text: x.card.caution[lang], d: echo(x) }; }).sort(function (a, b) { return a.d - b.d; }),
      actions: from.map(function (x, i) { return { item: x, text: t("tr.do." + (x.card.suit || "major"))[i] }; }) };

    // Lời lưu tâm gần trùng với phần giải thích đã đọc (từ 30% cụm bốn từ) thì xếp xuống sau
    function echo(x) {
      var w = function (s) { return norm(s).trim().split(" "); }, seen = norm(x.parts.map(function (p) { return p[1]; }).join(" ")), a = w(x.card.caution[lang]), hit = 0, m = a.length - 3;
      for (var i = 0; i < m; i++) if (seen.indexOf(" " + a.slice(i, i + 4).join(" ") + " ") >= 0) hit++; return m > 0 && hit / m >= .3 ? 1 : 0;
    }
    function names(a) { return a.map(function (x) { return x.name; }).reduce(function (s, x, i) { return !i ? x : s + (i === a.length - 1 ? t("tr.and") : ", ") + x; }, ""); }
    function opening() {
      var v = { s: spread.name[lang] }, one = [], two = [], k = checkQuestion(r.q), e = ENDS[key], tn = { h: -1, l: 1 };
      items.forEach(function (x, i) { v["c" + i] = x.name; v["k" + i] = x.k; });
      if (r.q && !k.crisis) one.push(t("tr.o.q").replace("{q}", function () { return r.q; }) + (/[?!.…]$/.test(r.q) ? "" : "."));
      one.push(k.closed && !k.crisis ? t("tr.o.closed") : ""); one.push(fill(t(spread.id === "life" ? "tr.o.life" : r.topic === "general" ? "tr.o.general" : "tr.o.topic"), { s: v.s, t: r.topic === "general" ? "" : t("tr.in." + r.topic) }));
      two.push(fill(t("tr.flow." + key), v)); if (n > 1) two.push(fill(t("tr.w." + (heavy.length ? bright.length ? "both" : "heavy" : bright.length ? "light" : "none")), { h: heavy[0] && heavy[0].name, hp: heavy[0] && heavy[0].label, l: bright[0] && bright[0].name, lp: bright[0] && bright[0].label }));
      if (e) { var d = (tn[items[e[1]].tone] || 0) - (tn[items[e[0]].tone] || 0); two.push(t("tr.bend." + (d > 0 ? "up" : d < 0 ? "down" : "flat"))); }
      return [one, two].map(function (a) { return a.filter(Boolean).join(" "); });
    }
    function links() {
      var out = [], used = {}, pairs = (PAIRS[key] || []).slice(), top;
      if (key === "life") { top = ranked.filter(function (x) { return x.i < 4; })[0]; pairs = [["area", top.i, 4]]; }
      if (key === "year") { top = ranked.filter(function (x) { return x.i; })[0]; pairs = [["theme", 0, top.i]]; }
      function put(k, x, y, more) { out.push(fill(t("tr.l." + k), Object.assign({ x: x.name, y: y && y.name, kx: x.k, ky: y && y.k, xp: x.label, yp: y && y.label }, more))); used[x.i] = 1; if (y) used[y.i] = 1; }
      pairs.forEach(function (p) { var x = items[p[1]], y = items[p[2]], z = tail(x, y); put(p[0], x, y); if (z) out.push(out.pop() + " " + z); });
      var court = ranked.filter(function (x) { return x.card.court; })[0]; if (court && out.length < 3) put("court", court, null, { p1: court.card.court.asPerson[lang], p2: court.card.court.asAspect[lang] });
      if (out.length < 3) SUITS.some(function (s) { var a = items.filter(function (x) { return x.card.suit === s && !used[x.i]; }); if (a.length < 2) return false; put("suit", a[0], a[1], { s: t("tr.suit." + s), m: t("tr.suit." + s + ".k") }); return true; });
      return out;
    }
    function tail(x, y) {
      var a = x.card.suit, b = y.card.suit, k = x.tone && y.tone ? x.tone + y.tone : !a && !b ? "maj2" : !a || !b ? "maj1" : a === b ? "same" : "diff";
      return fill(once("tr.tail." + k), { z: a ? y.name : x.name, s: a && t("tr.suit." + a), m: a && t("tr.suit." + a + ".k"), m1: a && t("tr.suit." + a + ".k"), m2: b && t("tr.suit." + b + ".k") });
    }
    function patterns() {
      var c = tally(items), out = [], minors = n - c.major, num = {}, back = items.filter(function (x) { return x.rev; }), court = items.filter(function (x) { return x.card.court; }).length;
      function say(k, v) { out.push(fill(t("tr.pat." + k), Object.assign({ n: n }, v))); }
      if (n < 3) say("one");
      else {
        say(!c.major ? "major0" : c.major / n >= .45 ? "majorHi" : "major", { x: c.major, l: names(items.filter(function (x) { return !x.card.suit; })) });
        var top = SUITS.slice().sort(function (a, b) { return c[b] - c[a]; });
        if (c[top[0]] >= 2 && c[top[0]] > c[top[1]] && c[top[0]] / n >= .3) say("suit", { s: t("tr.suit." + top[0]), x: c[top[0]], m: t("tr.suit." + top[0] + ".m") });
        var miss = SUITS.filter(function (s) { return !c[s]; });
        if (n >= 5 && minors >= 3 && miss.length && miss.length < 3) say("miss", { s: miss.map(function (s) { return t("tr.suit." + s) + " (" + t("tr.suit." + s + ".k") + ")"; }).join(lang === "en" ? " or " : " hay ") });
        items.forEach(function (x) { if (x.card.suit && x.card.number < 11) (num[x.card.number] = num[x.card.number] || []).push(x); });
        var rep = Object.keys(num).sort(function (a, b) { return num[b].length - num[a].length || a - b; })[0]; if (rep && num[rep].length > 1) say("num", { l: names(num[rep]), x: rep, m: t("tr.num")[rep] });
        if (court >= 3 || court === 2 && n === 3) say("court", { x: court });
      }
      if (r.rev && n > 1) say(!back.length ? "rev0" : back.length / n >= .5 ? "revHi" : "rev", { x: back.length, l: names(back.map(function (x) { return { name: x.card.name[lang] }; })) });
      return out;
    }
  }
  function tally(items) {
    var o = { major: 0, wands: 0, cups: 0, swords: 0, pentacles: 0 };
    items.forEach(function (x) { o[x.card.suit || "major"]++; }); return o;
  }

  return { RECO: RECO, fits: fits, settle: settle, rnd: rnd, shuffle: shuffle, layout: layout, LAYOUT: LAYOUT, checkQuestion: checkQuestion, norm: norm, compose: compose, positions: positions, posLabel: posLabel, posPrompt: posPrompt, fill: fill, SUITS: SUITS };
})();
