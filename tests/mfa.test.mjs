import { readFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";
import assert from "node:assert/strict";
import { test } from "node:test";
globalThis.crypto ??= webcrypto;
const source=await readFile(new URL("../src/mfa.js",import.meta.url),"utf8");
const m=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
test("RFC 6238 SHA-1 six-digit vectors",async()=>{
 const key=Buffer.from("12345678901234567890").toString("hex");
 for(const [time,code] of [[59,"287082"],[1111111109,"081804"],[1111111111,"050471"],[1234567890,"005924"],[2000000000,"279037"],[20000000000,"353130"]])assert.equal(await m.totp(key,Math.floor(time/30)),code);
});
test("base32 and configuration",()=>{assert.equal(m.base32(new TextEncoder().encode("foobar")),"MZXW6YTBOI");assert.equal(m.keyConfigured({STUDIO_MFA_KEY:"f".repeat(64)}),true);assert.equal(m.keyConfigured({STUDIO_MFA_KEY:"bad"}),false)});
test("schema must fail closed when configured",async()=>{
 const db={prepare(){throw Error("no such table: staff_mfa: SQLITE_ERROR")}};
 assert.equal((await m.mfaRow({NEWSROOM_DB:db},"a")).available,false);
 await assert.rejects(m.mfaRow({NEWSROOM_DB:db,STUDIO_MFA_KEY:"a".repeat(64)},"a"));
});
test("enrolled account cannot bypass when encryption secret missing",async()=>{
 const result=await m.verifyMfa({},"a",{secret_box:"x"},"123456");assert.equal(result.status,503);
});
test("missing or malformed code cannot authenticate",async()=>{
 const env={STUDIO_MFA_KEY:"a".repeat(64)};
 for(const code of [null,123456,"","a".repeat(41)])assert.equal((await m.verifyMfa(env,"a",{secret_box:"x"},code)).status,401);
});
