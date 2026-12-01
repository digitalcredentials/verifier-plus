import { afterEach, describe, expect, it, vi } from 'vitest';

import { createAppContext } from '@/lib/context/app-context';
import { runInContext } from '@/lib/context/context-store';
import { createTestAppContext } from '@/lib/context/testing';
import { MemoryCredentialStore } from '@/lib/credentialStore/memory-store';

import { GET } from './route';

const sha = '0123456789abcdef0123456789abcdef01234567';

/** What Lambda and the deployment's template set on the function. */
const onLambda = { AWS_LAMBDA_FUNCTION_NAME: 'verifier-plus', BUILD_REPO: 'verifier-plus', BUILD_SHA: sha };

describe('GET /health/ready', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is ready with the memory store', async () => {
    const res = await runInContext(createTestAppContext(), () => GET());

    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(await res.json()).toEqual({
      status: 'ready',
      build: { repo: null, sha: null },
      problems: [],
      components: { credentialStore: { status: 'UP', durationMs: expect.any(Number) } },
    });
  });

  it('is not ready naming CREDENTIAL_STORE when it is unset', async () => {
    const res = await runInContext(await createAppContext({ EXCHANGES: 'off' }), () => GET());

    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      status: 'not-ready',
      build: { repo: null, sha: null },
      problems: ['CREDENTIAL_STORE is not set; set it to memory, mongodb or dynamodb'],
      components: { credentialStore: { status: 'DOWN', durationMs: 0, error: 'not configured' } },
    });
  });

  it('is not ready naming the missing settings of the chosen store', async () => {
    const res = await runInContext(await createAppContext({ EXCHANGES: 'off', CREDENTIAL_STORE: 'dynamodb' }), () => GET());

    expect(res.status).toBe(503);
    expect((await res.json()).problems).toEqual([
      'CREDENTIAL_STORE is dynamodb, so set CREDENTIAL_TABLE',
      'CREDENTIAL_STORE is dynamodb, so set AWS_REGION',
    ]);
  });

  it('is not ready when ping fails', async () => {
    const credentialStore = MemoryCredentialStore();
    vi.spyOn(credentialStore, 'ping').mockRejectedValue(new Error('connection refused'));

    const res = await runInContext(createTestAppContext({ credentialStore }), () => GET());

    expect(res.status).toBe(503);
    expect((await res.json()).components.credentialStore).toMatchObject({ status: 'DOWN', error: 'connection refused' });
  });

  it('is not ready when ping takes longer than 2 seconds', async () => {
    vi.useFakeTimers();
    const credentialStore = MemoryCredentialStore();
    vi.spyOn(credentialStore, 'ping').mockReturnValue(new Promise(() => {}));

    const pending = runInContext(createTestAppContext({ credentialStore }), () => GET());
    await vi.advanceTimersByTimeAsync(2000);
    const res = await pending;

    expect(res.status).toBe(503);
    expect((await res.json()).components.credentialStore).toEqual({
      status: 'DOWN',
      durationMs: 2000,
      error: 'timeout after 2000 ms',
    });
  });

  it('is not ready when any setting has a problem, even with a working store', async () => {
    const res = await runInContext(
      await createAppContext({ EXCHANGES: 'off', CREDENTIAL_STORE: 'memory', CREDENTIAL_TTL_DAYS: 'forever' }),
      () => GET(),
    );

    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({
      status: 'not-ready',
      problems: ["CREDENTIAL_TTL_DAYS must be a positive whole number of days; it is 'forever'"],
      components: { credentialStore: { status: 'UP' } },
    });
  });

  it('is not ready naming EXCHANGES when it is unset', async () => {
    const res = await runInContext(await createAppContext({ CREDENTIAL_STORE: 'memory' }), () => GET());

    expect(res.status).toBe(503);
    expect((await res.json()).problems).toEqual(['EXCHANGES is not set; set it to on or off']);
  });

  it('is not ready naming the refusal of EXCHANGES=on on Lambda', async () => {
    const res = await runInContext(
      await createAppContext({ CREDENTIAL_STORE: 'memory', EXCHANGES: 'on', ...onLambda }),
      () => GET(),
    );

    expect(res.status).toBe(503);
    expect((await res.json()).problems).toEqual([
      'EXCHANGES=on is not supported on Lambda: request exchanges are kept in process memory, ' +
        'which Lambda does not share between instances. transaction-service is the planned home.',
    ]);
  });

  it('reports the build it is running', async () => {
    const res = await runInContext(await createAppContext({ CREDENTIAL_STORE: 'memory', EXCHANGES: 'off', ...onLambda }), () =>
      GET(),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: 'ready', build: { repo: 'verifier-plus', sha } });
  });

  it('is not ready naming BUILD_SHA when it is missing on Lambda', async () => {
    const { BUILD_SHA: _, ...env } = { CREDENTIAL_STORE: 'memory', EXCHANGES: 'off', ...onLambda };
    const res = await runInContext(await createAppContext(env), () => GET());

    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({
      status: 'not-ready',
      build: { repo: 'verifier-plus', sha: null },
      problems: ['BUILD_SHA is not set; on Lambda the template sets it to the commit deployed'],
    });
  });
});
