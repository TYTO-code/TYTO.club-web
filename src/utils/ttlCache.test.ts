import { describe, expect, it, vi } from 'vitest';
import { createTtlCache } from './ttlCache';

describe('createTtlCache', () => {
  it('reuses the cached value while it is fresh', async () => {
    let clock = 0;
    const load = vi.fn().mockResolvedValue('a');
    const cache = createTtlCache(load, 1000, () => clock);

    expect(await cache.get()).toBe('a');
    clock = 999;
    expect(await cache.get()).toBe('a');
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('loads again once the value expires', async () => {
    let clock = 0;
    const load = vi.fn().mockResolvedValueOnce('a').mockResolvedValueOnce('b');
    const cache = createTtlCache(load, 1000, () => clock);

    await cache.get();
    clock = 1000;
    expect(await cache.get()).toBe('b');
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('shares one in-flight load between concurrent callers', async () => {
    const load = vi.fn().mockResolvedValue('a');
    const cache = createTtlCache(load, 1000, () => 0);

    const [first, second] = await Promise.all([cache.get(), cache.get()]);
    expect(first).toBe('a');
    expect(second).toBe('a');
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('does not cache a failure', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce('a');
    const cache = createTtlCache(load, 1000, () => 0);

    await expect(cache.get()).rejects.toThrow('offline');
    expect(await cache.get()).toBe('a');
  });

  it('invalidate forces the next call to load', async () => {
    const load = vi.fn().mockResolvedValueOnce('a').mockResolvedValueOnce('b');
    const cache = createTtlCache(load, 1000, () => 0);

    await cache.get();
    cache.invalidate();
    expect(await cache.get()).toBe('b');
  });
});
