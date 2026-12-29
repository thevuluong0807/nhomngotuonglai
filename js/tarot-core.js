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
  var BLOCK = { challenge: 1, obstacle: 1 }, GUIDE = { advice: 1, action: 1 },
    WEIGHT = { outcome: 2, future: 2, direction: 2, hidden: 2, near: 1, present: 1, now: 1, theme: 2, message: 1 }, SUITS = ["wands", "cups", "swords", "pentacles"];
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return k in o ? o[k] : m; }); }
  function positions(spread, modeId) { return spread.modes ? (spread.modes.filter(function (m) { return m.id === modeId; })[0] || spread.modes[0]).positions : spread.positions; }
  function monthLabel(ts, off, lang) {
    var d = new Date(ts); d = new Date(d.getFullYear(), d.getMonth() + off, 1);
    return lang === "en" ? d.toLocaleDateString("en", { month: "short", year: "numeric" }) : "Tháng " + (d.getMonth() + 1) + "/" + d.getFullYear();
  }
  function posLabel(p, ts, lang, t) { return p.label ? p.label[lang] : monthLabel(ts, p.monthOffset, lang); }
  function posPrompt(p, lang, t) { return p.prompt ? p.prompt[lang] : t("tr.month.prompt"); }

  // r = {topic, spread, mode, ts, rev, cards:[{id,rev}]}; byId = lá theo id; t = hàm dịch
  function compose(r, spread, byId, lang, t) {
    var ps = positions(spread, r.mode), n = r.cards.length;
    var items = r.cards.map(function (x, i) {
      var c = byId[x.id], o = x.rev ? "rev" : "up", p = ps[i], topic = c.topics[p.lens] ? p.lens : r.topic, kind = p.monthOffset !== undefined ? "month" : topic === p.lens ? "area" : p.id;      // lens: vị trí tự mang chủ đề
      var lens = topic !== "general" ? c.topics[topic][o][lang] : "", sum = c.summary[o][lang];
      var body = BLOCK[kind] ? (x.rev ? [sum] : []).concat(c.shadow[lang]) : GUIDE[kind] ? [lens || sum, c.advice[o][lang]] : lens && n <= 5 ? [sum, lens] : [lens || sum];
      return { i: i, card: c, rev: !!x.rev, kind: kind, label: posLabel(p, r.ts, lang), prompt: posPrompt(p, lang, t),
        lead: fill(t("tr.lead." + kind), { k: c.keywords[o][lang].slice(0, 2).join(", ") }), body: body,
        weight: (BLOCK[kind] ? 3 : 0) + (WEIGHT[kind] || 0) + (x.rev ? 1 : 0) + (c.arcana === "major" ? 1 : 0) };
    });
    var ranked = items.slice().sort(function (a, b) { return b.weight - a.weight || a.i - b.i; });
    // Lưu tâm: luôn có. Lá ở vị trí trở ngại đã nói mặt tối ở trên nên ở đây dùng phần "caution".
    var cautions = ranked.map(function (x) { return { item: x, text: n === 1 ? [x.card.shadow[lang], x.card.caution[lang]] : [BLOCK[x.kind] ? x.card.caution[lang] : x.card.shadow[lang]] }; });
    // Gợi ý hành động: bỏ lá ở vị trí lời khuyên (đã hiện), tối đa 3
    var actions = ranked.filter(function (x) { return !GUIDE[x.kind]; }).slice(0, 3).map(function (x) { return { item: x, text: [x.card.advice[x.rev ? "rev" : "up"][lang]] }; });
    return { items: items, cautions: cautions, actions: actions, tally: tally(items), patterns: patterns(items, r.rev, t) };
  }
  function tally(items) {
    var o = { major: 0, wands: 0, cups: 0, swords: 0, pentacles: 0 };
    items.forEach(function (x) { o[x.card.suit || "major"]++; }); return o;
  }
  function patterns(items, revOn, t) {
    var n = items.length, c = tally(items), out = [], minors = n - c.major, num = {}, court = 0, rev = items.filter(function (x) { return x.rev; }).length;
    if (n < 3) out.push(t("tr.pat.one"));
    else {
      out.push(fill(t(c.major === 0 ? "tr.pat.major0" : c.major / n >= .45 ? "tr.pat.majorHi" : "tr.pat.major"), { x: c.major, n: n }));
      var top = SUITS.slice().sort(function (a, b) { return c[b] - c[a]; });
      if (c[top[0]] >= 2 && c[top[0]] > c[top[1]] && c[top[0]] / n >= .3) out.push(fill(t("tr.pat.suit"), { s: t("tr.suit." + top[0]), x: c[top[0]], n: n, m: t("tr.suit." + top[0] + ".m") }));
      var miss = SUITS.filter(function (s) { return !c[s]; });
      if (n >= 5 && minors >= 3 && miss.length && miss.length < 3) out.push(fill(t("tr.pat.miss"), { s: miss.map(function (s) { return t("tr.suit." + s) + " (" + t("tr.suit." + s + ".k") + ")"; }).join(", ") }));
      items.forEach(function (x) { if (x.card.arcana === "minor") { if (x.card.number > 10) court++; else num[x.card.number] = (num[x.card.number] || 0) + 1; } });
      if (num[1] >= 2) out.push(fill(t("tr.pat.ace"), { x: num[1] }));
      if (num[10] >= 2) out.push(fill(t("tr.pat.ten"), { x: num[10] }));
      if (court >= 3 || court === 2 && n === 3) out.push(fill(t("tr.pat.court"), { x: court }));
    }
    if (revOn) out.push(fill(t(!rev ? "tr.pat.rev0" : n >= 3 && rev / n >= .5 ? "tr.pat.revHi" : "tr.pat.rev"), { x: rev, n: n }));
    return out;
  }

  return { RECO: RECO, fits: fits, settle: settle, rnd: rnd, shuffle: shuffle, layout: layout, LAYOUT: LAYOUT, checkQuestion: checkQuestion, norm: norm, compose: compose, positions: positions, posLabel: posLabel, posPrompt: posPrompt, fill: fill, SUITS: SUITS };
})();
