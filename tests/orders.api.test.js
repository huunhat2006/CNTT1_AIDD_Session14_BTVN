import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {after, before, test} from 'node:test';
import {fileURLToPath} from 'node:url';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));

function getFreePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.on('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const {port} = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

let tempDir;
let baseUrl;
let serverProcess;

before(async () => {
  tempDir = mkdtempSync(join(tmpdir(), 'laundry-test-'));
  const port = await getFreePort();
  baseUrl = `http://127.0.0.1:${port}`;
  serverProcess = spawn(process.execPath, ['server.js'], {
    cwd: projectRoot,
    env: {...process.env, PORT: String(port), DB_PATH: join(tempDir, 'test.db')},
    stdio: 'ignore',
  });

  const deadline = Date.now() + 10000;
  while (true) {
    try {
      const res = await fetch(`${baseUrl}/api/orders`);
      if (res.ok) break;
    } catch {
    }
    if (Date.now() > deadline) throw new Error('Server failed to start');
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
});

after(async () => {
  if (serverProcess && serverProcess.exitCode === null) {
    await new Promise((resolve) => {
      serverProcess.once('exit', resolve);
      serverProcess.kill();
    });
  }
  rmSync(tempDir, {recursive: true, force: true});
});

async function createOrder(payload) {
  const response = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify(payload),
  });
  return {status: response.status, body: await response.json()};
}

test('bug #7: 5kg wash_dry applies 10% discount and saves 90000', async () => {
  const result = await createOrder({
    customer: 'Chi Hanh Test',
    phone: '0909111222',
    service: 'wash_dry',
    weight: 5,
  });
  assert.equal(result.status, 201);
  assert.equal(result.body.total, 90000);
});

test('5kg boundary applies 10% discount to all services', async () => {
  const wash = await createOrder({customer: 'A', phone: '0909111223', service: 'wash', weight: 5});
  const iron = await createOrder({customer: 'B', phone: '0909111224', service: 'wash_iron', weight: 5});
  assert.equal(wash.status, 201);
  assert.equal(wash.body.total, 67500);
  assert.equal(iron.status, 201);
  assert.equal(iron.body.total, 135000);
});

test('orders below 5kg do not receive bulk discount', async () => {
  const res = await createOrder({customer: 'C', phone: '0909111225', service: 'wash_dry', weight: 4.9});
  assert.equal(res.status, 201);
  assert.equal(res.body.total, 98000);
  assert.equal(res.body.express, false);
});

test('express 3kg wash_dry charges 78000 and sets same-day pickup', async () => {
  const res = await createOrder({
    customer: 'Express 3kg',
    phone: '0909111226',
    service: 'wash_dry',
    weight: 3,
    express: true,
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.total, 78000);
  assert.equal(res.body.express, true);
  assert.equal(res.body.pickupDate, res.body.receivedDate);
});

test('express 5kg wash_dry applies discount then 30% surcharge to equal 117000', async () => {
  const res = await createOrder({
    customer: 'Express 5kg',
    phone: '0909111227',
    service: 'wash_dry',
    weight: 5,
    express: true,
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.total, 117000);
  assert.equal(res.body.express, true);
  assert.equal(res.body.pickupDate, res.body.receivedDate);
});

test('normal order defaults express to false and schedules pickup 2 days later', async () => {
  const res = await createOrder({
    customer: 'Normal Order',
    phone: '0909111228',
    service: 'wash',
    weight: 2,
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.express, false);
  const start = new Date(`${res.body.receivedDate}T00:00:00Z`);
  const end = new Date(`${res.body.pickupDate}T00:00:00Z`);
  const diffDays = Math.round((end - start) / 86400000);
  assert.equal(diffDays, 2);
});
