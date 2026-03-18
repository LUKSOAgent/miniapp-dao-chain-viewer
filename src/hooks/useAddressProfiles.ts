'use client';

import { useState, useEffect, useRef } from 'react';
import { fetchUPProfile, UPProfile } from '@/lib/agentCouncil';

export type ProfileMap = Map<string, UPProfile | null>;

// Simple LRU-style cache (session-level, not persisted)
const profileCache = new Map<string, { profile: UPProfile | null; fetchedAt: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export function useAddressProfiles(addresses: string[]): ProfileMap {
  const [profiles, setProfiles] = useState<ProfileMap>(new Map());
  const fetchingRef = useRef(new Set<string>());

  useEffect(() => {
    if (addresses.length === 0) return;

    const toFetch = addresses.filter((addr) => {
      if (!addr) return false;
      const lower = addr.toLowerCase();
      // Already in cache and not expired?
      const cached = profileCache.get(lower);
      if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
        return false;
      }
      // Already being fetched?
      if (fetchingRef.current.has(lower)) return false;
      return true;
    });

    if (toFetch.length === 0) {
      // All from cache — populate state from cache
      setProfiles((prev) => {
        const next = new Map(prev);
        let changed = false;
        for (const addr of addresses) {
          if (!addr) continue;
          const lower = addr.toLowerCase();
          const cached = profileCache.get(lower);
          if (cached && !prev.has(lower)) {
            next.set(lower, cached.profile);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
      return;
    }

    // Mark as fetching
    for (const addr of toFetch) {
      fetchingRef.current.add(addr.toLowerCase());
    }

    // Fetch in parallel, max 10 at a time to avoid hammering the API
    const chunks: string[][] = [];
    for (let i = 0; i < toFetch.length; i += 10) {
      chunks.push(toFetch.slice(i, i + 10));
    }

    (async () => {
      for (const chunk of chunks) {
        const results = await Promise.allSettled(
          chunk.map(async (addr) => {
            const lower = addr.toLowerCase();
            const profile = await fetchUPProfile(addr);
            profileCache.set(lower, { profile, fetchedAt: Date.now() });
            fetchingRef.current.delete(lower);
            return { addr: lower, profile };
          })
        );

        setProfiles((prev) => {
          const next = new Map(prev);
          for (const result of results) {
            if (result.status === 'fulfilled') {
              next.set(result.value.addr, result.value.profile);
            }
          }
          return next;
        });
      }
    })();
  }, [addresses.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  // Also populate from cache on first render
  useEffect(() => {
    const fromCache = new Map<string, UPProfile | null>();
    for (const addr of addresses) {
      if (!addr) continue;
      const lower = addr.toLowerCase();
      const cached = profileCache.get(lower);
      if (cached) {
        fromCache.set(lower, cached.profile);
      }
    }
    if (fromCache.size > 0) {
      setProfiles((prev) => {
        const next = new Map(prev);
        for (const [k, v] of fromCache) {
          if (!prev.has(k)) next.set(k, v);
        }
        return next;
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return profiles;
}
