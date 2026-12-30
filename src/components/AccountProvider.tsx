"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { MeResponse } from "@/lib/account";
import { fetchJson } from "@/lib/api-client";

type Panel = "auth" | "profile" | "inbox";

const POLL_MS = 45_000;
const VISITOR: MeResponse = { account: null, connections: [] };

function useAccountState() {
  const [me, setMe] = useState<MeResponse>();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [linkFailed, setLinkFailed] = useState(false);
  const [profile, setProfile] = useState<{ id: string; open: boolean }>();
  const [version, setVersion] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const next = await fetchJson<MeResponse>("/api/me");
      setMe(next);
      return next;
    } catch {
      // Keep what is on screen. A first load that fails is treated as a visitor.
      setMe((current) => current ?? VISITOR);
      return null;
    }
  }, []);

  useEffect(() => {
    // Nothing is set until the response arrives, which the rule cannot see through refresh().
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh().then((next) => {
      if ((next?.account?.university_code || next?.account?.is_admin) && !next.account.person) {
        setPanel("profile");
      }
      if (new URLSearchParams(window.location.search).get("auth") !== "failed") return;
      window.history.replaceState(null, "", window.location.pathname);
      setLinkFailed(true);
      setPanel("auth");
    });
  }, [refresh]);

  // Requests arrive while the page is open. Hidden tabs wait until they are looked at.
  const hasProfile = Boolean(me?.account?.person);
  useEffect(() => {
    if (!hasProfile) return;
    const check = () => {
      if (!document.hidden) void refresh();
    };
    const timer = setInterval(check, POLL_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [hasProfile, refresh]);

  return useMemo(() => {
    const { account, connections } = me ?? VISITOR;
    return {
      ready: me !== undefined,
      account,
      connections,
      pending: connections.filter((c) => c.direction === "INCOMING" && c.status === "PENDING"),
      connectionWith: (personId: string) => connections.find((c) => c.peer.person_id === personId),
      /** Call after any change. `version` tells the directory to load again. */
      async reload() {
        await refresh();
        setVersion((current) => current + 1);
      },
      version,
      panel,
      openPanel: setPanel,
      closePanel: () => setPanel(null),
      linkFailed,
      profile,
      openProfile(id: string) {
        setPanel(null);
        setProfile({ id, open: true });
      },
      closeProfile: () => setProfile((current) => current && { ...current, open: false }),
    };
  }, [me, panel, linkFailed, profile, version, refresh]);
}

const AccountContext = createContext<ReturnType<typeof useAccountState> | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  return <AccountContext value={useAccountState()}>{children}</AccountContext>;
}

export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error("useAccount must be used inside AccountProvider");
  return value;
}
