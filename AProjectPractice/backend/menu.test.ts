import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { categories, type Drink, type OrderReceipt } from '../shared/contracts.ts';
import { findMenu, menu } from './menu.ts';
import { server } from './server.ts';

describe('findMenu unit tests', () => {
  it('returns all 6 drinks with valid contract fields when query and category are empty', () => {
    const validCategories = new Set(categories.map((category) => category.id));
    const items = findMenu();

    assert.equal(items.length, 6);
    assert.deepEqual(items, menu);
    for (const item of items) {
      assert.equal(typeof item.id, 'string');
      assert.ok(item.id.length > 0);
      assert.equal(typeof item.name, 'string');
      assert.ok(validCategories.has(item.category));
      assert.equal(Number.isInteger(item.price), true);
      assert.ok(item.price > 0);
    }
  });

  it('matches accented Vietnamese queries case-insensitively and ignores extra spaces', () => {
    const result = findMenu('  TRÀ   ĐÀO  ');
    assert.deepEqual(
      result.map((item) => item.id),
      ['peach-tea']
    );
  });

  it('supports unaccented Vietnamese search for UI search UX', () => {
    assert.deepEqual(
      findMenu('tra dao').map((item) => item.id),
      ['peach-tea']
    );
    assert.deepEqual(
      findMenu('ca phe').map((item) => item.id),
      ['iced-milk-coffee', 'iced-black-coffee']
    );
    assert.deepEqual(
      findMenu('da xay').map((item) => item.id),
      ['matcha-frappe', 'cocoa-frost']
    );
  });

  it('keeps accented queries precise without false positives from stripped accents', () => {
    assert.deepEqual(
      findMenu('đá').map((item) => item.id),
      ['iced-milk-coffee', 'iced-black-coffee', 'matcha-frappe', 'cocoa-frost']
    );
  });

  it('filters by category, trims whitespace, and treats empty or "all" as all categories', () => {
    assert.deepEqual(
      findMenu('', 'tra').map((item) => item.id),
      ['peach-tea', 'lychee-tea']
    );
    assert.deepEqual(
      findMenu('', '  CA-PHE  ').map((item) => item.id),
      ['iced-milk-coffee', 'iced-black-coffee']
    );
    assert.equal(findMenu('', 'all').length, 6);
    assert.equal(findMenu('', '  ALL  ').length, 6);
    assert.deepEqual(findMenu('', 'sinh-to'), []);
  });

  it('combines query and category conditions together', () => {
    assert.deepEqual(
      findMenu('dao', 'tra').map((item) => item.id),
      ['peach-tea']
    );
    assert.deepEqual(findMenu('dao', 'ca-phe'), []);
  });
});

describe('HTTP API integration tests', () => {
  let baseUrl = '';

  before(async () => {
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it('GET /api/menu returns all 6 items with CORS headers', async () => {
    const response = await fetch(`${baseUrl}/api/menu`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /application\/json/);
    assert.equal(response.headers.get('access-control-allow-origin'), '*');

    const body = (await response.json()) as { items: Drink[] };
    assert.equal(body.items.length, 6);
  });

  it('GET /api/menu supports q (accented/unaccented), category, combined filters, and empty results', async () => {
    const accentedRes = await fetch(`${baseUrl}/api/menu?q=${encodeURIComponent('TRÀ ĐÀO')}`);
    assert.equal(accentedRes.status, 200);
    const accentedBody = (await accentedRes.json()) as { items: Drink[] };
    assert.deepEqual(
      accentedBody.items.map((item) => item.id),
      ['peach-tea']
    );

    const unaccentedRes = await fetch(`${baseUrl}/api/menu?q=tra%20dao`);
    assert.equal(unaccentedRes.status, 200);
    const unaccentedBody = (await unaccentedRes.json()) as { items: Drink[] };
    assert.deepEqual(
      unaccentedBody.items.map((item) => item.id),
      ['peach-tea']
    );

    const categoryRes = await fetch(`${baseUrl}/api/menu?category=da-xay`);
    assert.equal(categoryRes.status, 200);
    const categoryBody = (await categoryRes.json()) as { items: Drink[] };
    assert.deepEqual(
      categoryBody.items.map((item) => item.id),
      ['matcha-frappe', 'cocoa-frost']
    );

    const allCategoryRes = await fetch(`${baseUrl}/api/menu?category=all`);
    assert.equal(allCategoryRes.status, 200);
    const allCategoryBody = (await allCategoryRes.json()) as { items: Drink[] };
    assert.equal(allCategoryBody.items.length, 6);

    const combinedRes = await fetch(`${baseUrl}/api/menu?q=matcha&category=da-xay`);
    assert.equal(combinedRes.status, 200);
    const combinedBody = (await combinedRes.json()) as { items: Drink[] };
    assert.deepEqual(
      combinedBody.items.map((item) => item.id),
      ['matcha-frappe']
    );

    const emptyRes = await fetch(`${baseUrl}/api/menu?q=khongtontai`);
    assert.equal(emptyRes.status, 200);
    const emptyBody = (await emptyRes.json()) as { items: Drink[] };
    assert.deepEqual(emptyBody, { items: [] });

    const resetRes = await fetch(`${baseUrl}/api/menu?q=&category=`);
    assert.equal(resetRes.status, 200);
    const resetBody = (await resetRes.json()) as { items: Drink[] };
    assert.equal(resetBody.items.length, 6);
  });

  it('handles OPTIONS preflight and rejects non-GET methods on /api/menu with 405', async () => {
    const optionsMenuRes = await fetch(`${baseUrl}/api/menu`, { method: 'OPTIONS' });
    assert.equal(optionsMenuRes.status, 204);
    assert.equal(optionsMenuRes.headers.get('access-control-allow-origin'), '*');
    assert.match(optionsMenuRes.headers.get('access-control-allow-methods') ?? '', /GET/);

    const optionsOrdersRes = await fetch(`${baseUrl}/api/orders`, { method: 'OPTIONS' });
    assert.equal(optionsOrdersRes.status, 204);
    assert.equal(optionsOrdersRes.headers.get('access-control-allow-origin'), '*');
    assert.match(optionsOrdersRes.headers.get('access-control-allow-methods') ?? '', /POST/);

    const postRes = await fetch(`${baseUrl}/api/menu`, { method: 'POST' });
    assert.equal(postRes.status, 405);
    assert.match(postRes.headers.get('allow') ?? '', /GET/);
    const errorBody = (await postRes.json()) as { error: string };
    assert.equal(typeof errorBody.error, 'string');
  });

  it('preserves POST /api/orders and passes the shared acceptance flow (search peach tea -> order 1 cup)', async () => {
    const menuRes = await fetch(`${baseUrl}/api/menu?q=${encodeURIComponent('trà đào')}`);
    assert.equal(menuRes.status, 200);
    const menuBody = (await menuRes.json()) as { items: Drink[] };
    assert.equal(menuBody.items.length, 1);

    const peachTea = menuBody.items[0];
    const orderRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ items: [{ itemId: peachTea.id, quantity: 1 }] }),
    });
    assert.equal(orderRes.status, 201);
    const receipt = (await orderRes.json()) as OrderReceipt;
    assert.equal(receipt.orderId, 'ORD-001');
    assert.equal(receipt.total, 30000);

    const invalidOrderRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ items: [] }),
    });
    assert.equal(invalidOrderRes.status, 400);
  });

  it('returns 404 for unknown endpoints', async () => {
    const res = await fetch(`${baseUrl}/api/unknown`);
    assert.equal(res.status, 404);
  });
});
