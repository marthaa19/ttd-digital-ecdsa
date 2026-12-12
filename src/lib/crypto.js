// crypto.js - inti kriptografi: SHA-256 + ECDSA (P-256) memakai Web Crypto API

const CURVE = 'P-256';
const KEY_ALG = { name: 'ECDSA', namedCurve: CURVE };
const SIGN_ALG = { name: 'ECDSA', hash: 'SHA-256' };

// ---------- Helper konversi ----------
export function bufToHex(buf) {
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function hexToBuf(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return bytes.buffer;
}

export function bufToBase64(buf) {
  let s = '';
  new Uint8Array(buf).forEach(b => (s += String.fromCharCode(b)));
  return btoa(s);
}

// ---------- 1. Key Pair Generator ----------
export async function generateKeyPair() {
  const kp = await crypto.subtle.generateKey(KEY_ALG, true, ['sign', 'verify']);
  const privateJwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  const publicJwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
  return { privateJwk, publicJwk };
}

// ---------- 2. Hash SHA-256 ----------
export async function sha256Hex(arrayBuffer) {
  return bufToHex(await crypto.subtle.digest('SHA-256', arrayBuffer));
}

// ---------- 3. Signing (sisi Alice) ----------
export async function signDocument(fileBuffer, fileName, privateJwk, publicJwk) {
  const privateKey = await crypto.subtle.importKey('jwk', privateJwk, KEY_ALG, false, ['sign']);

  const sig = new Uint8Array(await crypto.subtle.sign(SIGN_ALG, privateKey, fileBuffer));

  // Hasil = r || s (masing-masing 32 byte untuk P-256)
  const r = bufToHex(sig.slice(0, 32));
  const s = bufToHex(sig.slice(32, 64));

  return {
    version: 1,
    algorithm: 'ECDSA',
    curve: CURVE,
    hash: 'SHA-256',
    fileName,
    documentHash: await sha256Hex(fileBuffer),
    signature: { r, s },
    timestamp: new Date().toISOString(),
    publicKey: publicJwk,
  };
}

// ---------- 4. Verification (sisi Bob) ----------
export async function verifyDocument(fileBuffer, sigFile, publicJwk) {
  const computedHash = await sha256Hex(fileBuffer); // e'
  const hashMatches = computedHash === sigFile.documentHash;

  let valid = false;
  try {
    const publicKey = await crypto.subtle.importKey('jwk', publicJwk, KEY_ALG, false, ['verify']);
    const sigBytes = new Uint8Array(64);
    sigBytes.set(new Uint8Array(hexToBuf(sigFile.signature.r)), 0);
    sigBytes.set(new Uint8Array(hexToBuf(sigFile.signature.s)), 32);
    valid = await crypto.subtle.verify(SIGN_ALG, publicKey, sigBytes, fileBuffer);
  } catch (e) {
    valid = false;
  }

  return { valid, computedHash, signedHash: sigFile.documentHash, hashMatches };
}