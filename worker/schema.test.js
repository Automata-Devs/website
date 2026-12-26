import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ready } from './schema.ts';

test('a failed ready() is tried again by the next request, and a good one only once', async () => {
  let calls = 0, fail = true;
  const DB = { prepare: (sql) => sql, batch: async () => { calls++; if (fail) throw new Error('cancelled'); } };
  await assert.rejects(ready({ DB }));
  fail = false;
  await ready({ DB });
  await ready({ DB: { raw: DB, prepare: DB.prepare, batch: DB.batch } });
  assert.equal(calls, 2);
});
