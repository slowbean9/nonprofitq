import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// 대상별 이슈량 집계용 키워드 (환경분석 노트와 동일한 기준)
export const TARGETS = [
  { name: '영유아', kw: ['영유아', '보육', '어린이집'] },
  { name: '아동', kw: ['아동', '어린이'] },
  { name: '청소년', kw: ['청소년'] },
  { name: '청년', kw: ['청년'] },
  { name: '중장년', kw: ['중장년', '신중년'] },
  { name: '노년', kw: ['노인', '어르신', '노년', '고령'] },
  { name: '임신·출산', kw: ['임신', '출산', '난임'] },
  { name: '장애인', kw: ['장애'] },
  { name: '다문화·탈북민', kw: ['다문화', '탈북'] },
  { name: '다자녀', kw: ['다자녀'] },
  { name: '한부모·조손', kw: ['한부모', '조손'] },
];

export type Item = { collector?: string; id: string; title: string; summary: string; url: string; source: string; category: string; publishedAt: string; tags: string[] };
export type Day = { date: string; p: number; n: number };
export type Week = {
  start: string; end: string; slug: string;
  partial: boolean;      // 수집이 주 중간에 시작됨
  inProgress: boolean;   // 아직 끝나지 않은 주
  policy: Item[]; news: Item[]; grants: Item[];
  daily: Day[];
  byTarget: { name: string; n: number }[];
  bySource: { name: string; n: number }[];
};

export const kst = (iso: string) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(0, 10);
export const addDays = (d: string, n: number) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const monday = (d: string) => addDays(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7));
export const md = (d: string) => d.slice(5).replace('-', '.');
export const isPolicy = (i: Item) => i.category === 'grant' || i.source === '보건복지부';

export function loadData() {
  return JSON.parse(readFileSync(resolve(process.cwd(), '../data/latest.json'), 'utf8')) as { date: string; items: Item[] };
}

export function buildWeeks(): Week[] {
  const data = loadData();
  const dated = data.items.filter((i) => i.category !== 'welfare');
  if (!dated.length) return [];
  const first = dated.map((i) => kst(i.publishedAt)).sort()[0];
  // 출처(수집기)마다 피드가 거슬러 올라가는 범위가 달라, 가장 늦게 시작한 출처 기준으로 "완전한 주"를 판단한다
  const firstBy = new Map<string, string>();
  for (const i of dated) {
    const key = i.collector ?? i.source, d = kst(i.publishedAt);
    if (!firstBy.has(key) || d < firstBy.get(key)!) firstBy.set(key, d);
  }
  const latestStart = [...firstBy.values()].sort().reverse()[0];
  const weeks: Week[] = [];
  for (let s = monday(first); s <= data.date; s = addDays(s, 7)) {
    const e = addDays(s, 6);
    const inRange = dated.filter((i) => { const d = kst(i.publishedAt); return d >= s && d <= e; });
    if (!inRange.length) continue;
    const byNew = (a: Item, b: Item) => b.publishedAt.localeCompare(a.publishedAt);
    const policy = inRange.filter(isPolicy).sort(byNew);
    const news = inRange.filter((i) => !isPolicy(i)).sort(byNew);
    const daily: Day[] = Array.from({ length: 7 }, (_, k) => {
      const date = addDays(s, k);
      return { date, p: policy.filter((i) => kst(i.publishedAt) === date).length, n: news.filter((i) => kst(i.publishedAt) === date).length };
    });
    const text = (i: Item) => `${i.title} ${i.summary}`;
    const byTarget = TARGETS.map((t) => ({ name: t.name, n: inRange.filter((i) => t.kw.some((k) => text(i).includes(k))).length }))
      .filter((t) => t.n > 0).sort((a, b) => b.n - a.n);
    const src = new Map<string, number>();
    inRange.forEach((i) => src.set(i.source, (src.get(i.source) ?? 0) + 1));
    weeks.push({
      start: s, end: e, slug: s,
      partial: s < latestStart, inProgress: e > data.date,
      policy, news, grants: policy.filter((i) => i.category === 'grant'),
      daily, byTarget,
      bySource: [...src.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n),
    });
  }
  return weeks.reverse(); // 최신 주가 앞
}

