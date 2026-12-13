// FDA openFDA에서 심혈관 분야 의료기기 리콜 데이터를 받아 data/recalls.json으로 저장합니다.
// GitHub Actions에서 매주 실행됩니다. 직접 실행: node scripts/fetch-data.mjs
import { writeFile, mkdir } from 'node:fs/promises';

const API = process.env.API_BASE || 'https://api.fda.gov';
const SEARCH = 'openfda.medical_specialty_description:%22Cardiovascular%22';
const BASE = `${API}/device/recall.json?search=${SEARCH}`;

const QUERIES = {
  total: '&limit=1',
  dates: '&count=event_date_initiated',
  causes: '&count=root_cause_description.exact&limit=1000',
};

async function get(q, tries = 3) {
  const url = BASE + q;
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'cardiac-recall-archive (GitHub Actions)' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      console.log(`조회 실패 ${i}/${tries}: ${url} (${e.message})`);
      if (i === tries) throw e;
      await new Promise(r => setTimeout(r, 2000 * i));
    }
  }
}

const total = await get(QUERIES.total);
await new Promise(r => setTimeout(r, 600));
const dates = await get(QUERIES.dates);
await new Promise(r => setTimeout(r, 600));
const causes = await get(QUERIES.causes);

const totalCount = total?.meta?.results?.total;
if (!Number.isInteger(totalCount) || !Array.isArray(dates?.results) || !Array.isArray(causes?.results)) {
  throw new Error('FDA 응답 형식이 예상과 다릅니다. 저장하지 않았습니다.');
}

const dateSum = dates.results.reduce((s, r) => s + r.count, 0);
const causeSum = causes.results.reduce((s, r) => s + r.count, 0);

const out = {
  fetched_at: new Date().toISOString(),
  fda_last_updated: total.meta.last_updated ?? null,
  filter: 'openfda.medical_specialty_description = "Cardiovascular"',
  queries: Object.fromEntries(Object.entries(QUERIES).map(([k, q]) => [k, 'https://api.fda.gov/device/recall.json?search=' + SEARCH + q])),
  total: totalCount,
  date_counts: dates.results.map(r => ({ time: String(r.time), count: r.count })),
  root_causes: causes.results.map(r => ({ term: r.term, count: r.count })),
};

await mkdir('data', { recursive: true });
await writeFile('data/recalls.json', JSON.stringify(out) + '\n');

console.log('---- 받은 데이터 ----');
console.log(`FDA 갱신일: ${out.fda_last_updated}`);
console.log(`전체 건수: ${totalCount}`);
console.log(`날짜 수: ${out.date_counts.length}일 (첫 날 ${out.date_counts[0]?.time}, 마지막 날 ${out.date_counts.at(-1)?.time})`);
console.log(`날짜별 건수 합: ${dateSum} (리콜 시작일이 없는 기록은 빠지므로 전체보다 작을 수 있음)`);
console.log(`근본 원인 분류 수: ${out.root_causes.length}, 합: ${causeSum}`);
console.log('data/recalls.json 저장 완료');

// ---- 리콜 기록 전체 받기 (FDA는 한 번에 최대 1,000건) ----
const arr = v => Array.isArray(v) ? v : (v == null || v === '' ? [] : [v]);
const one = v => Array.isArray(v) ? (v[0] ?? null) : (v ?? null);
const seen = new Map();
for (let skip = 0; skip < totalCount; skip += 1000) {
  await new Promise(r => setTimeout(r, 600));
  const page = await get(`&limit=1000&skip=${skip}`);
  if (!Array.isArray(page?.results)) throw new Error(`기록 받기 실패 (skip=${skip})`);
  for (const r of page.results) {
    const o = r.openfda || {};
    seen.set(r.cfres_id ?? r.product_res_number, {
      id: r.product_res_number ?? null,
      event: r.res_event_number ?? null,
      date: r.event_date_initiated ?? null,
      k: arr(r.k_numbers),
      pma: arr(r.pma_numbers),
      other: r.other_submission_description ?? null,
      cls: one(o.device_class),
      device: one(o.device_name),
      code: r.product_code ?? null,
      cause: r.root_cause_description ?? null,
    });
  }
  console.log(`기록 받는 중: ${Math.min(skip + 1000, totalCount)} / ${totalCount} (지금까지 서로 다른 기록 ${seen.size}건)`);
}
const records = [...seen.values()];
if (records.length !== totalCount) {
  throw new Error(`받은 기록 수(${records.length})가 전체 건수(${totalCount})와 다릅니다. 저장하지 않았습니다.`);
}
await writeFile('data/records.json', JSON.stringify({ fetched_at: out.fetched_at, fda_last_updated: out.fda_last_updated, total: totalCount, records }) + '\n');
const has = f => records.filter(f).length;
console.log(`510(k) 번호 있음: ${has(r => r.k.length)}, PMA 번호 있음: ${has(r => r.pma.length)}, 둘 다 없음: ${has(r => !r.k.length && !r.pma.length)}`);
console.log(`기기 등급 있음: ${has(r => r.cls)}, 기기 이름 있음: ${has(r => r.device)}`);
console.log('data/records.json 저장 완료');
