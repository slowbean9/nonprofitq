// 모든 소스는 이 형태로 통일해서 반환한다.
export const CATEGORIES = ['welfare', 'grant', 'law', 'event', 'volunteer', 'news'];

/**
 * @typedef {Object} Item
 * @property {string} id        소스 내 고유 ID (source + ':' + 원본ID)
 * @property {string} title
 * @property {string} summary   짧은 요약 (뉴스는 본문 복제 금지, 앞부분만)
 * @property {string} url       원문/상세 링크
 * @property {string} source    출처 표시명 (예: 더버터, 복지로)
 * @property {string} category  CATEGORIES 중 하나
 * @property {string} publishedAt ISO 8601
 * @property {string|null} deadline ISO 8601 날짜 (없으면 null)
 * @property {string[]} tags
 */

export function makeItem(partial) {
  const item = {
    id: '', title: '', summary: '', url: '', source: '',
    category: 'news', publishedAt: new Date().toISOString(),
    deadline: null, tags: [], ...partial,
  };
  if (!item.id || !item.title || !item.url) throw new Error(`invalid item: ${JSON.stringify(partial).slice(0, 120)}`);
  if (!CATEGORIES.includes(item.category)) throw new Error(`invalid category: ${item.category}`);
  item.summary = item.summary.replace(/\s+/g, ' ').trim().slice(0, 200);
  return item;
}
