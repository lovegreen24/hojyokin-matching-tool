// ── 埋め込みデータ（file://アクセス時のフォールバック） ──
const EMBEDDED_SUBSIDIES = {"generated_at":"2026-06-04T00:00:00Z","count":6,"subsidies":[{"id":"digital-ai-2026","name":"デジタル化・AI導入補助金","status":"open","level":"national","prefecture":"全国","category":["デジタル化"],"target":{"biz_types":["中小企業","小規模事業者","個人事業主"],"industries":["全業種"],"employee_max":300},"needs_tags":["IT・AI導入"],"bonus_conditions":["賃上げ実施"],"amount":{"max_man_yen":450,"rate":"1/2","rate_note":"小規模事業者は要件次第で最大4/5"},"deadline":"2026-08-25","url":"https://www.chusho.meti.go.jp/","notes":"第4次締切（8月25日）まで公表済み。AI・半導体・サイバーセキュリティ等の戦略分野への対応を事業計画書に明記すると採択率アップ。"},{"id":"jizokuka-2026","name":"小規模事業者持続化補助金","status":"open","level":"national","prefecture":"全国","category":["販路開拓"],"target":{"biz_types":["小規模事業者","個人事業主"],"industries":["全業種"],"employee_max":20},"needs_tags":["販路開拓"],"bonus_conditions":["インボイス登録","賃上げ実施"],"amount":{"max_man_yen":250,"rate":"2/3","rate_note":"通常50万円。インボイス特例+50万、賃金引上げ特例+150万で最大250万円"},"deadline":null,"url":"https://hojyokin-portal.jp/","notes":"第18回採択率約47.5%。チラシ作成・Webサイト制作など販路開拓費用が対象。"},{"id":"monozukuri-2026","name":"新事業進出・ものづくり補助金","status":"open","level":"national","prefecture":"全国","category":["設備投資","新事業進出"],"target":{"biz_types":["中小企業","小規模事業者"],"industries":["全業種"],"employee_max":300},"needs_tags":["設備投資","新事業進出"],"bonus_conditions":["賃上げ3.5%以上"],"amount":{"max_man_yen":4000,"rate":"1/2","rate_note":"従業員規模別で750万〜4,000万円。小規模事業者は2/3"},"deadline":null,"url":"https://portal.monodukuri-hojo.jp/","notes":"2026年度から「ものづくり補助金」と「中小企業新事業進出補助金」が統合。第23次から賃上げ要件が年平均3.5%以上に一本化。"},{"id":"shinjigyo-r4-2026","name":"中小企業新事業進出補助金（第4回）","status":"open","level":"national","prefecture":"全国","category":["新事業進出"],"target":{"biz_types":["中小企業","小規模事業者"],"industries":["全業種"],"employee_max":300},"needs_tags":["新事業進出"],"bonus_conditions":["賃上げ実施"],"amount":{"max_man_yen":3000,"rate":"1/2","rate_note":"補助率2/3に引き上がる特例あり"},"deadline":"2026-06-19","url":"https://hojyokin-portal.jp/","notes":"申請受付：2026年5月19日〜6月19日18:00（厳守）。採択発表：2026年9月頃予定。"},{"id":"jigyoshokeimaa-2026","name":"事業承継・M&A補助金","status":"open","level":"national","prefecture":"全国","category":["事業承継"],"target":{"biz_types":["中小企業","小規模事業者"],"industries":["全業種"],"employee_max":9999},"needs_tags":["事業承継"],"bonus_conditions":[],"amount":{"max_man_yen":600,"rate":"2/3","rate_note":"枠によって異なる。4つの枠で展開"},"deadline":null,"url":"https://hojyokin-portal.jp/","notes":"事業承継やM&Aに伴う経営資源の引継ぎ・事業再編費用を補助。2026年度も4枠展開。"},{"id":"daikibo-seichoshi-2026","name":"中堅等大規模成長投資補助金","status":"open","level":"national","prefecture":"全国","category":["大規模投資"],"target":{"biz_types":["中小企業","中堅企業"],"industries":["全業種"],"employee_max":9999},"needs_tags":["大規模投資"],"bonus_conditions":["地方圏立地","賃上げ実施"],"amount":{"max_man_yen":50000,"rate":"1/3","rate_note":"地方圏での持続的な賃上げ実現が目的。予算総額4,121億円"},"deadline":null,"url":"https://hojyokin-portal.jp/","notes":"工場・施設の新設や大規模設備導入等の資本投資を支援。2025年度補正予算で前年比約1,100億円増。"}]};

// ── チェックボックスの視覚状態を同期 ──
document.querySelectorAll(".checkbox-item input[type='checkbox']").forEach(cb => {
  cb.addEventListener("change", () => {
    cb.closest(".checkbox-item").classList.toggle("checked", cb.checked);
  });
});

// ── 三大都市圏（地方圏判定に使用） ──
const METRO = new Set(["東京都","神奈川県","埼玉県","千葉県","大阪府","兵庫県","京都府","愛知県"]);

// ── 締切まで何日か ──
function daysUntil(dateStr) {
  if (!dateStr) return Infinity;
  const diff = new Date(dateStr) - new Date();
  return Math.ceil(diff / 86400000);
}

// ── 持続化補助金の動的上限計算 ──
function calcJizokukaMax(subsidy, bonuses) {
  let max = 50;
  if (bonuses.includes("インボイス登録")) max += 50;
  if (bonuses.includes("賃上げ実施")) max += 150;
  return Math.min(max, subsidy.amount.max_man_yen);
}

