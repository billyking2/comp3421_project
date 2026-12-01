import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import dotenv from 'dotenv';
import type { Express } from 'express';
import { Pool } from 'pg';

dotenv.config();

const databaseUrl = process.env.TEST_DATABASE_URL;
if (!databaseUrl) {
  test(
    'HTTP auth, cart and checkout APIs persist data in PostgreSQL \n',
    { skip: 'Set TEST_DATABASE_URL to run API/database integration tests.' },
    () => {},
  );
} else {
  registerIntegrationTests(databaseUrl);
}

function registerIntegrationTests(databaseUrl: string): void {
  const testDatabase = new URL(databaseUrl);
  if (testDatabase.protocol !== 'postgres:' && testDatabase.protocol !== 'postgresql:') {
    throw new Error('TEST_DATABASE_URL must use the postgres:// or postgresql:// scheme.');
  }
  const databaseName = decodeURIComponent(testDatabase.pathname.slice(1));
  if (!databaseName.toLowerCase().endsWith('_test')) {
    throw new Error(
      'Refusing to run integration tests: TEST_DATABASE_URL must target a database ending in _test.',
    );
  }

  const schemaName = `integration_test_${randomUUID().replace(/-/g, '')}`;
  const adminPool = new Pool({ connectionString: databaseUrl });
  const fixturePool = new Pool({
    connectionString: databaseUrl,
    options: `-c search_path=${schemaName}`,
  });

  let appPool: Pool | undefined;
  let server: ReturnType<Express['listen']> | undefined;
  let baseUrl: string;
  let schemaCreated = false;

  before(async () => {
    await adminPool.query(`CREATE SCHEMA "${schemaName}"`);
    schemaCreated = true;

    const schemaSql = await readFile(
      new URL('../../../database/schema.sql', import.meta.url),
      'utf8',
    );
    const seedSql = await readFile(new URL('../../../database/seed.sql', import.meta.url), 'utf8');
    await fixturePool.query(schemaSql);
    await fixturePool.query(seedSql);

    process.env.DB_USER = decodeURIComponent(testDatabase.username);
    process.env.DB_HOST = testDatabase.hostname;
    process.env.DB_NAME = databaseName;
    process.env.DB_PASSWORD = decodeURIComponent(testDatabase.password);
    process.env.DB_PORT = testDatabase.port || '5432';
    process.env.DB_SCHEMA = schemaName;
    process.env.JWT_SECRET = 'integration-test-secret-only';
    process.env.CLIENT_URL = 'http://localhost:5173';
    process.env.COOKIE_SECURE = 'false';

    const [{ default: app }, { default: pool }] = await Promise.all([
      import('../app.ts'),
      import('../config/db.ts'),
    ]);
    appPool = pool;

    const runningServer = app.listen(0, '127.0.0.1');
    server = runningServer;
    await once(runningServer, 'listening');
    const address = runningServer.address();
    assert.ok(address && typeof address !== 'string');
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    try {
      const runningServer = server;
      if (runningServer?.listening) {
        await new Promise<void>((resolve, reject) => {
          runningServer.close((error) => (error ? reject(error) : resolve()));
        });
      }
      await appPool?.end();
      await fixturePool.end();
      if (schemaCreated) {
        await adminPool.query(`DROP SCHEMA "${schemaName}" CASCADE`);
      }
    } finally {
      await adminPool.end();
    }
  });

  test('HTTP auth, cart and checkout APIs persist data in PostgreSQL', async () => {
    const healthResponse = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthResponse.status, 200);

    const unauthenticatedCart = await fetch(`${baseUrl}/api/cart`);
    assert.equal(unauthenticatedCart.status, 401);

    const username = `integration-${randomUUID()}`;
    const password = 'integration-test-password';
    const signupResponse = await postJson('/api/auth/signUp', {
      username,
      email: `${username}@example.com`,
      password,
    });
    assert.equal(signupResponse.status, 201);

    const registeredUser = await fixturePool.query<{
      user_id: number;
      role: string;
      password_hash: string;
    }>('SELECT user_id, role, password_hash FROM users WHERE username = $1', [username]);
    assert.equal(registeredUser.rowCount, 1);
    assert.equal(registeredUser.rows[0].role, 'customer');
    assert.notEqual(registeredUser.rows[0].password_hash, password);

    const signinResponse = await postJson('/api/auth/signIn', {
      username: `${username}@example.com`,
      password,
    });
    assert.equal(signinResponse.status, 200);
    const setCookie = signinResponse.headers.get('set-cookie');
    assert.ok(setCookie);
    assert.ok(setCookie.startsWith('token='));
    const cookie = setCookie.split(';', 1)[0];

    const authResponse = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { cookie },
    });
    assert.equal(authResponse.status, 200);
    const authBody = await authResponse.json();
    assert.equal(authBody.authenticated, true);
    assert.equal(authBody.username, username);

    const bookResult = await fixturePool.query<{ price: string; stock_quantity: number }>(
      'SELECT price, stock_quantity FROM books WHERE book_id = 1',
    );
    assert.equal(bookResult.rowCount, 1);
    const stockBefore = bookResult.rows[0].stock_quantity;

    const addToCartResponse = await postJson('/api/cart/items', { bookId: 1 }, cookie);
    assert.equal(addToCartResponse.status, 201);

    const cartResponse = await fetch(`${baseUrl}/api/cart`, {
      headers: { cookie },
    });
    assert.equal(cartResponse.status, 200);
    const cart = await cartResponse.json();
    assert.equal(cart.length, 1);
    assert.equal(cart[0].book_id, 1);
    assert.equal(cart[0].quantity, 1);

    const checkoutResponse = await postJson(
      '/api/checkout',
      { paymentChoice: 'order_only' },
      cookie,
    );
    assert.equal(checkoutResponse.status, 201);
    const checkout = await checkoutResponse.json();
    assert.equal(checkout.payment_status, 'not paid');
    assert.equal(checkout.total_amount, Number(bookResult.rows[0].price));

    const orderResult = await fixturePool.query<{
      user_id: number;
      payment_status: string;
    }>('SELECT user_id, payment_status FROM orders WHERE order_id = $1', [checkout.order_id]);
    assert.equal(orderResult.rowCount, 1);
    assert.equal(orderResult.rows[0].user_id, registeredUser.rows[0].user_id);
    assert.equal(orderResult.rows[0].payment_status, 'not paid');

    const stockAfter = await fixturePool.query<{ stock_quantity: number }>(
      'SELECT stock_quantity FROM books WHERE book_id = 1',
    );
    assert.equal(stockAfter.rows[0].stock_quantity, stockBefore - 1);

    const remainingCartItems = await fixturePool.query(
      'SELECT 1 FROM cart_items WHERE user_id = $1',
      [registeredUser.rows[0].user_id],
    );
    assert.equal(remainingCartItems.rowCount, 0);

    const myOrdersResponse = await fetch(`${baseUrl}/api/get/myOrders`, {
      headers: { cookie },
    });
    assert.equal(myOrdersResponse.status, 200);
    const myOrders = await myOrdersResponse.json();
    assert.ok(myOrders.some((order: { order_id: number }) => order.order_id === checkout.order_id));
  });

  async function postJson(path: string, body: unknown, cookie?: string): Promise<Response> {
    const headers: Record<string, string> = {
      'content-type': 'application/json',
    };
    if (cookie) headers.cookie = cookie;

    return fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
  }
}
