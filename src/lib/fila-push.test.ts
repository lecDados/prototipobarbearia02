import { describe, it, expect } from "vitest";
import { mensagemFila, inscricaoVencida } from "./fila-push";
import { criptografarPush, autorizacaoVapid, enviarWebPush, validarServidorPush, base64Bytes, bytesBase64, juntar } from "./web-push.server";

const encoder = new TextEncoder();
const buffer = (b: Uint8Array) => new Uint8Array(b).buffer;
async function fixture() {
  const receiver = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const vapid = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const pub = new Uint8Array(await crypto.subtle.exportKey("raw", receiver.publicKey));
  const jwk = await crypto.subtle.exportKey("jwk", vapid.privateKey);
  if (!jwk.d) throw new Error("Test key missing");
  const auth = crypto.getRandomValues(new Uint8Array(16));
  return {
    receiver, pub, auth, vapid,
    sub: { endpoint: "https://fcm.googleapis.com/fcm/send/test", p256dh: base64Bytes(pub), auth: base64Bytes(auth) },
    config: { publicKey: base64Bytes(new Uint8Array(await crypto.subtle.exportKey("raw", vapid.publicKey))), privateKey: jwk.d, subject: "mailto:teste@example.com" },
  };
}

describe("avisos da fila", () => {
  it("Atender avisa o próximo com o texto pedido", () => {
    expect(mensagemFila("proximo", "Black Studio", "black")).toEqual({ title: "Você é o próximo!", body: "Vá se encaminhando para a Black Studio. Sua vez está chegando.", url: "/fila/black" });
  });
  it("Concluir avisa que é a vez com o texto pedido", () => {
    expect(mensagemFila("vez", "Black Studio", "black")).toEqual({ title: "É a sua vez!", body: "Pode vir! A Black Studio já pode te atender.", url: "/fila/black" });
  });
  it("remove apenas inscrições HTTP 404 ou 410", () => {
    expect([201, 400, 401, 403, 404, 410, 429, 500].filter(inscricaoVencida)).toEqual([404, 410]);
  });
  it("o cliente decifra o aes128gcm com sua chave privada e auth", async () => {
    const f = await fixture();
    const payload = JSON.stringify(mensagemFila("vez", "Black Studio", "black"));
    const body = await criptografarPush(f.sub, payload);
    expect(new DataView(body.buffer).getUint32(16)).toBe(4096);
    expect(body[20]).toBe(65);
    const sender = await crypto.subtle.importKey("raw", buffer(body.slice(21, 86)), { name: "ECDH", namedCurve: "P-256" }, false, []);
    const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: sender }, f.receiver.privateKey, 256));
    async function derive(secret: Uint8Array, salt: Uint8Array, info: Uint8Array, bits: number) {
      const k = await crypto.subtle.importKey("raw", buffer(secret), "HKDF", false, ["deriveBits"]);
      return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: buffer(salt), info: buffer(info) }, k, bits));
    }
    const ikm = await derive(shared, f.auth, juntar(encoder.encode("WebPush: info\0"), f.pub, body.slice(21, 86)), 256);
    const cek = await derive(ikm, body.slice(0, 16), encoder.encode("Content-Encoding: aes128gcm\0"), 128);
    const nonce = await derive(ikm, body.slice(0, 16), encoder.encode("Content-Encoding: nonce\0"), 96);
    const key = await crypto.subtle.importKey("raw", buffer(cek), "AES-GCM", false, ["decrypt"]);
    const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: buffer(nonce) }, key, buffer(body.slice(86))));
    expect(plain[plain.length - 1]).toBe(2);
    expect(new TextDecoder().decode(plain.slice(0, -1))).toBe(payload);
  });
  it("assina VAPID ES256 verificável para a origem do servidor de push", async () => {
    const f = await fixture();
    const authorization = await autorizacaoVapid(f.sub.endpoint, f.config);
    const token = authorization.split("t=")[1]?.split(",")[0];
    if (!token) throw new Error("Token missing");
    const [head, claims, signature] = token.split(".");
    if (!head || !claims || !signature) throw new Error("Token incomplete");
    expect(JSON.parse(new TextDecoder().decode(bytesBase64(claims)))).toMatchObject({ aud: "https://fcm.googleapis.com", sub: "mailto:teste@example.com" });
    expect(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, f.vapid.publicKey, buffer(bytesBase64(signature)), encoder.encode(`${head}.${claims}`))).toBe(true);
  });
  it("preserva status HTTP e envia os cabeçalhos de Web Push", async () => {
    const f = await fixture();
    for (const status of [201, 404, 410, 403, 429]) {
      const request: typeof fetch = async (_input, init) => {
        const headers = new Headers(init?.headers);
        expect(headers.get("Content-Encoding")).toBe("aes128gcm");
        expect(headers.get("Authorization")).toMatch(/^vapid t=/);
        expect(headers.get("Urgency")).toBe("high");
        expect(init?.redirect).toBe("manual");
        return new Response(null, { status });
      };
      expect(await enviarWebPush(f.sub, "{}", f.config, request)).toEqual({ enviado: status === 201, status });
    }
  });
  it("não permite endpoints arbitrários, locais ou redirecionáveis", () => {
    for (const endpoint of ["http://fcm.googleapis.com/test", "https://127.0.0.1/test", "https://example.com", "https://fcm.googleapis.com.evil.com", "https://user:pass@fcm.googleapis.com/test"]) {
      expect(() => validarServidorPush(endpoint)).toThrow();
    }
    expect(() => validarServidorPush("https://web.push.apple.com/test")).not.toThrow();
  });
});