// ── メインのマッチング関数 ──
async function runMatch() {
  const bizType = document.querySelector('input[name="biz_type"]:checked')?.value;
  if (!bizType) {
    document.getElementById("error-msg").style.display = "block";
    return;
  }
  document.getElementById("error-msg").style.display = "none";

  const industry = document.getElementById("industry").value;
  const employees = parseInt(document.getElementById("employees").value, 10);
  const prefecture = document.getElementById("prefecture").value;
  const isRural = prefecture !== "全国" && !METRO.has(prefecture);

  const needs = [...document.querySelectorAll("#needs-group input:checked")].map(e => e.value);
  const bonuses = [...document.querySelectorAll("#bonus-group input:checked")].map(e => e.value);

  // JSON 読み込み（file://はfetchできないため埋め込みデータを使用）
  let data;
  try {
    if (location.protocol === "file:") {
      data = EMBEDDED_SUBSIDIES;
    } else {
      const res = await fetch("data/subsidies.json");
      data = await res.json();
    }
  } catch {
    data = EMBEDDED_SUBSIDIES;
  }

  const results = [];

  for (const s of data.subsidies) {
    if (s.status !== "open") continue;
    if (!s.target.biz_types.includes(bizType)) continue;
    if (!s.target.industries.includes("全業種") && !s.target.industries.includes(industry)) continue;
    if (employees > s.target.employee_max) continue;
    if (s.level === "prefecture" && s.prefecture !== prefecture) continue;
    if (s.level === "municipal" && s.prefecture !== prefecture) continue;

    let score = 10;
    const matchedNeeds = needs.filter(n => s.needs_tags.includes(n));
    const matchedBonus = bonuses.filter(b => s.bonus_conditions.includes(b));
    score += matchedNeeds.length * 10;
    score += matchedBonus.length * 5;

    const days = daysUntil(s.deadline);
    if (days !== Infinity && days <= 60) score += 8;
    if (days !== Infinity && days <= 30) score += 5;
    if (isRural && s.bonus_conditions.includes("地方圏立地")) score += 5;

    if (needs.length > 0 && matchedNeeds.length === 0) continue;

    let displayMax = s.amount.max_man_yen;
    if (s.id === "jizokuka-2026") displayMax = calcJizokukaMax(s, bonuses);

    results.push({ ...s, score, matchedNeeds, matchedBonus, displayMax, days });
  }

  results.sort((a, b) => b.score - a.score);
  renderResults(results);
}

// ── 結果描画 ──
function renderResults(results) {
  document.getElementById("form-section").style.display = "none";
  document.getElementById("results").style.display = "block";
  document.getElementById("step1-indicator").classList.remove("active");
  document.getElementById("step2-indicator").classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });

  document.getElementById("result-count").textContent = `${results.length}件マッチ`;

  const list = document.getElementById("result-list");
  list.innerHTML = "";

  if (results.length === 0) {
    list.innerHTML = `
      <div class="no-match">
        <div class="icon">🔍</div>
        <p>現在の条件に合う補助金が見つかりませんでした。<br>条件を変えて再度お試しください。</p>
      </div>`;
    return;
  }

  for (const s of results) {
    const urgentBadge = s.days <= 60 ? `<span class="badge badge-urgent">⏰ 締切間近（残り${s.days}日）</span>` : "";
    const levelBadge = {
      national: '<span class="badge badge-national">国</span>',
      prefecture: '<span class="badge badge-prefecture">都道府県</span>',
      municipal: '<span class="badge badge-municipal">市区町村</span>',
    }[s.level] ?? "";

    const deadlineText = s.deadline
      ? new Date(s.deadline).toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" })
      : "公募中（随時確認）";

    const needTags = s.matchedNeeds.map(n =>
      `<span class="cond-tag cond-tag-need">✓ ${n}</span>`
    ).join("");
    const bonusTags = s.matchedBonus.map(b =>
      `<span class="cond-tag cond-tag-bonus">＋ ${b}</span>`
    ).join("");
    const condTags = needTags + bonusTags;

    list.innerHTML += `
      <div class="result-card">
        <div class="result-card-header">
          <div class="result-name">${s.name}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${levelBadge}
            ${urgentBadge}
          </div>
        </div>
        <div class="result-stats">
          <div class="stat-box">
            <div class="stat-label">補助上限額</div>
            <div class="stat-value">${s.displayMax != null ? `最大 ${s.displayMax.toLocaleString()}万円` : "—"}</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">補助率</div>
            <div class="stat-value">${s.amount.rate ?? "—"}</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">申請締切</div>
            <div class="stat-value" style="font-size:.875rem">${deadlineText}</div>
          </div>
        </div>
        ${condTags ? `<div class="matched-conditions">${condTags}</div>` : ""}
        ${s.notes ? `<div class="result-notes">${s.notes}</div>` : ""}
        ${s.amount.rate_note && s.id !== "jizokuka-2026" ? `<div class="result-notes" style="margin-top:-8px">${s.amount.rate_note}</div>` : ""}
        <a class="btn-link" href="${s.url}" target="_blank" rel="noopener">
          公式サイトで詳細を確認 ↗
        </a>
      </div>`;
  }
}

// ── フォームにリセット ──
function resetForm() {
  document.getElementById("form-section").style.display = "block";
  document.getElementById("results").style.display = "none";
  document.getElementById("step1-indicator").classList.add("active");
  document.getElementById("step2-indicator").classList.remove("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
