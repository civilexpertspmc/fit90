// Runs the sync against a small stand-in for Drive and Sheets (not the real Google services).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, newPlan } from '../lib/data.js';

const files = new Map();
const sheetTitles = new Set(['Sheet1']);
let written = null;

globalThis.sessionStorage = {
  getItem: () => JSON.stringify({ value: 't', expires: Date.now() + 3600000 }), setItem() {}, removeItem() {},
};
globalThis.fetch = async (address, options = {}) => {
  const url = new URL(address);
  const method = options.method ?? 'GET';
  const reply = (body) => new Response(body instanceof Blob || typeof body === 'string' ? body : JSON.stringify(body));
  if (url.host === 'sheets.googleapis.com') {
    if (method === 'GET') return reply({ sheets: [...sheetTitles].map((title) => ({ properties: { title } })) });
    const body = JSON.parse(options.body);
    for (const r of body.requests ?? []) sheetTitles.add(r.addSheet.properties.title);
    if (body.data) written = body;
    return reply({});
  }
  if (url.pathname.endsWith('/about')) return reply({ user: { permissionId: 'me' } });
  const id = /files\/([^/]+)$/.exec(url.pathname)?.[1];
  if (url.pathname.startsWith('/upload/')) {
    files.get(id).content = options.body;
    return reply({});
  }
  if (id && method === 'PATCH') {
    Object.assign(files.get(id), JSON.parse(options.body));
    return reply({});
  }
  if (id) return reply(files.get(id).content);
  if (method === 'POST') {
    const made = `f${files.size + 1}`;
    files.set(made, JSON.parse(options.body));
    return reply({ id: made });
  }
  const tag = /value='([^']+)'/.exec(url.searchParams.get('q'))[1];
  return reply({ files: [...files].filter(([, f]) => f.appProperties.fit90 === tag && !f.trashed).map(([i]) => ({ id: i })) });
};

const store = (blobs) => ({
  get: async (id) => blobs.get(id), set: async (id, b) => { blobs.set(id, b); }, remove: async (id) => { blobs.delete(id); },
});

test('data goes to Drive and the sheet, comes back on a new phone, and deletes carry over', async () => {
  const { sync } = await import('../lib/google.js');
  const values = {
    name: 'A', age: 30, sex: 'male', height: 175, weight: 75, goal: 'fitness', experience: 'beginner', activity: 'light',
    daysPerWeek: 4, equipment: 'gym', diet: 'veg', budget: 250, wakeTime: '06:30', sleepTime: '22:30', workoutTime: '18:00',
  };
  const first = newPlan(emptyState(), values, '2026-01-05', 1);
  first.photos = [{ id: '1', date: '2026-01-05', kind: 'full' }];

  const one = await sync(first, store(new Map([['1', new Blob(['picture'])]])));
  assert.equal(one.state.account, 'me');
  assert.ok(one.state.photos[0].driveId);
  assert.equal(written.valueInputOption, 'RAW');
  assert.ok(sheetTitles.has('Check-ins'));

  const blobs = new Map();
  const two = await sync(emptyState(), store(blobs));
  assert.equal(two.state.profile.weight, 75);
  assert.equal(await blobs.get('1').text(), 'picture');
  // Nothing is created twice.
  assert.equal(files.size, 4);

  two.state.photos[0].deleted = true;
  await sync(two.state, store(blobs));
  assert.equal(files.get(one.state.photos[0].driveId).trashed, true);
  assert.equal(blobs.size, 0);

  await assert.rejects(sync({ ...emptyState(), account: 'someone-else' }, store(new Map())), /different Google account/);
});
