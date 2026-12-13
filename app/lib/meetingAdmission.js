const endpoint = '/api/live/rooms';
const encode = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const decode = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0));
const curve = { name: 'ECDSA', namedCurve: 'P-256' };
const signature = { name: 'ECDSA', hash: 'SHA-256' };
const proofBytes = (host, guest, challenge) => new TextEncoder().encode(JSON.stringify(['mufa-admission-v1', host, guest, challenge]));

export function roomPost(body) {
  return fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', keepalive: body.action === 'stop', signal: AbortSignal.timeout(12000) });
}

export async function newHostKey() {
  const keys = await crypto.subtle.generateKey(curve, false, ['sign', 'verify']);
  return { signingKey: keys.privateKey, verifier: encode(await crypto.subtle.exportKey('raw', keys.publicKey)) };
}
export async function signAdmission(key, host, guest, challenge) {
  return encode(await crypto.subtle.sign(signature, key, proofBytes(host, guest, challenge)));
}
export async function verifyAdmission(verifier, proof, host, guest, challenge) {
  try {
    if (typeof proof !== 'string' || proof.length !== 88) return false;
    const key = await crypto.subtle.importKey('raw', decode(verifier), curve, false, ['verify']);
    return await crypto.subtle.verify(signature, key, decode(proof), proofBytes(host, guest, challenge));
  } catch { return false; }
}
