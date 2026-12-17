'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');

let server; let base;
const json = { 'content-type': 'application/json' };
const PASS = 'Str0ngPassword!';

before(async () => {
  server = createApp({ jwtSecret: 'x'.repeat(40), requireHttps: false }).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function register(email) {
  return fetch(`${base}/api/v1/accounts`, { method: 'POST', headers: json, body: JSON.stringify({ email, name: 'n', password: PASS }) });
}
async function login(email, password = PASS) {
  return fetch(`${base}/api/v1/sessions`, { method: 'POST', headers: json, body: JSON.stringify({ email, password }) });
}

test('refuse un secret JWT faible', () => {
  assert.throws(() => createApp({ jwtSecret: 'short' }));
});

test('mot de passe faible rejeté', async () => {
  const r = await fetch(`${base}/api/v1/accounts`, { method: 'POST', headers: json, body: JSON.stringify({ email: 'a@b.co', name: 'n', password: 'abc' }) });
  assert.strictEqual(r.status, 400);
});

test('inscription, connexion, hash jamais exposé', async () => {
  const r = await register('alice@example.com');
  assert.strictEqual(r.status, 201);
  const body = await r.json();
  assert.strictEqual(body.passwordHash, undefined);
  assert.strictEqual((await login('alice@example.com', 'WrongPassword1')).status, 401);
  assert.strictEqual((await login('alice@example.com')).status, 200);
});

test('IDOR bloqué entre utilisateurs', async () => {
  await register('bob@example.com');
  await register('eve@example.com');
  const tBob = (await (await login('bob@example.com')).json()).token;
  const tEve = (await (await login('eve@example.com')).json()).token;
  const n = await (await fetch(`${base}/api/v1/notes`, { method: 'POST', headers: { ...json, authorization: `Bearer ${tBob}` }, body: JSON.stringify({ text: 'secret' }) })).json();
  assert.strictEqual((await fetch(`${base}/api/v1/notes/${n.id}`, { headers: { authorization: `Bearer ${tBob}` } })).status, 200);
  assert.strictEqual((await fetch(`${base}/api/v1/notes/${n.id}`, { headers: { authorization: `Bearer ${tEve}` } })).status, 404);
});

test('jeton alg=none refusé', async () => {
  const forged = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from('{"sub":"x"}').toString('base64url')}.`;
  assert.strictEqual((await fetch(`${base}/api/v1/me`, { headers: { authorization: `Bearer ${forged}` } })).status, 401);
});
