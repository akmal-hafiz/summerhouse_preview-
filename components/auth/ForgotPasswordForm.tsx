"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  claimVerify,
  isCurrentStepResult,
  resetPasswordRequest,
  sendPasswordResetOtp,
  tooManyAttemptsMessage,
  verifyPasswordResetCode,
  type StepVisit,
} from "@/lib/auth-client";
import { useToast } from "@/components/providers/ToastProvider";
import { describeFailure, failureFromError, friendlyFieldMessage } from "@/lib/notifications/guest-messages";
import OtpDigitInput from "./OtpDigitInput";
import PasswordInput from "./PasswordInput";

export type Step = "email" | "code" | "password" | "done";

const CODE_LENGTH = 6;
const DEFAULT_EXPIRES_IN = 600;
const RESEND_SECONDS = 60;
const STEP_NUMBER: Record<Exclude<Step, "done">, number> = { email: 1, code: 2, password: 3 };

const CODE_FAILED = "That code didn't work. Check the email or send a new code.";
const RESET_EXPIRED = "This reset has expired. Start again.";
const CODE_INCOMPLETE = "Enter the 6-digit code from the email.";
const PASSWORD_SHORT = "Use at least 8 characters for your new password.";

type ApiError = { status?: number; retryAfter?: number; data?: { errors?: unknown } };

