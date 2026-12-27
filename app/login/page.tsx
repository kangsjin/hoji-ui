"use client";

import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";

export default function LoginPage() {
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    setAccessDenied(new URLSearchParams(window.location.search).get("error") === "AccessDenied");
  }, []);

  return (
    <main className="login-shell">
      <section className="login-card">
        <p className="eyebrow">HOJI ACCOUNT</p>
        <h1>hoji</h1>
        <p className="login-copy">Sign in to create memos and use the print queue.</p>
        {accessDenied && (
          <p className="login-error" role="alert">
            Sorry, only approved testers can sign in at this time.
          </p>
        )}
        <button className="google-button" onClick={() => signIn("google", { callbackUrl: "/" })}>
          <span className="google-mark">G</span>
          Continue with Google
        </button>
        <p className="login-note">Set the Google OAuth environment variables to continue.</p>
      </section>
    </main>
  );
}
