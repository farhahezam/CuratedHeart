"use client";
import { useEffect } from "react";
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.warn("Studio request failed", error.digest ?? "request");
  }, [error]);
  return (
    <main className="login">
      <div className="panel form">
        <h1 className="heading">The studio needs a moment</h1>
        <p>Please try again. If this keeps happening, contact Meo.</p>
        <button onClick={reset} className="btn pink">
          Try again
        </button>
        <a href="/login" className="textlink">
          Return to sign in
        </a>
      </div>
    </main>
  );
}
