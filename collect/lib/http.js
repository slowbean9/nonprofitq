// 키가 로그/에러 메시지에 노출되지 않도록 마스킹하는 fetch 래퍼.
export function mask(text) {
  let out = String(text);
  for (const name of ['DATA_GO_KR_KEY', 'LAW_GO_KR_OC']) {
    const v = process.env[name];
    if (v) out = out.split(v).join('***').split(encodeURIComponent(v)).join('***');
  }
  return out;
}

export function requireEnv(name) {
  const v = process.env[name]?.trim();
  if (!v) throw new Error(`${name} 가 .env 에 없습니다`);
  return v;
}

export async function fetchText(url, { timeoutMs = 20000 } = {}) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'nonprofitq-curation/0.1 (+personal project)' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } catch (e) {
    throw new Error(mask(`${e.message} (${url})`));
  }
}
