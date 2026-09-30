import { Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getSession } from "@/lib/demo/auth";

export const Route = createFileRoute("/_app")({
  // Mock demo auth lives in the browser only, so this subtree renders client-side.
  ssr: false,
  component: AppLayout,
});

function AppLayout() {
  const navigate = useNavigate();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!getSession()) {
      navigate({ to: "/login", replace: true });
      return;
    }
    setChecked(true);
  }, [navigate]);

  if (!checked) {
    return (
      <div className="panel-grid grid min-h-screen place-items-center">
        <div className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground scan-pulse">
          Initialising digital twin…
        </div>
      </div>
    );
  }

  return <Outlet />;
}
