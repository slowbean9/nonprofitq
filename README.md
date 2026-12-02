# nonprofitq

공익(사회복지·공모사업·법률·행사·봉사) 정보 큐레이션.
공식 API와 뉴스 RSS를 매일 수집해 `data/*.json`으로 저장하고, 정적 사이트로 보여준다.

## 구조
```
collect/        수집기 (Node, 의존성 최소)
  lib/          schema(공통 항목), http(키 마스킹 fetch)
  sources/      소스별 모듈 + 등록부(index.js)
data/           날짜별 결과 (YYYY-MM-DD.json, latest.json)
docs/           API 활용가이드 등 참고문서
web/            (예정) 정적 사이트
```

## 시작
```
copy .env.example .env     # 키 입력 (.env 는 git 제외)
npm install
npm run collect
```

## 원칙
- 키는 서버/배치에서만 사용, 프론트에 노출하지 않는다. 로그는 `mask()`로 마스킹.
- 뉴스는 제목·링크·짧은 요약만 저장, 항상 출처 표시.
- 소스 하나가 실패해도 나머지는 계속 진행한다.
