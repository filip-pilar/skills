const MAX_RESPONSE_BYTES = 5_000_000;
const MAX_OUTPUT_CHARS = 1_000_000;
const SECRET_KEY = /(?:authorization|cookie|password|passwd|secret|credential|session|private.?key|access.?token|refresh.?token|api.?key|csrf|xsrf|signature|signed.?token)|^(?:token|nonce|ticket)$/i;
const SECRET_QUERY = /(?:^|[-_])(?:authorization|credential|secret|session|token|signature|sig|signed|private[-_]?key|api[-_]?key|access[-_]?key|key[-_]?pair[-_]?id|x[-_]?amz[-_](?:credential|signature|security[-_]?token)|code|nonce|ticket)(?:$|[-_])/i;
const SAFE_HEADERS = new Set(['cache-control', 'content-language', 'content-length', 'content-type', 'etag', 'last-modified', 'retry-after', 'x-ratelimit-limit', 'x-ratelimit-remaining', 'x-ratelimit-reset']);

function safeData(value, key = '', depth = 0, seen = new WeakSet()) {
  if (SECRET_KEY.test(key)) return '[REDACTED]';
  if (depth > 20) throw new RangeError();
  if (typeof value === 'string') {
    if (/(?:^|[-_])(?:url|uri|href|link|location)(?:$|[-_])/i.test(key)) {
      try {
        const absolute = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value);
        const url = new URL(value, 'http://wti.invalid');
        if (!['http:', 'https:'].includes(url.protocol)) return '[UNSAFE URL]';
        url.username = ''; url.password = ''; url.hash = '';
        for (const name of [...url.searchParams.keys()]) if (SECRET_QUERY.test(name)) url.searchParams.set(name, '[REDACTED]');
        value = absolute ? url.href : url.pathname + url.search;
      } catch { return '[INVALID URL]'; }
    }
    value = value.replace(/\bBearer\s+[A-Za-z0-9._~+\/-]+=*/gi, 'Bearer [REDACTED]')
      .replace(/([?&](?:authorization|credential|secret|session|token|signature|sig|private[-_]?key|api[-_]?key|access[-_]?key|key[-_]?pair[-_]?id|x[-_]?amz[-_](?:credential|signature|security[-_]?token)|nonce|ticket)=)[^&#\s"']+/gi, '$1[REDACTED]');
    if (value.length > MAX_OUTPUT_CHARS) throw new RangeError();
    return value;
  }
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return '[CIRCULAR]';
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      if (value.length > 5000) throw new RangeError();
      return value.map(item => safeData(item, '', depth + 1, seen));
    }
    const entries = Object.entries(value);
    if (entries.length > 5000) throw new RangeError();
    return Object.fromEntries(entries
      .filter(([name]) => !/headers$/i.test(key) || SAFE_HEADERS.has(name.toLowerCase()))
      .map(([name, item]) => [name, safeData(item, name, depth + 1, seen)]));
  } finally { seen.delete(value); }
}

function safeJson(value) {
  let text;
  try { text = JSON.stringify(safeData(value), null, 2); }
  catch (error) {
    if (error instanceof RangeError) return '{"truncated":true}';
    throw error;
  }
  if (text === undefined) throw new Error('No JSON result was returned.');
  if (text.length <= MAX_OUTPUT_CHARS) return text;
  return JSON.stringify({truncated: true, originalCharacters: text.length});
}

// For HTTP proofs, select only the domain fields needed by action() here.
function projectBody(stage, body) {
  return Array.isArray(body) ? {count: body.length} : null;
}

function projectResponse(stage, response, pageProjection = false) {
  const {ok, status, body} = response;
  if (typeof ok !== 'boolean' || !Number.isInteger(status)) throw new Error('Invalid response.');
  return {ok, status, body: ok ? (pageProjection ? body : projectBody(stage, body)) : null};
}

async function responseData(response) {
  const reader = response.body?.getReader();
  const chunks = [];
  let size = 0;
  if (reader) {
    try {
      for (;;) {
        const {done, value} = await reader.read();
        if (done) break;
        size += value.length;
        if (size > MAX_RESPONSE_BYTES) throw new Error('Response exceeded the size limit.');
        chunks.push(value);
      }
    } finally { await reader.cancel(); }
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  const text = new TextDecoder().decode(bytes);
  let body = text;
  try { body = text === '' ? null : JSON.parse(text); } catch {}
  return {ok: response.ok, status: response.status, url: response.url,
    headers: Object.fromEntries(response.headers.entries()), body};
}
