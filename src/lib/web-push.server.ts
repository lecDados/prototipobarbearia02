// RFC 8291 (aes128gcm) and RFC 8292 (VAPID), using only Web Crypto/fetch.
export type VapidConfig = { publicKey: string; privateKey: string; subject: string };
export type InscricaoPush = { endpoint: string; p256dh: string; auth: string };

const encoder = new TextEncoder();
export const bytesBase64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), c => c.charCodeAt(0));
export const base64Bytes = (b: Uint8Array) => btoa(Array.from(b, c => String.fromCharCode(c)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export function juntar(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const result = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let offset = 0;
  for (const p of parts) { result.set(p, offset); offset += p.length; }
  return result;
}
const buffer = (b: Uint8Array) => new Uint8Array(b).buffer;

async function hkdf(secret: Uint8Array, salt: Uint8Array, info: Uint8Array, length: number) {
  const key = await crypto.subtle.importKey("raw", buffer(secret), "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: buffer(salt), info: buffer(info) }, key, length * 8));
}

export async function criptografarPush(sub: InscricaoPush, payload: string) {
  const receiver = bytesBase64(sub.p256dh);
  const auth = bytesBase64(sub.auth);
  if (receiver.length !== 65 || receiver[0] !== 4 || auth.length !== 16) throw new Error("Inscrição de avisos inválida.");
  const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const sender = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const receiverKey = await crypto.subtle.importKey("raw", buffer(receiver), { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: receiverKey }, pair.privateKey, 256));
  const ikm = await hkdf(shared, auth, juntar(encoder.encode("WebPush: info\0"), receiver, sender), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(ikm, salt, encoder.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(ikm, salt, encoder.encode("Content-Encoding: nonce\0"), 12);
  const plain = juntar(encoder.encode(payload), new Uint8Array([2]));
  if (plain.length + 16 > 3993) throw new Error("Aviso muito longo.");
  const key = await crypto.subtle.importKey("raw", buffer(cek), "AES-GCM", false, ["encrypt"]);
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: buffer(nonce) }, key, buffer(plain)));
  const header = new Uint8Array(5);
  new DataView(header.buffer).setUint32(0, 4096);
  header[4] = sender.length;
  return juntar(salt, header, sender, encrypted);
}

export async function autorizacaoVapid(endpoint: string, config: VapidConfig) {
  const pub = bytesBase64(config.publicKey);
  const priv = bytesBase64(config.privateKey);
  if (pub.length !== 65 || pub[0] !== 4 || priv.length !== 32) throw new Error("Chaves VAPID inválidas no servidor.");
  if (!/^(mailto:|https:\/\/)/.test(config.subject)) throw new Error("VAPID_SUBJECT inválido no servidor.");
  const key = await crypto.subtle.importKey("jwk", {
    kty: "EC", crv: "P-256", x: base64Bytes(pub.slice(1, 33)), y: base64Bytes(pub.slice(33)), d: base64Bytes(priv),
  }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = base64Bytes(encoder.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = base64Bytes(encoder.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 3600, sub: config.subject })));
  const input = `${head}.${claims}`;
  const signature = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, encoder.encode(input)));
  return `vapid t=${input}.${base64Bytes(signature)}, k=${config.publicKey}`;
}

export function validarServidorPush(endpoint: string) {
  const url = new URL(endpoint);
  const host = url.hostname.toLowerCase();
  const permitido = host === "fcm.googleapis.com" || host === "updates.push.services.mozilla.com" ||
    host === "web.push.apple.com" || host.endsWith(".push.apple.com") || host.endsWith(".notify.windows.com");
  if (url.protocol !== "https:" || url.username || url.password || url.port || !permitido) throw new Error("Servidor de push não permitido.");
}

export async function enviarWebPush(sub: InscricaoPush, payload: string, config: VapidConfig, request: typeof fetch = fetch) {
  validarServidorPush(sub.endpoint);
  const [body, authorization] = await Promise.all([criptografarPush(sub, payload), autorizacaoVapid(sub.endpoint, config)]);
  const response = await request(sub.endpoint, {
    method: "POST", redirect: "manual", signal: AbortSignal.timeout(8000),
    headers: { Authorization: authorization, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "300", Urgency: "high" },
    body: body.buffer,
  });
  // Do not return provider bodies: they may echo subscription credentials.
  return { enviado: response.ok, status: response.status };
}