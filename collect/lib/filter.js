// 큐레이션과 무관한 항목을 걸러내는 규칙. 여기만 고치면 수집·화면·주간 리포트에 모두 반영된다.
// 복지서비스(카탈로그)에는 적용하지 않는다.

// 1) 제목에 이런 표시가 있으면 제외 (채용 공고·부고·인사·광고 등)
export const EXCLUDE_TITLE = /\[(채용|부고|인사|광고|이벤트|알림)\]|별세|타계|부고/;

// 2) 보건복지부는 의료·건강·산업 공고가 많이 섞여 있어, 공익(복지·돌봄·나눔) 관련 단어가 있는 것만 남긴다.
//    더버터·에이블뉴스는 이미 분야 전문 매체라 이 규칙을 쓰지 않는다.
export const MOHW_INCLUDE = new RegExp([
  '복지', '장애', '돌봄', '아동', '청소년', '청년', '노인', '어르신', '기부', '나눔', '사회서비스', '봉사',
  '저출', '출산', '임신', '보육', '양육', '기초생활', '취약', '빈곤', '요양', '자살', '정신건강', '한부모',
  '다문화', '사회적경제', '자활', '생계', '주거', '위기가구', '사회보장', '고독', '은둔', '학대', '입양',
  '후견', '그냥드림', '푸드', '피해자', '서민', '성폭력', '성희롱', '사회공헌', '자선', '모금',
].join('|'));

export function filterItems(items) {
  const kept = [], dropped = [];
  for (const i of items) {
    if (i.category === 'welfare') { kept.push(i); continue; }
    // 기관명(보건복지부·복지부)의 "복지"가 키워드로 잡히지 않도록 먼저 제거
    const text = `${i.title} ${i.summary}`.replace(/보건복지부|복지부|한국사회보장정보원|복지로/g, ' ');
    if (EXCLUDE_TITLE.test(i.title)) dropped.push({ title: i.title, source: i.source, reason: '부고·채용·광고 등' });
    else if (i.source === '보건복지부' && !MOHW_INCLUDE.test(text)) dropped.push({ title: i.title, source: i.source, reason: '공익 무관(의료·산업 등)' });
    else kept.push(i);
  }
  return { kept, dropped };
}