// 일별 누적 막대 SVG (정책 파랑 / 언론 주황). 서버에서 문자열로 만든다.
export function dailySvg(days: Day[]): string {
  const W = 760, H = 200, L = 30, R = 6, T = 8, B = 26, iw = W - L - R, ih = H - T - B;
  const max = Math.max(1, ...days.map((d) => d.p + d.n));
  const step = [1, 2, 5, 10, 20, 50, 100].find((s) => max / s <= 4) ?? 100;
  const top = Math.ceil(max / step) * step;
  const y = (v: number) => T + ih - (v / top) * ih;
  const slot = iw / days.length, bw = Math.min(24, slot - 6);
  const rt = (x: number, yy: number, w: number, h: number, r: number) => `M${x},${yy + h}V${yy + r}Q${x},${yy} ${x + r},${yy}H${x + w - r}Q${x + w},${yy} ${x + w},${yy + r}V${yy + h}Z`;
  const dow = ['월', '화', '수', '목', '금', '토', '일'];
  let g = '';
  for (let v = 0; v <= top; v += step) g += `<line class="${v === 0 ? 'ax' : 'gl'}" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  days.forEach((d, k) => {
    const x = L + slot * k + (slot - bw) / 2;
    const hp = (d.p / top) * ih, hn = (d.n / top) * ih;
    if (d.p) g += `<path d="${d.n ? `M${x},${y(d.p)}h${bw}v${hp}h-${bw}Z` : rt(x, y(d.p), bw, hp, 4)}" fill="var(--c1)"/>`;
    if (d.n) g += `<path d="${rt(x, y(d.p + d.n), bw, Math.max(hn - (d.p ? 2 : 0), 1), 4)}" fill="var(--c2)"/>`;
    g += `<rect class="hit" x="${L + slot * k}" y="${T}" width="${slot}" height="${ih}" tabindex="0" data-tip="${md(d.date)}(${dow[k]}) · 정책 ${d.p} · 언론 ${d.n}"/>`;
    g += `<text x="${L + slot * k + slot / 2}" y="${H - 8}" text-anchor="middle">${md(d.date)}(${dow[k]})</text>`;
  });
  return `<svg class="trend" viewBox="0 0 ${W} ${H}" role="img" aria-label="요일별 정책·제도 및 언론·현장 이슈 건수 막대 차트">${g}</svg>`;
}

export function summarySentence(w: Week, prev?: Week) {
  const diff = (a: number, b?: number) => (b === undefined ? '' : ` (전주 ${a - b >= 0 ? '+' : ''}${a - b})`);
  const usePrev = prev && !prev.partial && !w.partial ? prev : undefined;
  let s = `${md(w.start)}~${md(w.end)} 정책·제도 동향은 ${w.policy.length}건${diff(w.policy.length, usePrev?.policy.length)}, 언론·현장 이슈는 ${w.news.length}건${diff(w.news.length, usePrev?.news.length)}입니다.`;
  if (w.byTarget.length) s += ` 이슈가 가장 많이 언급된 대상은 ${w.byTarget.slice(0, 3).map((t) => `${t.name}(${t.n})`).join(', ')} 순입니다.`;
  return s;
}

export function weekMarkdown(w: Week, prev?: Week) {
  const L: string[] = [`# 주간 이슈 리포트 ${w.start} ~ ${w.end}`, '',
    `> ${summarySentence(w, prev)}`, '', '- 공개 데이터를 자동 수집한 자료입니다. 인용 전 원문을 확인하세요.'];
  if (w.partial) L.push('- 이 주는 수집 시작 이전 기간이 있어 일부만 포함합니다.');
  L.push('');
  const sec = (t: string, rows: Item[]) => { L.push(`## ${t} (${rows.length}건)`, ''); rows.length ? rows.forEach((i) => L.push(`- [${i.title}](${i.url}) — ${i.source}, ${kst(i.publishedAt)}`)) : L.push('- 해당 자료 없음'); L.push(''); };
  sec('정책·제도 동향', w.policy);
  sec('언론·현장 이슈', w.news);
  L.push('> 출처: 보건복지부, 더버터, 에이블뉴스');
  return L.join('\n');
}
