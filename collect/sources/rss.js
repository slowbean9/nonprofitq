import { XMLParser } from 'fast-xml-parser';
import { fetchText } from '../lib/http.js';
import { makeItem } from '../lib/schema.js';

const parser = new XMLParser({ ignoreAttributes: true, processEntities: true });

const NAMED = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', middot: '·', ndash: '–', mdash: '—',
};
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return NAMED[e.toLowerCase()] ?? m;
  });
// 이중 이스케이프(&amp;#x27;)까지 처리하기 위해 두 번 디코드
const clean = (s = '') => decode(decode(String(s).replace(/<[^>]*>/g, ' '))).replace(/\s+/g, ' ').trim();

// "2026-12-02 10:58:18"(KST) 같은 형식도 처리
function toIso(v) {
  const s = String(v ?? '').trim();
  const d = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s) ? new Date(s.replace(' ', 'T') + '+09:00') : new Date(s);
  return isNaN(d) ? new Date().toISOString() : d.toISOString();
}

async function readFeed({ url, source, category, tags = [], limit = 100 }) {
  const xml = await fetchText(url);
  const raw = parser.parse(xml)?.rss?.channel?.item ?? [];
  const list = Array.isArray(raw) ? raw : [raw];
  return list.slice(0, limit).map((it) =>
    makeItem({
      id: `${source}:${it.guid?.['#text'] ?? it.guid ?? it.link}`,
      title: clean(it.title),
      // 본문 복제 금지: 앞부분만 요약으로 사용 (schema에서 200자로 자름)
      summary: clean(it.description),
      url: String(it.link).trim(),
      source,
      category,
      publishedAt: toIso(it.pubDate),
      tags,
    }),
  );
}

export const thebutter = () =>
  readFeed({ url: 'https://cdn.thebutter.org/rss/gns_allArticle.xml', source: '더버터', category: 'news', tags: ['나눔', '비영리'] });

export const ablenews = () =>
  readFeed({ url: 'https://www.ablenews.co.kr/rss/allArticle.xml', source: '에이블뉴스', category: 'news', tags: ['장애인복지'] });

export const mohwPress = () =>
  readFeed({ url: 'https://www.mohw.go.kr/rss/board.es?mid=a10503000000&bid=0027', source: '보건복지부', category: 'news', tags: ['보도자료'] });

export const mohwNotice = () =>
  readFeed({ url: 'https://www.mohw.go.kr/rss/board.es?mid=a10501010000&bid=0003&cg_code=C01', source: '보건복지부', category: 'grant', tags: ['공고'] });
