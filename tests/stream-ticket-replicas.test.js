import test from 'node:test';
import assert from 'node:assert/strict';

// 14.0.0 · Εισιτήριο ροής: υπογεγραμμένο (δουλεύει σε κάθε replica), εφάπαξ, δεν γίνεται κανονική σύνδεση.
test('14.0.0 · εισιτήριο ροής: εφάπαξ, μόνο typ=stream, λήγει', async () => {
  process.env.DATABASE_URL ||= 'postgres://test:test@127.0.0.1:5432/deal_of_temptation_test';
  process.env.JWT_SECRET ||= 'test-only-secret-for-isolated-session-tests';
  const { issueStreamTicket, consumeStreamTicket } = await import('../server/auth.js');
  const jwt = (await import('jsonwebtoken')).default;
  const t = issueStreamTicket('user-1');
  assert.equal(consumeStreamTicket(t), 'user-1');
  assert.equal(consumeStreamTicket(t), null, 'δεύτερη χρήση απορρίπτεται');
  assert.equal(consumeStreamTicket(jwt.sign({ sub: 'user-1' }, process.env.JWT_SECRET)), null, 'κανονικό token δεν περνά ως εισιτήριο');
  assert.equal(consumeStreamTicket('garbage'), null);
  const expired = jwt.sign({ sub: 'u', typ: 'stream' }, process.env.JWT_SECRET, { expiresIn: -10, jwtid: 'x1' });
  assert.equal(consumeStreamTicket(expired), null);
});
