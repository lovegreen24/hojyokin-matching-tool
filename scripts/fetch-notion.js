import { Client } from "@notionhq/client";
import { writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const notion = new Client({ auth: process.env.NOTION_TOKEN });
const DATABASE_ID = process.env.NOTION_DATABASE_ID;

// Notion プロパティ取得ヘルパー
const getText = (prop) => prop?.rich_text?.[0]?.plain_text ?? "";
const getTitle = (prop) => prop?.title?.[0]?.plain_text ?? "";
const getSelect = (prop) => prop?.select?.name ?? null;
const getMultiSelect = (prop) => prop?.multi_select?.map((o) => o.name) ?? [];
const getNumber = (prop) => prop?.number ?? null;
const getDate = (prop) => prop?.date?.start ?? null;
const getUrl = (prop) => prop?.url ?? null;

// ステータス変換（日本語 → 英語キー）
const STATUS_MAP = {
  公募中: "open",
  準備中: "upcoming",
  締切済: "closed",
};

// レベル変換
const LEVEL_MAP = {
  国: "national",
  都道府県: "prefecture",
  市区町村: "municipal",
};

function buildSubsidy(page) {
  const p = page.properties;
  const status = getSelect(p["ステータス"]);
  const level = getSelect(p["レベル"]);
  const employeeMax = getNumber(p["従業員数上限"]);
  const amountMax = getNumber(p["補助上限額（万円）"]);
  const rateN = getNumber(p["補助率（分子）"]);
  const rateD = getNumber(p["補助率（分母）"]);

  return {
    id: page.id.replace(/-/g, ""),
    name: getTitle(p["補助金名"]),
    status: STATUS_MAP[status] ?? "unknown",
    level: LEVEL_MAP[level] ?? "national",
    prefecture: getSelect(p["都道府県"]) ?? "全国",
    category: getMultiSelect(p["カテゴリ"]),
    target: {
      biz_types: getMultiSelect(p["対象事業者区分"]),
      industries: getMultiSelect(p["対象業種"]),
      employee_max: employeeMax ?? 9999,
    },
    needs_tags: getMultiSelect(p["ニーズタグ"]),
    bonus_conditions: getMultiSelect(p["加点条件"]),
    amount: {
      max_man_yen: amountMax,
      rate: rateN != null && rateD != null ? `${rateN}/${rateD}` : null,
      rate_note: getText(p["補助率備考"]),
    },
    deadline: getDate(p["申請締切"]),
    url: getUrl(p["公式URL"]),
    notes: getText(p["備考"]),
  };
}

async function fetchAllPages() {
  const results = [];
  let cursor = undefined;

  do {
    const response = await notion.databases.query({
      database_id: DATABASE_ID,
      start_cursor: cursor,
      page_size: 100,
    });
    results.push(...response.results);
    cursor = response.has_more ? response.next_cursor : undefined;
  } while (cursor);

  return results;
}

async function main() {
  console.log("Fetching from Notion...");
  const pages = await fetchAllPages();
  console.log(`  ${pages.length} 件取得`);

  const subsidies = pages.map(buildSubsidy);

  const output = {
    generated_at: new Date().toISOString(),
    count: subsidies.length,
    subsidies,
  };

  const outPath = resolve(__dirname, "../data/subsidies.json");
  writeFileSync(outPath, JSON.stringify(output, null, 2), "utf-8");
  console.log(`subsidies.json を更新しました → ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
