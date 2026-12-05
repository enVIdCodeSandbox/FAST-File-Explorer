import dns from "node:dns";
import net from "node:net";

interface DnsCacheEntry {
  ips: string[];
  expiresAt: number;
}

const g = globalThis as typeof globalThis & { __fastDnsCache?: Map<string, DnsCacheEntry> };
if (!g.__fastDnsCache) {
  g.__fastDnsCache = new Map();
}
const dnsCache = g.__fastDnsCache;

const fallbackResolver = new dns.promises.Resolver({ timeout: 2500 });
fallbackResolver.setServers(["1.1.1.1", "8.8.8.8"]);

async function resolveIpv4Fast(hostname: string): Promise<string[]> {
  if (net.isIPv4(hostname)) return [hostname];
  const cached = dnsCache.get(hostname);
  if (cached && cached.expiresAt > Date.now()) return cached.ips;

  const ips = await Promise.any([
    dns.promises.lookup(hostname, { family: 4, all: true }).then((rows) => {
      const list = rows.map((r) => r.address);
      if (list.length === 0) throw new Error("Empty system DNS result");
      return list;
    }),
    fallbackResolver.resolve4(hostname).then((list) => {
      if (list.length === 0) throw new Error("Empty fallback DNS result");
      return list;
    }),
  ]);

  dnsCache.set(hostname, { ips, expiresAt: Date.now() + 300_000 });
  return ips;
}

type LookupCallback = (
  err: NodeJS.ErrnoException | null,
  address: string | dns.LookupAddress[],
  family?: number
) => void;

/**
 * Races system DNS against c-ares public DNS (1.1.1.1 / 8.8.8.8) so hosts with
 * stalled primary DNS or IPv6 getaddrinfo delays resolve in milliseconds instead of 15s+.
 */
export function fastLookup(
  hostname: string,
  options: dns.LookupOptions | LookupCallback,
  callback?: LookupCallback
): void {
  const opts: dns.LookupOptions = typeof options === "function" ? {} : options;
  const cb: LookupCallback = typeof options === "function" ? options : callback!;

  resolveIpv4Fast(hostname).then(
    (ips) => {
      if (opts.all) {
        cb(
          null,
          ips.map((address) => ({ address, family: 4 }))
        );
      } else {
        cb(null, ips[0], 4);
      }
    },
    (err) => {
      cb(err as NodeJS.ErrnoException, "");
    }
  );
}
