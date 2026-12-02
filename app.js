/* CL's AI Office — data/status.json 하나로 화면 전체를 그립니다. */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function tone(v) {
    return v === "warn" || v === "bad" || v === "good" ? "tone-" + v : "";
  }
  function mark(state) {
    if (state === "done") return { cls: "done", ch: "✔" };
    if (state === "wait") return { cls: "wait", ch: "⏳" };
    return { cls: "next", ch: "→" };
  }

  /* 한도는 추정 퍼센트 없이 실제로 확인된 상태만 그립니다.
     state(상태) · basis(확인된 근거) · asOf(기준 시각) · tone(good/warn/bad) */
  function limitBox(lim) {
    if (!lim || !lim.state) return "";
    return '<div class="m-limit ' + tone(lim.tone) + '">' +
      '<div class="m-limit-row"><span>한도 상태</span>' +
        '<span class="m-limit-state"><i class="dot"></i>' + esc(lim.state) + "</span></div>" +
      (lim.basis ? '<div class="m-limit-basis">' + esc(lim.basis) + "</div>" : "") +
      (lim.asOf ? '<div class="m-limit-asof">기준 ' + esc(lim.asOf) + "</div>" : "") +
      "</div>";
  }

  /* ---------- 모달 ---------- */
  function openModal(title, html) {
    var box = $("#modalBox") || $(".modal-box");
    $("#modalTitle").textContent = title;
    $("#modalBody").innerHTML = html;
    $("#modal").hidden = false;
    if (box) box.scrollTop = 0;
  }

  function showAccessGuide() {
    var data = state.data || {};
    openModal("🔑 멤버별 접속 안내", (data.members || []).map(function (x) {
      return '<div class="modal-card"><img src="' + esc(x.image) + '" alt="">' +
        "<div><b>" + esc(x.emoji || "") + " " + esc(x.name) + "</b> " + esc(x.handle || "") +
        "<p>" + esc(x.device || "") + " · " + esc(x.badge || "") + "</p>" +
        "<p>" + esc(x.role || "") + "</p></div></div>";
    }).join(""));
  }

  /* 멤버 상세 모달 — 역할·최신 보고·확인 내역·할 일·한도·갱신 시각 */
  function openMember(id) {
    var data = state.data || {};
    var x = (data.members || []).filter(function (m) { return m.id === id; })[0];
    if (!x) return;
    var lim = x.limit || {};
    var notes = x.recentNotes || [];
    var extra = x.details || [];
    var tasks = x.tasks || [];
    var routines = x.routines || [];
    var updatedAt = x.updatedAt || (data.meta || {}).lastUpdatedAt || "—";
    var h = "";

    h += '<div class="md-head">' +
        '<div class="md-thumb"><img src="' + esc(x.image) + '" alt=""></div>' +
        '<div class="md-who">' +
          '<div class="md-name">' + esc(x.emoji || "") + " " + esc(x.name || "") +
            ' <span class="m-badge">' + esc(x.badge || x.device || "") + "</span></div>" +
          '<div class="md-sub">' + esc(x.handle || "") + " · " + esc(x.device || "") + "</div>" +
          '<div class="md-live ' + (x.online === false ? "off" : "") + '">' +
            (x.online === false ? "⚪ 오프라인" : "🟢 온라인") +
            (lim.state ? " · 한도 " + esc(lim.state) : "") + "</div>" +
        "</div></div>";

    if (x.bubble) h += '<div class="md-bubble">💬 ' + esc(x.bubble) + "</div>";
    if (x.role) h += '<h5 class="md-h">역할</h5><p class="md-role">' + esc(x.role) + "</p>";

    if (notes.length) {
      h += '<h5 class="md-h">오늘 확인한 내역</h5><ul class="md-notes">' + notes.map(function (n) {
        var t = typeof n === "string" ? "" : (n.time || "");
        var txt = typeof n === "string" ? n : (n.text || "");
        return "<li>" + (t ? '<span class="md-time">' + esc(t) + "</span>" : "") + "<span>" + esc(txt) + "</span></li>";
      }).join("") + "</ul>";
    }
    if (extra.length) {
      h += '<h5 class="md-h">상세 보고</h5><ul class="md-list">' + extra.map(function (t) {
        return "<li>" + esc(t) + "</li>";
      }).join("") + "</ul>";
    }
    if (tasks.length) {
      h += '<h5 class="md-h">진행 · 대기 · 다음 할 일</h5><ul class="tasklist">' + tasks.map(function (t) {
        var mk = mark(t.state);
        return '<li class="' + mk.cls + '"><span class="st">' + mk.ch + "</span><span>" + esc(t.text) + "</span></li>";
      }).join("") + "</ul>";
    }
    if (routines.length) {
      h += '<h5 class="md-h">정기 루틴</h5><div class="chips">' + routines.map(function (r) {
        return '<span class="chip-s">' + esc(r) + "</span>";
      }).join("") + "</div>";
    }
    if (lim.state) {
      h += '<h5 class="md-h">일일 한도</h5>' + limitBox(lim);
    }
    h += '<div class="modal-foot">🕘 마지막 업데이트 ' + esc(updatedAt) +
      (x.nextNote ? " · " + esc(x.nextNote) : "") + "</div>";

    openModal((x.emoji || "") + " " + (x.name || "") + " 상세", h);
  }

  /* ---------- 솔방울 가랜드 ---------- */
  var GARLAND = ["#e2574c", "#f2b53c", "#3f9e5a", "#4b9ad6", "#8d6cc4", "#e99b2e", "#d95f8a", "#2fa39a"];
  function drawGarland() {
    var box = $("#garland");
    if (!box) return;
    var html = "";
    for (var i = 0; i < 26; i++) html += '<i style="background:' + GARLAND[i % GARLAND.length] + '"></i>';
    box.innerHTML = html;
  }

  /* ---------- 렌더 ---------- */
  function render(data) {
    var m = data.meta || {};

    $("#roomTitle").innerHTML = esc(m.roomTitle || "CL's AI Office") +
      (m.roomEmoji ? ' <span class="ttl-emoji">' + esc(m.roomEmoji) + "</span>" : "");
    // 헤더 부제는 한 줄만 표시한다. subtitle이 있으면 그것만 쓰고, 없을 때만 ownerLine으로 대체한다.
    // (예전에는 subtitle + " · " + ownerLine으로 이어 붙여 같은 문구가 두 번 나왔다.)
    $("#roomSub").textContent = (m.subtitle || "").trim() || (m.ownerLine || "").trim();
    document.title = (m.roomTitle || "CL's AI Office") + " — 대회의실";

    var online = (data.members || []).filter(function (x) { return x.online !== false; }).length;
    var total = (data.members || []).length;
    var op = $("#onlinePill");
    op.innerHTML = '<i class="dot"></i><span>' + online + "/" + total + " 온라인</span>";
    op.className = "pill " + (online === total ? "pill--ok" : "");

    $("#syncMode").textContent = m.syncMode || "—";
    $("#syncAt").textContent = m.lastUpdatedAt || m.lastUpdated || "—";
    $("#syncNext").textContent = (m.syncNote ? m.syncNote + "  ·  " : "") + (m.nextUpdate || "");
    var ln = $("#limitNote");
    if (ln) ln.textContent = m.limitNote || "";
    $("#footAt").textContent = m.lastUpdatedAt || m.lastUpdated || "—";
    $("#privacyNote").textContent = m.privacyNote || "";

    var note = $("#stageNote");
    if (note) note.textContent = "무대의 말풍선은 각 피클의 최신 한 줄 상태입니다. " + (m.syncNote ? "정기 확인: " + m.syncNote : "");

    /* KPI */
    $("#kpiGrid").innerHTML = (data.kpis || []).map(function (k) {
      return '<div class="kpi ' + tone(k.tone) + '">' +
        '<div class="k-label">' + esc(k.icon || "") + " " + esc(k.label || "") + "</div>" +
        '<div class="k-value">' + esc(k.value || "") + "</div>" +
        '<div class="k-note">' + esc(k.note || "") + "</div></div>";
    }).join("");

    /* 진행 안건 */
    $("#projectList").innerHTML = (data.projects || []).map(function (p) {
      var steps = (p.steps || []).map(function (s) {
        var st = s.state || "next";
        return '<span class="step ' + st + '">' + (st === "done" ? "✔ " : st === "wait" ? "⏳ " : "→ ") + esc(s.text) + "</span>";
      }).join("");
      var pct = Math.max(0, Math.min(100, Number(p.progress || 0)));
      return '<article class="proj">' +
        '<div class="proj-top"><h4>' + esc(p.icon || "") + " " + esc(p.title) + "</h4>" +
        '<span class="badge ' + esc(p.tone || "blue") + '">' + esc(p.badge || "") + "</span></div>" +
        '<p class="proj-sum">' + esc(p.summary) + "</p>" +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        (steps ? '<div class="steps">' + steps + "</div>" : "") +
        (p.note ? '<p class="note">' + esc(p.note) + "</p>" : "") +
        "</article>";
    }).join("");

    /* 멤버 */
    $("#memberList").innerHTML = (data.members || []).map(function (x) {
      var lim = x.limit || {};
      var chips = (x.routines || []).map(function (r) { return '<span class="chip-s">' + esc(r) + "</span>"; }).join("");
      return '<article class="member" data-who="' + esc(x.id) + '">' +
        '<div class="m-top">' +
          '<div class="m-thumb"><img src="' + esc(x.image) + '" alt="' + esc(x.name) + '"></div>' +
          '<div><div class="m-name">' + esc(x.emoji || "") + " " + esc(x.name) +
            ' <span class="m-badge">' + esc(x.badge || x.device || "") + "</span></div>" +
            '<div class="m-handle">' + esc(x.handle || "") + " · " + esc(x.device || "") + "</div></div>" +
        "</div>" +
        '<p class="m-role">' + esc(x.role) + "</p>" +
        '<div class="m-status">' + esc(x.bubble) + "</div>" +
        limitBox(lim) +
        (chips ? '<div class="chips">' + chips + "</div>" : "") +
        "</article>";
    }).join("");

    /* 말풍선 & 태그 */
    (data.members || []).forEach(function (x) {
      var sp = $('.speech[data-who="' + x.id + '"] span');
      if (sp) sp.textContent = x.bubble || "";
      var tg = $('.tag[data-who="' + x.id + '"]');
      if (tg) tg.innerHTML = esc(x.emoji || "") + " " + esc(x.name) + " <em>" + esc(x.handle || "") + "</em>";
      var actor = $(".actor--" + x.id);
      if (actor) { actor.alt = x.name || ""; if (x.image) actor.src = x.image; }
    });

    /* 피드 */
    $("#feedList").innerHTML = (data.feed || []).map(function (f) {
      return '<li><span class="f-time">' + esc(f.time) + "</span>" +
        '<span class="f-body"><span class="f-who">' + esc(f.icon || "") + " " + esc(f.who) + "</span>" + esc(f.text) + "</span></li>";
    }).join("");

    /* 지휘실 */
    $("#deskList").innerHTML = (data.members || []).map(function (x) {
      var tasks = (x.tasks || []).map(function (t) {
        var mk = mark(t.state);
        return '<li class="' + mk.cls + '"><span class="st">' + mk.ch + "</span><span>" + esc(t.text) + "</span></li>";
      }).join("");
      return '<article class="desk-card">' +
        '<div class="desk-head"><img src="' + esc(x.image) + '" alt=""><h4>' + esc(x.emoji || "") + " " + esc(x.name) + "</h4>" +
        '<span class="m-handle">' + esc(x.handle || "") + " · " + esc(x.device || "") + "</span></div>" +
        '<p class="m-role">' + esc(x.role) + "</p>" +
        '<ul class="tasklist">' + tasks + "</ul></article>";
    }).join("");

    /* 스케줄 */
    $("#schedList").innerHTML = (data.schedule || []).map(function (s) {
      var kind = s.kind === "오늘" ? "today" : s.kind === "기한" ? "dead" : "";
      return '<li><span class="s-time">' + esc(s.time) + "</span>" +
        '<span class="s-what">' + esc(s.what) + '<span class="s-who">' + esc(s.who) + "</span></span>" +
        '<span class="s-kind ' + kind + '">' + esc(s.kind || "정기") + "</span></li>";
    }).join("");

    /* 체크리스트 */
    var checks = [];
    (data.members || []).forEach(function (x) {
      (x.tasks || []).forEach(function (t) { checks.push({ who: x.name, text: t.text, state: t.state }); });
    });
    $("#checkList").innerHTML = checks.map(function (c) {
      var mk = mark(c.state);
      return '<li class="' + mk.cls + '"><span class="ck">' + mk.ch + "</span><span>" + esc(c.text) +
        "<small>" + esc(c.who) + "</small></span></li>";
    }).join("");

    /* 인계 규칙 */
    var h = data.handoff || {};
    $("#handoffTrigger").textContent = "🚨 발동 조건 — " + (h.trigger || "");
    $("#handoffRule").textContent = h.rule || "";
    $("#handoffTemplate").innerHTML = (h.template || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
    $("#handoffNotes").innerHTML = (h.notes || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");

    /* 접속 안내 모달 본문은 버튼을 눌렀을 때 생성합니다(showAccessGuide). */
  }

  /* ---------- 데이터 ---------- */
  var state = { data: null };

  function load(bust) {
    var url = "data/status.json?v=" + Date.now();
    return fetch(url, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { state.data = d; render(d); return d; })
      .catch(function (e) {
        if (state.data) return state.data;
        $("#syncMode").textContent = "데이터를 불러오지 못했어요";
        $("#syncAt").textContent = "data/status.json 확인 필요";
        $("#syncNext").textContent = "같은 폴더의 data/status.json 파일이 있는지 확인해 주세요. (" + e.message + ")";
      });
  }

  /* ---------- 상호작용 ---------- */
  function initUI() {
    drawGarland();

    $("#tabs").addEventListener("click", function (e) {
      var b = e.target.closest(".tab"); if (!b) return;
      $$(".tab").forEach(function (t) { t.classList.toggle("is-on", t === b); });
      $$(".panel").forEach(function (p) { p.classList.toggle("is-on", p.id === "panel-" + b.dataset.tab); });
    });

    var card = $("#stageCard"), toggle = $("#stageToggle");
    toggle.addEventListener("click", function () {
      var col = card.classList.toggle("is-collapsed");
      toggle.textContent = col ? "⌄ 무대 열기" : "⌃ 무대 접기";
    });

    /* 캐릭터·말풍선·이름표를 탭하면 통통 튀고, 상세 정보가 열립니다 */
    var stageEl = $("#stage");
    if (stageEl) {
      stageEl.addEventListener("click", function (e) {
        var t = e.target.closest("[data-who]"); if (!t) return;
        var who = t.getAttribute("data-who");
        var actor = $(".actor--" + who);
        if (actor) {
          actor.classList.remove("is-pop");
          void actor.offsetWidth;              /* 애니메이션 재시작 */
          actor.classList.add("is-pop");
          clearTimeout(actor._popT);
          actor._popT = setTimeout(function () { actor.classList.remove("is-pop"); }, 680);
        }
        openMember(who);
      });
    }

    /* 멤버 카드를 눌러도 상세 정보 */
    var mlist = $("#memberList");
    if (mlist) {
      mlist.addEventListener("click", function (e) {
        var m = e.target.closest(".member[data-who]"); if (!m) return;
        openMember(m.getAttribute("data-who"));
      });
    }
    var wide = $("#stageWide");
    function setBig(on) {
      document.body.classList.toggle("stage-big", on);
      wide.textContent = on ? "✕ 크게 보기 닫기" : "🔍 대회의장 크게 보기";
      $("#stageToggle").style.visibility = on ? "hidden" : "";
    }
    wide.addEventListener("click", function () { setBig(!document.body.classList.contains("stage-big")); });
    $("#bigStageBtn").addEventListener("click", function () {
      if (card.classList.contains("is-collapsed")) { card.classList.remove("is-collapsed"); toggle.textContent = "⌃ 무대 접기"; }
      card.scrollIntoView({ behavior: "smooth", block: "start" });
      setBig(true);
    });

    var boss = $("#bossBtn");
    boss.addEventListener("click", function () {
      var on = document.body.classList.toggle("boss-mode");
      boss.classList.toggle("is-on", on);
      boss.innerHTML = on
        ? '👑 <span class="lbl-lg">대장님 모드 ON</span><span class="lbl-sm">ON</span>'
        : '👑 <span class="lbl-lg">대장님 모드</span><span class="lbl-sm">대장님</span>';
      if (on) window.scrollTo({ top: 0, behavior: "smooth" });
    });

    $("#ruleBtn").addEventListener("click", function () {
      $("#handoff").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    var modal = $("#modal");
    $("#membersBtn").addEventListener("click", showAccessGuide);
    $("#modalClose").addEventListener("click", function () { modal.hidden = true; });
    modal.addEventListener("click", function (e) { if (e.target === modal) modal.hidden = true; });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      modal.hidden = true;
      if (document.body.classList.contains("stage-big")) setBig(false);
    });

    $("#refreshBtn").addEventListener("click", function () {
      var b = this; var old = b.textContent;
      b.textContent = "⏳ 갱신 중";
      load(true).then(function () {
        b.textContent = "✅ 최신";
        setTimeout(function () { b.textContent = old; }, 1200);
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initUI();
    load(false);
  });
})();