/** a***z@gmail.com: enough to recognise the address, not enough to read it over a shoulder. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at < 1) return email;
  const local = email.slice(0, at);
  const tail = local.length > 1 ? local[local.length - 1] : "";
  return `${local[0]}***${tail}${email.slice(at)}`;
}

function clock(seconds: number): string {
  const s = Math.max(0, seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function secondsUntil(at: number | null, now: number): number {
  return at === null ? 0 : Math.max(0, Math.ceil((at - now) / 1000));
}

function stepFromHistory(state: unknown): Step {
  const step = (state as { resetStep?: unknown } | null)?.resetStep;
  return step === "code" || step === "password" ? step : "email";
}

export default function ForgotPasswordForm() {
  const router = useRouter();
  const toast = useToast();

  const [step, setStep] = useState<Step>("email");
  const [hasMoved, setHasMoved] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");

  const [emailError, setEmailError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);

  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [announcement, setAnnouncement] = useState("");

  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const startAgainRef = useRef<HTMLButtonElement | null>(null);
  const guard = useRef({ inFlight: false, tried: new Set<string>() });
  // Mirrors `step`, plus a counter for each visit, so a request can tell whether its step is still showing.
  const visitRef = useRef<StepVisit>({ step: "email", visit: 0 });
  const redirectTimer = useRef<number | null>(null);
  const emailRef = useRef(email);
  useEffect(() => { emailRef.current = email; }, [email]);

  // Live region: step changes and errors only. The clock never goes here.
  const announce = useCallback((message: string) => {
    setAnnouncement((previous) => (previous === message ? `${message} ` : message));
  }, []);

  const showStep = useCallback((next: Step) => {
    visitRef.current = { step: next, visit: visitRef.current.visit + 1 };
    setStep(next);
    setHasMoved(true);
    if (next !== "done") announce(`Step ${STEP_NUMBER[next]} of 3.`);
  }, [announce]);

  const goTo = useCallback((next: Exclude<Step, "done">) => {
    // No URL argument: with one, the Next router restores its tree and rewrites the entry
    // without `resetStep`, so Back would skip a step.
    window.history.pushState({ resetStep: next }, "");
    showStep(next);
  }, [showStep]);

  // Browser Back and Forward move between steps. Returning to the code step never resubmits
  // the spent code: the field is empty and a new code can be sent at once.
  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      // Once the password is updated the redirect owns the page.
      if (visitRef.current.step === "done") return;
      let next = stepFromHistory(event.state);
      if (next !== "email" && !emailRef.current) next = "email";
      setCodeError(null);
      setPasswordError(null);
      setExpired(false);
      if (next === "code") {
        // A fresh visit: codes tried before may be typed again (the newest one may still be good).
        guard.current.tried = new Set();
        setCode("");
        setResendAt(Date.now());
        setNow(Date.now());
      }
      showStep(next);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [showStep]);

  useEffect(() => () => {
    if (redirectTimer.current !== null) window.clearTimeout(redirectTimer.current);
  }, []);

  useEffect(() => {
    if (hasMoved) headingRef.current?.focus({ preventScroll: true });
  }, [step, hasMoved]);

  useEffect(() => {
    if (expired) startAgainRef.current?.focus();
  }, [expired]);

  useEffect(() => {
    if (step !== "code") return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [step]);

  const sendCode = async (from: "email" | "code") => {
    if (sending) return;
    const address = email.trim();
    if (from === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      const message = friendlyFieldMessage("email", "reset-send");
      setEmailError(message);
      announce(message);
      return;
    }
    setSending(true);
    setEmailError(null);
    setCodeError(null);
    const started = visitRef.current;
    try {
      const response = await sendPasswordResetOtp(address);
      if (!isCurrentStepResult(started, visitRef.current)) return;
      if (!response.success) throw new Error("not sent");
      const sentAt = Date.now();
      setEmail(address);
      setExpiresAt(sentAt + (response.expires_in ?? DEFAULT_EXPIRES_IN) * 1000);
      setResendAt(sentAt + RESEND_SECONDS * 1000);
      setNow(sentAt);
      setCode("");
      guard.current = { inFlight: false, tried: new Set() };
      if (from === "email") goTo("code");
      else announce("We sent a new code.");
    } catch (err: unknown) {
      if (!isCurrentStepResult(started, visitRef.current)) return;
      const { status, retryAfter } = (err ?? {}) as ApiError;
      const message = status === 429 ? tooManyAttemptsMessage(retryAfter) : describeFailure("reset-send", failureFromError(err));
      if (from === "email") setEmailError(message);
      else setCodeError(message);
      announce(message);
    } finally {
      setSending(false);
    }
  };

  const verify = async (value: string) => {
    if (value.length !== CODE_LENGTH) {
      setCodeError(CODE_INCOMPLETE);
      announce(CODE_INCOMPLETE);
      return;
    }
    const claim = guard.current;
    if (claim.inFlight) return;
    if (!claimVerify(value, claim)) {
      // This exact code was already refused: say so without spending another attempt.
      setCode("");
      setCodeError(CODE_FAILED);
      announce(CODE_FAILED);
      return;
    }
    setVerifying(true);
    setCodeError(null);
    const started = visitRef.current;
    try {
      await verifyPasswordResetCode(email, value);
      if (!isCurrentStepResult(started, visitRef.current)) return;
      setPassword("");
      setPasswordError(null);
      setExpired(false);
      goTo("password");
    } catch (err: unknown) {
      const { status, retryAfter } = (err ?? {}) as ApiError;
      // Only a 422 means the server judged this code; anything else may be tried again.
      if (status !== 422) claim.tried.delete(value);
      if (!isCurrentStepResult(started, visitRef.current)) return;
      const message = status === 422 ? CODE_FAILED
        : status === 429 ? tooManyAttemptsMessage(retryAfter)
          : describeFailure("reset", failureFromError(err));
      setCode("");
      setCodeError(message);
      announce(message);
    } finally {
      claim.inFlight = false;
      setVerifying(false);
    }
  };

  const updatePassword = async () => {
    if (resetting) return;
    if (password.length < 8) {
      setPasswordError(PASSWORD_SHORT);
      announce(PASSWORD_SHORT);
      return;
    }
    setResetting(true);
    setPasswordError(null);
    const started = visitRef.current;
    try {
      const result = await resetPasswordRequest(password);
      if (!result.success) throw new Error("not reset");
      // The password has changed on the server whatever step is showing, so the toast and the
      // redirect always happen; only the step swap is skipped when the guest has gone Back.
      toast.success({ title: "Password updated", message: "Sign in with your new password." });
      if (isCurrentStepResult(started, visitRef.current)) {
        showStep("done");
        window.history.replaceState(null, "", "/");
      }
      redirectTimer.current = window.setTimeout(() => router.replace("/?auth=login"), 1400);
    } catch (err: unknown) {
      if (!isCurrentStepResult(started, visitRef.current)) return;
      const { status, retryAfter, data } = (err ?? {}) as ApiError;
      if (status === 422 && !data?.errors) {
        setExpired(true);
        setPassword("");
        announce(RESET_EXPIRED);
        return;
      }
      const message = status === 429 ? tooManyAttemptsMessage(retryAfter) : describeFailure("reset", failureFromError(err));
      setPasswordError(message);
      announce(message);
    } finally {
      setResetting(false);
    }
  };

  const startAgain = () => {
    setExpired(false);
    setPassword("");
    setCode("");
    setCodeError(null);
    goTo("email");
  };

  const onEmailSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendCode("email");
  };

  const onCodeSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void verify(code);
  };

  const onPasswordSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void updatePassword();
  };

  const expiresIn = secondsUntil(expiresAt, now);
  const resendIn = secondsUntil(resendAt, now);

  return (
    <div className="reset-flow">
      <p className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>

      <section key={step} data-step={step} className={`reset-step${hasMoved ? " reset-step--enter" : ""}`} aria-labelledby="reset-heading">
        {step === "email" && (
          <>
            <h1 id="reset-heading" ref={headingRef} tabIndex={-1} className="auth-heading">Reset your password.</h1>
            <p className="auth-lede">Enter the email you use for Summerhouse. If it has an account, we will send a reset code.</p>
            <form onSubmit={onEmailSubmit} className="reset-form" noValidate>
              <div className="reset-field">
                <label htmlFor="reset-email">Email address</label>
                <input
                  id="reset-email"
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError(null); }}
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="you@example.com"
                  aria-invalid={emailError ? true : undefined}
                  aria-describedby={emailError ? "reset-email-error" : undefined}
                />
                {emailError && <p id="reset-email-error" className="reset-error">{emailError}</p>}
              </div>
              <button type="submit" className="reset-pill" disabled={sending} aria-busy={sending || undefined}>
                {sending ? "Sending..." : "Send code"}
              </button>
            </form>
            <p className="reset-aside">
              Remembered it? <Link href="/?auth=login" className="reset-text-link">Sign in</Link>
            </p>
          </>
        )}

        {step === "code" && (
          <>
            <h1 id="reset-heading" ref={headingRef} tabIndex={-1} className="auth-heading">Check your email.</h1>
            <p className="auth-lede">
              We sent a 6-digit code to <span className="reset-address">{maskEmail(email)}</span>
              <span className="reset-dot" aria-hidden="true">·</span>
              <button type="button" className="reset-text-button" onClick={() => goTo("email")}>
                Change<span className="sr-only"> email address</span>
              </button>
            </p>
            <form onSubmit={onCodeSubmit} className="reset-form" noValidate>
              <div className="reset-field reset-field--code">
                <OtpDigitInput
                  id="reset-code"
                  value={code}
                  onChange={(next) => { setCode(next); if (codeError) setCodeError(null); }}
                  onComplete={(value) => { void verify(value); }}
                  length={CODE_LENGTH}
                  disabled={verifying}
                  hasError={Boolean(codeError)}
                  aria-describedby={codeError ? "reset-code-error reset-code-clock" : "reset-code-clock"}
                />
                {codeError && <p id="reset-code-error" className="reset-error">{codeError}</p>}
                <p id="reset-code-clock" className="reset-clock">
                  {expiresIn > 0 ? <>Code expires in {clock(expiresIn)}</> : <>This code has expired.</>}
                  <span className="reset-dot" aria-hidden="true">·</span>
                  {resendIn > 0 ? (
                    <>Send a new code in {clock(resendIn)}</>
                  ) : (
                    <button type="button" className="reset-text-button" onClick={() => { void sendCode("code"); }} disabled={sending || verifying}>
                      {sending ? "Sending..." : "Send a new code"}
                    </button>
                  )}
                </p>
              </div>
              <button type="submit" className="reset-pill" disabled={verifying} aria-busy={verifying || undefined}>
                {verifying ? "Checking..." : "Continue"}
              </button>
            </form>
          </>
        )}

        {step === "password" && (
          <>
            <h1 id="reset-heading" ref={headingRef} tabIndex={-1} className="auth-heading">Choose a new password.</h1>
            {expired ? (
              <div className="reset-form">
                <p className="reset-error reset-error--block">{RESET_EXPIRED}</p>
                <button ref={startAgainRef} type="button" className="reset-pill" onClick={startAgain}>Start again</button>
              </div>
            ) : (
              <form onSubmit={onPasswordSubmit} className="reset-form" noValidate>
                <div className="reset-field">
                  <label htmlFor="reset-password">New password</label>
                  <PasswordInput
                    id="reset-password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); if (passwordError) setPasswordError(null); }}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={1024}
                    aria-invalid={passwordError ? true : undefined}
                    aria-describedby={passwordError ? "reset-password-error reset-password-hint" : "reset-password-hint"}
                  />
                  <p id="reset-password-hint" className="reset-hint">At least 8 characters.</p>
                  {passwordError && <p id="reset-password-error" className="reset-error">{passwordError}</p>}
                </div>
                <button type="submit" className="reset-pill" disabled={resetting} aria-busy={resetting || undefined}>
                  {resetting ? "Updating..." : "Update password"}
                </button>
              </form>
            )}
          </>
        )}

        {step === "done" && (
          <>
            <h1 id="reset-heading" ref={headingRef} tabIndex={-1} className="auth-heading">Password updated.</h1>
            <p className="auth-lede">Taking you to sign in. Use your new password there.</p>
          </>
        )}
      </section>
    </div>
  );
}
