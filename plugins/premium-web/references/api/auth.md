# API Authentication and Authorization

API keys, JWT issuance, OAuth2 flows, and rate limiting for your backend.

---

## API Key Management

Best for B2B SaaS, developer-facing APIs, and server-to-server auth.

### Key generation and storage
```typescript
import { randomBytes, scrypt, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt);

// Generate a new API key
export async function generateApiKey(): Promise<{ key: string; hash: string }> {
  const rawKey = randomBytes(32).toString('hex'); // 64 char hex key
  const salt = randomBytes(16).toString('hex');
  const derived = await scryptAsync(rawKey, salt, 64) as Buffer;
  const hash = `${salt}:${derived.toString('hex')}`;
  return { key: `sk_live_${rawKey}`, hash };
}

// Verify an API key against stored hash
export async function verifyApiKey(rawKey: string, storedHash: string): Promise<boolean> {
  const [salt, hash] = storedHash.split(':');
  const derived = await scryptAsync(rawKey.replace('sk_live_', ''), salt, 64) as Buffer;
  return timingSafeEqual(Buffer.from(hash, 'hex'), derived);
}
```

### Storage schema
```sql
CREATE TABLE api_keys (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,             -- user-given label ("Production", "CI")
  key_hash    TEXT NOT NULL,             -- never store plaintext
  key_prefix  TEXT NOT NULL,             -- e.g., "sk_live_abc1" — shown in UI
  scopes      TEXT[] DEFAULT '{}',       -- ['read:data', 'write:data']
  last_used   TIMESTAMPTZ,
  expires_at  TIMESTAMPTZ,               -- NULL = never expires
  revoked_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE api_key_audit_log (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key_id     UUID REFERENCES api_keys(id),
  action     TEXT NOT NULL,              -- 'created', 'used', 'revoked'
  ip         TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Middleware
```typescript
// middleware/api-key-auth.ts
export async function apiKeyMiddleware(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Missing API key' }, { status: 401 });
  }

  const rawKey = authHeader.slice(7);
  const prefix = rawKey.slice(0, 12); // "sk_live_abc1"

  const apiKey = await db.apiKey.findFirst({
    where: { keyPrefix: prefix, revokedAt: null },
  });

  if (!apiKey || !(await verifyApiKey(rawKey, apiKey.keyHash))) {
    return NextResponse.json({ error: 'Invalid API key' }, { status: 401 });
  }

  if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
    return NextResponse.json({ error: 'API key expired' }, { status: 401 });
  }

  // Update last_used async (don't await)
  db.apiKey.update({ where: { id: apiKey.id }, data: { lastUsed: new Date() } });

  return NextResponse.next();
}
```

---

## JWT Issuance

Best for stateless auth, mobile clients, and microservices.

### RS256 (asymmetric — recommended for mobile)
```typescript
import * as jose from 'jose';

// Generate key pair (do once, store private key in env)
// openssl genrsa -out private.pem 2048
// openssl rsa -in private.pem -pubout -out public.pem

const privateKey = await jose.importPKCS8(process.env.JWT_PRIVATE_KEY!, 'RS256');
const publicKey = await jose.importSPKI(process.env.JWT_PUBLIC_KEY!, 'RS256');

// Issue access token
export async function issueTokens(userId: string, scopes: string[]) {
  const accessToken = await new jose.SignJWT({ sub: userId, scopes })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(privateKey);

  const refreshToken = await new jose.SignJWT({ sub: userId, type: 'refresh' })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(privateKey);

  return { accessToken, refreshToken };
}

