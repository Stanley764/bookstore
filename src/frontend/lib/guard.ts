"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

// Client-side route guard. Redirects to /login when signed out, and to the
// catalog when an admin-only page is opened by a non-admin.
export function useRequireAuth(options: { admin?: boolean } = {}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (options.admin && user.role !== "admin") router.replace("/");
  }, [user, loading, options.admin, router]);

  const allowed = !!user && (!options.admin || user.role === "admin");
  return { user, loading, allowed };
}
