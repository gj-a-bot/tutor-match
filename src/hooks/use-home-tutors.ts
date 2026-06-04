"use client";

import { useCallback, useEffect, useState } from "react";
import { safeFetchJson } from "@/lib/api/request";
import type { TutorProfile } from "@/types/database";

type HomeTutorsPayload = {
  tutors: TutorProfile[];
  registeredTutorCount: number;
};

type HomeTutorsState = HomeTutorsPayload & {
  loading: boolean;
  failed: boolean;
  loaded: boolean;
};

const EMPTY: HomeTutorsPayload = { tutors: [], registeredTutorCount: 0 };

let cached: HomeTutorsPayload | null = null;
let cachedFailed = false;
let inflight: Promise<{ payload: HomeTutorsPayload; failed: boolean }> | null = null;

async function fetchHomeTutorsClient() {
  if (cached) return { payload: cached, failed: cachedFailed };
  if (inflight) return inflight;

  inflight = (async () => {
    const { data, error } = await safeFetchJson<HomeTutorsPayload>(
      "/api/home/tutors",
      undefined,
      { label: "加载首页推荐", timeoutMs: 12_000, retries: 1 }
    );
    const failed = Boolean(error) || !data;
    const payload = data ?? EMPTY;
    cached = payload;
    cachedFailed = failed;
    inflight = null;
    return { payload, failed };
  })();

  return inflight;
}

/** 首页热门大学生：首屏后异步加载，全站单次请求复用 */
export function useHomeTutors(enabled = true) {
  const [state, setState] = useState<HomeTutorsState>(() => ({
    ...(cached ?? EMPTY),
    loading: enabled && !cached,
    failed: cached ? cachedFailed : false,
    loaded: Boolean(cached),
  }));

  const refresh = useCallback(async () => {
    if (!enabled) return;
    cached = null;
    cachedFailed = false;
    inflight = null;
    setState((s) => ({ ...s, loading: true, failed: false }));
    const { payload, failed } = await fetchHomeTutorsClient();
    setState({
      ...payload,
      loading: false,
      failed,
      loaded: true,
    });
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    if (cached) {
      setState({
        ...cached,
        loading: false,
        failed: cachedFailed,
        loaded: true,
      });
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void fetchHomeTutorsClient().then(({ payload, failed }) => {
        if (cancelled) return;
        setState({
          ...payload,
          loading: false,
          failed,
          loaded: true,
        });
      });
    }, 80);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled]);

  return { ...state, refresh };
}
