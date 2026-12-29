import { createFileRoute, Outlet, redirect, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthenticatedOutlet,
});

function AuthenticatedOutlet() {
  const { user, queryClient } = Route.useRouteContext();
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(false);

  useEffect(() => {
    setCheckingSession(false);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user.id === user.id) return;
      // Hide the previous account immediately. Defer async work until the
      // auth callback releases its session lock.
      setCheckingSession(true);
      clearTimeout(timer);
      timer = setTimeout(() => {
        const scope = { queryKey: ["account", user.id] };
        void queryClient.cancelQueries(scope).finally(() => queryClient.removeQueries(scope));
        void router.invalidate();
      }, 0);
    });
    return () => {
      subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, [router, queryClient, user.id]);

  return checkingSession ? <div role="status" className="px-6 py-40 text-center">Checking your session…</div> : <Outlet />;
}
