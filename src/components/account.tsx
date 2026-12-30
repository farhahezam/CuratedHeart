"use client";
import { Eye, EyeOff, Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import logo from "@/app/assets/logo.svg";
import { useActionState, useState } from "react";
import { changePassword, login, logout } from "@/app/actions";

function Password({
  label,
  name,
  fresh = false,
}: {
  label: string;
  name: string;
  fresh?: boolean;
}) {
  const [show, toggle] = useState(false);
  return (
    <>
      <label htmlFor={name}>{label}</label>
      <div className="password">
        <input
          required
          minLength={fresh ? 12 : 1}
          id={name}
          name={name}
          type={show ? "text" : "password"}
          autoComplete={fresh ? "new-password" : "current-password"}
        />
        <button
          type="button"
          aria-label={(show ? "Hide " : "Show ") + label.toLowerCase()}
          onClick={() => toggle(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </>
  );
}
export default function Account({ change = false, requiredChange = false }) {
  const [help, setHelp] = useState(false);
  const [message, action, pending] = useActionState(
    change ? changePassword : login,
    "",
  );
  const changed = useSearchParams().get("changed");
  return (
    <main className="login">
      <section className="panel">
        <div className="window">
          <Heart fill="currentColor" size={17} /> Matchmaker{" "}
          {change ? "account" : "login"}
          <span>● ● ●</span>
        </div>
        <div className="form">
          <Image src={logo} alt="curatedheart" width={245} height={58} />
          <p className="script">Thoughtfully matched, sweetly connected.</p>
          <h1 className="heading">
            {change ? "Change password" : "Welcome back"}
          </h1>
          {change ? (
            <p>
              {requiredChange
                ? "First, replace your temporary password. Once inside, choose a round on Home or open Studio help for a tour. "
                : ""}
              Use at least 12 characters. Sign in again after saving.
            </p>
          ) : (
            changed === "1" && <p>Password changed. Sign in again.</p>
          )}
          <form action={action}>
            {change ? (
              <Password label="Current password" name="current" />
            ) : (
              <>
                <label htmlFor="username">Username</label>
                <input
                  required
                  id="username"
                  name="username"
                  autoCapitalize="none"
                  autoComplete="username"
                  maxLength={32}
                />
              </>
            )}
            <Password
              name="password"
              fresh={change}
              label={change ? "New password" : "Password"}
            />
            {change && (
              <Password name="confirm" fresh label="Confirm new password" />
            )}
            <button
              type="button"
              className="textlink"
              aria-expanded={help}
              onClick={() => setHelp(!help)}
            >
              Forgot password?
            </button>
            {help && (
              <p>
                Contact Meo through your usual verified channel for a temporary
                password. Never send your existing password.
              </p>
            )}
            {message && <p role="alert">{message}</p>}
            <button className="btn pink" disabled={pending}>
              {pending ? "Please wait…" : change ? "Save password" : "Sign in"}
            </button>
          </form>
          {change && (
            <>
              {!requiredChange && (
                <Link className="textlink" href="/dashboard">
                  Back to Home
                </Link>
              )}
              <form action={logout}>
                <button className="textlink">Sign out</button>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
