"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

export default function AuthStatus() {
  const { data: session, status } = useSession();

  if (status === "loading") return <span className="auth-status muted">Checking...</span>;
  if (!session?.user) return <Link className="auth-link" href="/login">Sign in</Link>;

  return (
    <div className="auth-status">
      <span>{session.user.email ?? session.user.name ?? "User"}</span>
      <button className="auth-logout" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button>
    </div>
  );
}
