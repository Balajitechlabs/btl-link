import type { Env, StoredLink } from '../types';

/** Serialized AES-256-GCM encrypted link destination payload stored in Redis. */
export interface EncryptedPayload {
  v: 2;
  alg: 'AES-256-GCM+PBKDF2-SHA256' | 'AES-256-GCM+HKDF-SHA256';
  iter?: number;
  salt: string;
  iv: string;
  ciphertext: string;
}

export const PBKDF2_ITERATIONS = 25_000;
const MAX_ALLOWED_ITERATIONS = 100_000;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function encryptWithKey(
  key: CryptoKey,
  slug: string,
  url: string,
): Promise<{ iv: string; ciphertext: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: encoder.encode(`btl:v2:${slug}`) },
    key,
    encoder.encode(url),
  );
  return { iv: toBase64Url(iv), ciphertext: toBase64Url(new Uint8Array(encrypted)) };
}

async function decryptWithKey(
  key: CryptoKey,
  slug: string,
  ivB64: string,
  ciphertextB64: string,
): Promise<string | null> {
  try {
    const iv = fromBase64Url(ivB64);
    const ciphertext = fromBase64Url(ciphertextB64);
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: encoder.encode(`btl:v2:${slug}`) },
      key,
      ciphertext,
    );
    return decoder.decode(decrypted);
  } catch {
    return null;
  }
}

async function derivePasscodeAesKey(
  passcode: string,
  slug: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  usage: ('encrypt' | 'decrypt')[],
): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(`${slug}:${passcode}`),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    usage,
  );
}

async function deriveMasterAesKey(
  masterSecret: string,
  slug: string,
  salt: Uint8Array<ArrayBuffer>,
  usage: ('encrypt' | 'decrypt')[],
): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(masterSecret),
    'HKDF',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      salt,
      info: encoder.encode(`btl:at-rest:v2:${slug}`),
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    usage,
  );
}

/**
 * Encrypts a destination URL using PBKDF2-HMAC-SHA256 + AES-256-GCM bound to the slug's AAD.
 * Zero plaintext destination URL is stored in Redis.
 */
export async function encryptUrlWithPasscode(
  url: string,
  passcode: string,
  slug: string,
): Promise<EncryptedPayload> {
  const salt = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const key = await derivePasscodeAesKey(passcode, slug, salt, PBKDF2_ITERATIONS, ['encrypt']);
  const { iv, ciphertext } = await encryptWithKey(key, slug, url);
  return {
    v: 2,
    alg: 'AES-256-GCM+PBKDF2-SHA256',
    iter: PBKDF2_ITERATIONS,
    salt: toBase64Url(salt),
    iv,
    ciphertext,
  };
}

/** Decrypts a passcode-protected destination URL (`null` on wrong PIN or tampered data). */
export async function decryptUrlWithPasscode(
  payload: EncryptedPayload,
  passcode: string,
  slug: string,
): Promise<string | null> {
  if (payload.alg !== 'AES-256-GCM+PBKDF2-SHA256' || !passcode) return null;
  const iterations = Math.min(
    MAX_ALLOWED_ITERATIONS,
    Math.max(1000, payload.iter ?? PBKDF2_ITERATIONS),
  );
  try {
    const salt = fromBase64Url(payload.salt);
    const key = await derivePasscodeAesKey(passcode, slug, salt, iterations, ['decrypt']);
    return await decryptWithKey(key, slug, payload.iv, payload.ciphertext);
  } catch {
    return null;
  }
}

/** Encrypts a non-passcode URL at rest using HKDF-SHA256 + AES-256-GCM (`DATA_ENCRYPTION_KEY`). */
export async function encryptUrlWithMasterKey(
  url: string,
  masterSecret: string,
  slug: string,
): Promise<EncryptedPayload> {
  const salt = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const key = await deriveMasterAesKey(masterSecret, slug, salt, ['encrypt']);
  const { iv, ciphertext } = await encryptWithKey(key, slug, url);
  return {
    v: 2,
    alg: 'AES-256-GCM+HKDF-SHA256',
    salt: toBase64Url(salt),
    iv,
    ciphertext,
  };
}

/** Decrypts a master-key encrypted destination URL (`DATA_ENCRYPTION_KEY`). */
export async function decryptUrlWithMasterKey(
  payload: EncryptedPayload,
  masterSecret: string,
  slug: string,
): Promise<string | null> {
  if (payload.alg !== 'AES-256-GCM+HKDF-SHA256' || !masterSecret) return null;
  try {
    const salt = fromBase64Url(payload.salt);
    const key = await deriveMasterAesKey(masterSecret, slug, salt, ['decrypt']);
    return await decryptWithKey(key, slug, payload.iv, payload.ciphertext);
  } catch {
    return null;
  }
}

/** Returns true whether a stored link uses v2 AES-GCM passcode encryption or legacy v1 SHA-256. */
export function isLinkPasscodeProtected(data: StoredLink): boolean {
  return Boolean(data.encrypted?.alg === 'AES-256-GCM+PBKDF2-SHA256' || data.passcodeHash);
}

/** Resolves a non-passcode link's destination URL (decrypting master-key ciphertext if encrypted). */
export async function resolveNonPasscodeUrl(
  data: StoredLink,
  env: Partial<Env> | undefined,
  slug: string,
): Promise<string | null> {
  if (data.encrypted?.alg === 'AES-256-GCM+HKDF-SHA256') {
    const masterKey = env?.DATA_ENCRYPTION_KEY?.trim() ?? '';
    return decryptUrlWithMasterKey(data.encrypted, masterKey, slug);
  }
  return data.url || null;
}
