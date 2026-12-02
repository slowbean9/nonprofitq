// 소스 등록부. 각 소스는 { name, needs?, replace?, run(): Promise<Item[]> } 형태.
// needs: 이 환경변수가 없으면 건너뜀.
// replace: true 면 성공 시 이전 항목을 전부 교체(카탈로그형). 아니면 누적(피드형).
import * as rss from './rss.js';
import * as welfare from './welfare-central.js';

export const sources = [
  { name: 'rss-thebutter', run: rss.thebutter },
  { name: 'rss-ablenews', run: rss.ablenews },
  { name: 'rss-mohw-press', run: rss.mohwPress },
  { name: 'rss-mohw-notice', run: rss.mohwNotice },
  { name: 'welfare-central', needs: 'DATA_GO_KR_KEY', replace: true, run: welfare.run },
];
