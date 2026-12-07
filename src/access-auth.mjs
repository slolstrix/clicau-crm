// Autenticação do CRM online via Cloudflare Access.
// O Access é a primeira barreira; esta validação é a segunda e impede que
// cabeçalhos forjados ou rotas de preview exponham dados, busca ou Asaas.
let jwksCache = { url: '', expires: 0, keys: [] };

const clean = (value, max = 500) => String(value ?? '').trim().slice(0, max);

function base64UrlBytes(value) {
  const normalized = String(value).replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

function decodeJsonPart(value) {
  return JSON.parse(new TextDecoder().decode(base64UrlBytes(value)));
}

function tokenFromRequest(request) {
  const header = clean(request.headers.get('cf-access-jwt-assertion'), 8192);
  if (header) return header;
  const cookie = request.headers.get('cookie') || '';
  for (const part of cookie.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === 'CF_Authorization') return clean(decodeURIComponent(rest.join('=')), 8192);
  }
  return '';
}

async function loadJwks(teamDomain, fetchImpl) {
  const url = teamDomain + '/cdn-cgi/access/certs';
  if (jwksCache.url === url && jwksCache.expires > Date.now() && jwksCache.keys.length) {
    return jwksCache.keys;
  }
  const response = await fetchImpl(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('JWKS indisponível');
  const data = await response.json();
  const keys = Array.isArray(data.keys) ? data.keys : [];
  if (!keys.length) throw new Error('JWKS vazio');
  jwksCache = { url, expires: Date.now() + 3600000, keys };
  return keys;
}

export async function authenticatedUser(request, env = {}, fetchImpl = fetch) {
  if (env.CRM_CLOUD !== '1' && env.CRM_LOCAL_PREVIEW === '1') {
    const localUserId = clean(request.headers.get('oai-authenticated-user-id'), 200);
    if (!localUserId) return null;
    return {
      userId: localUserId,
      email: null,
      mode: 'local-server',
    };
  }

  const teamDomain = clean(env.ACCESS_TEAM_DOMAIN, 300).replace(/\/$/, '');
  const audience = clean(env.ACCESS_AUD, 300);
  const allowedEmail = clean(env.ACCESS_ALLOWED_EMAIL, 320).toLowerCase();
  const token = tokenFromRequest(request);
  if (!teamDomain || !audience || !allowedEmail || !token) return null;

  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const header = decodeJsonPart(parts[0]);
    const payload = decodeJsonPart(parts[1]);
    if (header.alg !== 'RS256' || !header.kid) return null;
    const now = Math.floor(Date.now() / 1000);
    const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (payload.iss !== teamDomain || !audiences.includes(audience)) return null;
    if (!Number.isFinite(payload.exp) || payload.exp <= now) return null;
    if (Number.isFinite(payload.nbf) && payload.nbf > now + 60) return null;
    const email = clean(payload.email, 320).toLowerCase();
    if (!email || email !== allowedEmail) return null;

    const keys = await loadJwks(teamDomain, fetchImpl);
    const jwk = keys.find(key => key.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      base64UrlBytes(parts[2]),
      new TextEncoder().encode(parts[0] + '.' + parts[1]),
    );
    if (!valid) return null;
    return { userId: 'owner', email, mode: 'cloud' };
  } catch {
    return null;
  }
}
