"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { getUserSafe } from "@/lib/auth/safe-auth";
import { fetchProfileOnce, invalidateProfileCache } from "@/lib/profile/fetch-profile";
import { readProfileSessionCache } from "@/lib/profile/session-cache";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { useToast } from "@/contexts/toast-context";
import type { Profile } from "@/types/database";
import type { SupabaseClient, User } from "@supabase/supabase-js";

interface UserContextValue {
  user: User | null;
  profile: Profile | null;
  /** 仅认证会话初始化（极短），用于判断是否已登录 */
  authLoading: boolean;
  /** 资料加载中，不阻塞页面壳渲染 */
  profileLoading: boolean;
  /** @deprecated 请用 authLoading */
  loading: boolean;
  profileError: string | null;
  supabase: SupabaseClient;
  refreshProfile: () => Promise<void>;
}

const UserContext = createContext<UserContextValue | null>(null);

function isAuthRoute(pathname: string | null) {
  return pathname?.startsWith("/auth/") ?? false;
}

export function UserProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const authRoute = isAuthRoute(pathname);
  const { error: toastError } = useToast();
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const userIdRef = useRef<string | null>(null);
  const profileLoadedForRef = useRef<string | null>(null);

  const loadProfile = useCallback(
    async (authUser: User, force = false) => {
      if (!force && profileLoadedForRef.current === authUser.id) {
        return;
      }

      setProfileLoading(true);
      setProfileError(null);

      try {
        const data = await fetchProfileOnce(supabase, authUser.id, { force });
        profileLoadedForRef.current = authUser.id;
        setProfile(data);
        if (!data) {
          setProfileError("无法加载个人资料");
        }
      } catch (err) {
        profileLoadedForRef.current = authUser.id;
        setProfile(null);
        setProfileError(err instanceof Error ? err.message : "无法加载个人资料");
      } finally {
        setProfileLoading(false);
      }
    },
    [supabase]
  );

  const refreshProfile = useCallback(async () => {
    try {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      userIdRef.current = authUser?.id ?? null;
      setUser((prev) => {
        if (!authUser) return null;
        if (prev?.id === authUser.id) return prev;
        return authUser;
      });
      if (authUser) {
        invalidateProfileCache(authUser.id);
        profileLoadedForRef.current = null;
        await loadProfile(authUser, true);
      } else {
        setProfile(null);
        profileLoadedForRef.current = null;
      }
    } catch (err) {
      console.warn("refreshProfile:", err);
    }
  }, [supabase, loadProfile]);

  useEffect(() => {
    let mounted = true;

    const syncUser = (authUser: User | null, loadProfileNow: boolean) => {
      const nextId = authUser?.id ?? null;

      if (!authUser) {
        userIdRef.current = null;
        profileLoadedForRef.current = null;
        invalidateProfileCache();
        setUser(null);
        setProfile(null);
        setProfileError(null);
        setProfileLoading(false);
        return;
      }

      const userChanged = userIdRef.current !== nextId;
      userIdRef.current = nextId;
      if (userChanged) {
        setUser(authUser);
        setProfile(null);
        profileLoadedForRef.current = null;
      }

      if (loadProfileNow && profileLoadedForRef.current !== nextId) {
        void loadProfile(authUser);
      }
    };

    const init = async () => {
      if (authRoute) {
        if (mounted) setAuthLoading(false);
        return;
      }
      try {
        const {
          data: { user: authUser },
        } = await getUserSafe(supabase);
        if (!mounted) return;
        if (authUser) {
          const cached = readProfileSessionCache(authUser.id);
          if (cached) {
            profileLoadedForRef.current = authUser.id;
            setProfile(cached);
          }
        }
        syncUser(authUser, true);
      } catch (err) {
        console.warn("auth getUser:", err);
        if (mounted) {
          toastError("网络异常，登录状态加载失败");
          syncUser(null, false);
        }
      } finally {
        if (mounted) setAuthLoading(false);
      }
    };

    void init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (authRoute && event !== "SIGNED_IN" && event !== "SIGNED_OUT") return;
      if (event === "TOKEN_REFRESHED") return;

      const authUser = session?.user ?? null;
      const nextId = authUser?.id ?? null;

      if (event === "SIGNED_OUT") {
        syncUser(null, false);
        return;
      }

      if (event === "INITIAL_SESSION") return;

      if (event === "SIGNED_IN" || userIdRef.current !== nextId) {
        syncUser(authUser, true);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, loadProfile, authRoute, toastError]);

  const value = useMemo(
    () => ({
      user,
      profile,
      authLoading,
      profileLoading,
      loading: authLoading,
      profileError,
      supabase,
      refreshProfile,
    }),
    [user, profile, authLoading, profileLoading, profileError, supabase, refreshProfile]
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUserContext() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUserContext must be used within UserProvider");
  return ctx;
}