// Verify token
export async function verifyToken(token: string) {
  const { payload } = await jose.jwtVerify(token, publicKey, {
    algorithms: ['RS256'],
  });
  return payload;
}
```

### Refresh token rotation
```typescript
// POST /api/auth/refresh
export async function POST(request: NextRequest) {
  const { refreshToken } = await request.json();

  const payload = await verifyToken(refreshToken).catch(() => null);
  if (!payload || payload['type'] !== 'refresh') {
    return NextResponse.json({ error: 'Invalid refresh token' }, { status: 401 });
  }

  // Check if refresh token is still valid in DB (rotation: invalidate old, issue new)
  const stored = await db.refreshToken.findUnique({ where: { token: refreshToken } });
  if (!stored || stored.revokedAt) {
    return NextResponse.json({ error: 'Refresh token revoked' }, { status: 401 });
  }

  // Rotate: revoke old, issue new pair
  await db.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
  const tokens = await issueTokens(payload.sub!, ['*']);
  await db.refreshToken.create({ data: { userId: payload.sub!, token: tokens.refreshToken } });

  return NextResponse.json(tokens);
}
```

---

## OAuth2 Flows

### Authorization Code + PKCE (for mobile apps)
Mobile apps use PKCE instead of a client secret (secrets can't be safely embedded in apps).

```typescript
// Step 1: App generates code_verifier and code_challenge
// code_verifier = random 43-128 char string
// code_challenge = BASE64URL(SHA256(code_verifier))

// Step 2: App redirects to authorization URL
const authUrl = new URL('https://your-api.com/oauth/authorize');
authUrl.searchParams.set('client_id', CLIENT_ID);
authUrl.searchParams.set('redirect_uri', 'myapp://oauth/callback');
authUrl.searchParams.set('response_type', 'code');
authUrl.searchParams.set('scope', 'read:profile write:data');
authUrl.searchParams.set('code_challenge', codeChallenge);
authUrl.searchParams.set('code_challenge_method', 'S256');

// Step 3: Server handles callback, exchanges code for tokens
// POST /oauth/token
// { grant_type: 'authorization_code', code, code_verifier, redirect_uri }
```

### Clerk as identity provider (recommended)
Clerk abstracts OAuth, JWT sessions, and refresh token management. Use Clerk for user auth, then issue your own API keys for programmatic access.

---

## Rate Limiting

Use `@upstash/ratelimit` for serverless-friendly rate limiting backed by Redis.

### Install
```bash
npm install @upstash/ratelimit @upstash/redis
```

### Middleware
```typescript
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(100, '1m'), // 100 requests per minute
  analytics: true,
  prefix: 'ratelimit',
});

export async function rateLimitMiddleware(request: NextRequest, identifier: string) {
  const { success, limit, reset, remaining } = await ratelimit.limit(identifier);

  const headers = {
    'X-RateLimit-Limit': limit.toString(),
    'X-RateLimit-Remaining': remaining.toString(),
    'X-RateLimit-Reset': new Date(reset).toISOString(),
  };

  if (!success) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429, headers });
  }

  return null; // continue
}
```

### Rate limit strategies
| Strategy | Use | Config |
|----------|-----|--------|
| **Sliding window** | General API endpoints | `Ratelimit.slidingWindow(100, '1m')` |
| **Token bucket** | Allow bursts | `Ratelimit.tokenBucket(10, '10s', 100)` |
| **Fixed window** | Simplest, cheaper | `Ratelimit.fixedWindow(100, '1m')` |

---

## CORS Configuration

```typescript
// middleware.ts (Next.js)
const ALLOWED_ORIGINS = [
  'https://yourapp.com',
  'https://app.yourapp.com',
  process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : '',
].filter(Boolean);

export function middleware(request: NextRequest) {
  const origin = request.headers.get('origin') ?? '';
  const isAllowed = ALLOWED_ORIGINS.includes(origin);

  if (request.method === 'OPTIONS') {
    return new NextResponse(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': isAllowed ? origin : '',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Max-Age': '86400',
      },
    });
  }

  const response = NextResponse.next();
  if (isAllowed) {
    response.headers.set('Access-Control-Allow-Origin', origin);
  }
  return response;
}
```
