import dns from 'node:dns';

/**
 * PLAYWRIGHT_HOST_MAP: `host=target[,host=target...]`, for example
 * `verifierplus.org=d-abc.execute-api.us-east-1.amazonaws.com`.
 *
 * Connects to `target` whenever a test asks for `host`, while the URL, the
 * `Host` header and the TLS server name stay `host`. That tests the real
 * certificate and host name mapping before public DNS points at them.
 *
 * Two clients need it: Chromium, through `--host-resolver-rules`, and
 * Playwright's request client (the `request` fixture), which runs in Node and
 * ignores Chromium's flags. The request client looks up each host with
 * `dns.promises.lookup` when it connects, so `installNodeHostMap` replaces that
 * function in the process. The Lambda group checks it was used, since a later
 * Playwright could look names up another way.
 */

export type HostMap = ReadonlyMap<string, string>;

const NAME = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/;
const LOOKUPS = Symbol.for('verifier-plus.hostMap.lookups');

/** Parses the setting. Unset or empty is an empty map; a malformed entry throws. */
export function parseHostMap(value: string | undefined): HostMap {
  const map = new Map<string, string>();
  for (const entry of (value ?? '').split(',').map(e => e.trim()).filter(Boolean)) {
    const [host, target, ...rest] = entry.split('=').map(part => part.trim().toLowerCase());
    if (rest.length || !host || !target || !NAME.test(host) || !NAME.test(target)) {
      throw new Error(`PLAYWRIGHT_HOST_MAP: "${entry}" is not host=target (host names only, no ports)`);
    }
    map.set(host, target);
  }
  return map;
}

/** Chromium's launch flag for the map. */
export function chromiumHostRules(map: HostMap): string {
  return `--host-resolver-rules=${[...map].map(([host, target]) => `MAP ${host} ${target}`).join(',')}`;
}

type Lookup = typeof dns.promises.lookup;
type MappedLookup = Lookup & { [LOOKUPS]: Map<string, number> };

/** Sends Node's lookups of each mapped host to its target. Does nothing for an empty map. */
export function installNodeHostMap(map: HostMap): void {
  if (map.size === 0 || LOOKUPS in dns.promises.lookup) {
    return;
  }
  const lookup = dns.promises.lookup;
  const counts = new Map<string, number>();
  const mapped = ((hostname: string, options?: unknown) => {
    const host = hostname.toLowerCase();
    const target = map.get(host);
    if (target) {
      counts.set(host, (counts.get(host) ?? 0) + 1);
    }
    return (lookup as (h: string, o?: unknown) => ReturnType<Lookup>)(target ?? hostname, options);
  }) as MappedLookup;
  mapped[LOOKUPS] = counts;
  dns.promises.lookup = mapped;
}

/**
 * How many times Node looked up `host` through the map in this process, or
 * undefined when the map is not installed.
 */
export function mappedLookups(host: string): number | undefined {
  const lookup = dns.promises.lookup as Partial<MappedLookup>;
  return lookup[LOOKUPS]?.get(host.toLowerCase()) ?? (lookup[LOOKUPS] ? 0 : undefined);
}
