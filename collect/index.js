// 사용법: npm run collect                    (전체)
//         npm run collect:only -- rss-mohw-press   (특정 소스만)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { sources } from './sources/index.js';
import { mask } from './lib/http.js';
import { filterItems } from './lib/filter.js';

const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const targets = sources.filter((s) => !only || s.name === only);
const KEEP_DAYS = 90; // 피드형 항목 보관 기간 (카탈로그형 welfare 는 항상 최신 목록 유지)

const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // KST

// 이전 결과 불러오기 (누적용)
let prev = [];
try { prev = JSON.parse(await readFile('data/latest.json', 'utf8')).items ?? []; } catch { /* 첫 실행 */ }

const fresh = [];
const replaced = new Set(); // 성공한 replace 소스
const report = [];

for (const s of targets) {
  if (s.needs && !process.env[s.needs]) { report.push({ source: s.name, status: 'skipped', reason: `${s.needs} 없음` }); continue; }
  try {
    const got = (await s.run()).map((i) => ({ ...i, collector: s.name }));
    fresh.push(...got);
    if (s.replace) replaced.add(s.name);
    report.push({ source: s.name, status: 'ok', count: got.length });
  } catch (e) {
    report.push({ source: s.name, status: 'error', reason: mask(e.message) });
  }
}

// 병합: 교체형 소스의 이전 항목은 버리고, 나머지는 누적 (새 항목이 같은 id 를 덮어씀)
const cutoff = Date.now() - KEEP_DAYS * 86400e3;
const kept = prev.filter((i) => !replaced.has(i.collector) && (i.category === 'welfare' || Date.parse(i.publishedAt) >= cutoff));
const all = [...new Map([...kept, ...fresh].map((i) => [i.id, i])).values()]
  .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

// 무관한 항목(부고·채용·의료 공고 등) 제거. 이전에 누적된 항목에도 적용된다.
const { kept: merged, dropped } = filterItems(all);

const counts = merged.reduce((m, i) => ((m[i.category] = (m[i.category] ?? 0) + 1), m), {});

await mkdir('data', { recursive: true });
const out = JSON.stringify({ date: today, generatedAt: new Date().toISOString(), report, counts, filtered: dropped.length, items: merged }, null, 2);
await writeFile(`data/${today}.json`, out); // 로컬 참고용 (git 제외)
// 저장소에 커밋되는 파일은 용량을 줄이기 위해 압축 형태로 저장
await writeFile('data/latest.json', JSON.stringify(JSON.parse(out)));
console.table(report);
console.log(`총 ${merged.length}건`, counts, `→ data/${today}.json`);
console.log(`제외 ${dropped.length}건`);
for (const d of dropped) console.log(`  - [${d.reason}] ${d.source} | ${d.title}`);
