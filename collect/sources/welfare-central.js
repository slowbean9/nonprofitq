import { XMLParser } from 'fast-xml-parser';
import { fetchText, requireEnv } from '../lib/http.js';
import { makeItem } from '../lib/schema.js';

// 한국사회보장정보원 중앙부처복지서비스 (data.go.kr, 개발계정)
const BASE = 'https://apis.data.go.kr/B554287/NationalWelfareInformationsV001/NationalWelfarelistV001';
const PAGE_SIZE = 100;
const parser = new XMLParser({ ignoreAttributes: true, parseTagValue: false });

// Encoding 키(%XX 포함)는 그대로, Decoding 키는 인코딩해서 붙인다.
function keyParam(key) {
  return /%[0-9A-Fa-f]{2}/.test(key) ? key : encodeURIComponent(key);
}

const split = (s) => (s ? String(s).split(',').map((t) => t.trim()).filter(Boolean) : []);
const ymd = (s) => (/^\d{8}$/.test(s ?? '') ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T00:00:00+09:00` : null);

export async function run() {
  const key = keyParam(requireEnv('DATA_GO_KR_KEY'));
  const items = [];
  let total = Infinity;

  for (let page = 1; items.length < total && page <= 20; page++) {
    const xml = await fetchText(`${BASE}?serviceKey=${key}&callTbtNm=ROOT&pageNo=${page}&numOfRows=${PAGE_SIZE}&srchKeyCode=003`);
    const res = parser.parse(xml)?.wantedList;
    if (!res || String(res.resultCode) !== '0') throw new Error(`API 오류: ${res?.resultCode ?? '?'} ${res?.resultMessage ?? ''}`);
    total = Number(res.totalCount);
    const rows = [res.servList ?? []].flat();
    if (!rows.length) break;
    for (const r of rows) {
      items.push(
        makeItem({
          id: `복지로:${r.servId}`,
          title: r.servNm,
          summary: r.servDgst ?? '',
          url: r.servDtlLink,
          source: `복지로·${r.jurMnofNm ?? '중앙부처'}`,
          category: 'welfare',
          publishedAt: new Date(ymd(r.svcfrstRegTs) ?? Date.now()).toISOString(),
          tags: [...split(r.lifeArray), ...split(r.trgterIndvdlArray), ...split(r.intrsThemaArray)],
        }),
      );
    }
  }
  return items;
}
