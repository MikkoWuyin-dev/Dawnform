import { useState } from "react";
import { ArrowRight, CheckCircle2, KeyRound, Mail, ShieldCheck, Sparkles, UserPlus } from "lucide-react";
import { Button, Chip } from "@heroui/react";
import { pushToast } from "../lib/toast-store";

type AuthTab = "signin" | "signup" | "otp" | "forgot" | "onboarding";

export default function AuthPage() {
  const [tab, setTab] = useState<AuthTab>("signin");

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Sign In
  const [signInEmail, setSignInEmail] = useState("nadia@dawnform.example");
  const [signInPassword, setSignInPassword] = useState("••••••••••••");
  const [signInError, setSignInError] = useState<string | null>(null);

  // Sign Up
  const [signUpName, setSignUpName] = useState("");
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [signUpError, setSignUpError] = useState<string | null>(null);

  // OTP / Magic Link
  const [otpEmail, setOtpEmail] = useState("nadia@dawnform.example");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);

  // Forgot Password
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);

  // Onboarding Wizard
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [workspaceName, setWorkspaceName] = useState("Dawnform Operations");
  const [teamSize, setTeamSize] = useState("10–50");
  const [primaryGoal, setPrimaryGoal] = useState("CRM & Pipeline");

  const tabs: { id: AuthTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "signin", label: "Sign In", icon: KeyRound },
    { id: "signup", label: "Sign Up", icon: UserPlus },
    { id: "otp", label: "Magic Link / OTP", icon: ShieldCheck },
    { id: "forgot", label: "Forgot Password", icon: Mail },
    { id: "onboarding", label: "Onboarding Wizard", icon: Sparkles },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "bg-foreground text-background"
                  : "text-muted hover:bg-surface-secondary hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-surface p-6">
        {tab === "signin" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSignInError(null);
              if (!signInEmail.trim()) {
                setSignInError("Enter your email.");
                return;
              }
              if (!EMAIL_RE.test(signInEmail)) {
                setSignInError("Enter a valid email address.");
                return;
              }
              if (!signInPassword) {
                setSignInError("Enter your password.");
                return;
              }
              pushToast({
                title: "Signed in (demo)",
                description: `Welcome back, ${signInEmail}.`,
                variant: "success",
              });
            }}
            className="flex flex-col gap-4"
          >
            <div>
              <h2 className="text-lg font-semibold text-foreground">Welcome back</h2>
              <p className="text-xs text-muted">Sign in to your Dawnform workspace.</p>
            </div>
            {signInError ? (
              <p role="alert" className="text-xs text-danger">
                {signInError}
              </p>
            ) : null}
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Email</label>
              <input
                type="email"
                aria-label="Sign in email"
                aria-invalid={!!signInError}
                aria-describedby={signInError ? "signin-error" : undefined}
                value={signInEmail}
                onChange={(e) => {
                  setSignInEmail(e.target.value);
                  if (signInError) setSignInError(null);
                }}
                className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-muted">Password</label>
                <button
                  type="button"
                  onClick={() => setTab("forgot")}
                  className="text-xs text-accent-text hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                aria-label="Sign in password"
                aria-invalid={!!signInError}
                value={signInPassword}
                onChange={(e) => {
                  setSignInPassword(e.target.value);
                  if (signInError) setSignInError(null);
                }}
                className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
              />
            </div>
            <Button type="submit" size="sm" variant="primary">
              Sign in
            </Button>
            <div className="relative my-1 text-center text-xs text-muted">
              <span className="bg-surface px-2">or continue with</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onPress={() => pushToast({ title: "Forge SSO (demo)", variant: "default" })}
              >
                Forge
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onPress={() => pushToast({ title: "Workspace SSO (demo)", variant: "default" })}
              >
                Workspace
              </Button>
            </div>
          </form>
        ) : null}

        {tab === "signup" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSignUpError(null);
              if (!signUpName.trim()) {
                setSignUpError("Enter your full name.");
                return;
              }
              if (!EMAIL_RE.test(signUpEmail)) {
                setSignUpError("Enter a valid email address.");
                return;
              }
              if (!signUpPassword || signUpPassword.length < 8) {
                setSignUpError("Password must be at least 8 characters.");
                return;
              }
              pushToast({
                title: "Account created (demo)",
                description: `Verification email sent to ${signUpEmail}.`,
                variant: "success",
              });
            }}
            className="flex flex-col gap-4"
          >
            <div>
              <h2 className="text-lg font-semibold text-foreground">Create an account</h2>
              <p className="text-xs text-muted">Start your 14-day Pro trial. No card required.</p>
            </div>
            {signUpError ? (
              <p role="alert" className="text-xs text-danger">{signUpError}</p>
            ) : null}
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Full name</label>
              <input
                type="text"
                aria-label="Full name"
                aria-invalid={!!signUpError}
                value={signUpName}
                onChange={(e) => {
                  setSignUpName(e.target.value);
                  if (signUpError) setSignUpError(null);
                }}
                placeholder="Elena Rostova"
                className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Work email</label>
              <input
                type="email"
                aria-label="Work email"
                aria-invalid={!!signUpError}
                value={signUpEmail}
                onChange={(e) => {
                  setSignUpEmail(e.target.value);
                  if (signUpError) setSignUpError(null);
                }}
                placeholder="elena@company.com"
                className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Password</label>
              <input
                type="password"
                aria-label="Create password"
                aria-invalid={!!signUpError}
                value={signUpPassword}
                onChange={(e) => {
                  setSignUpPassword(e.target.value);
                  if (signUpError) setSignUpError(null);
                }}
                placeholder="At least 8 characters"
                className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
              />
            </div>
            <Button type="submit" size="sm" variant="primary">
              Create account
            </Button>
          </form>
        ) : null}

        {tab === "otp" ? (
          <div className="flex flex-col gap-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Magic Link &amp; OTP</h2>
              <p className="text-xs text-muted">Passwordless sign-in via 6-digit verification code.</p>
            </div>
            {!otpSent ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setOtpError(null);
                  if (!EMAIL_RE.test(otpEmail)) {
                    setOtpError("Enter a valid email address.");
                    return;
                  }
                  setOtpSent(true);
                  pushToast({ title: "OTP sent (demo)", description: `Use any 6 digits for ${otpEmail}.` });
                }}
                className="flex flex-col gap-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted">Email</label>
                  {otpError ? <p role="alert" className="text-xs text-danger">{otpError}</p> : null}
                  <input
                    type="email"
                        aria-label="OTP email"
                    aria-invalid={!!otpError}
                    value={otpEmail}
                    onChange={(e) => {
                      setOtpEmail(e.target.value);
                      if (otpError) setOtpError(null);
                    }}
                    className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
                  />
                </div>
                <Button type="submit" size="sm" variant="primary">
                  Send 6-digit code
                </Button>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  pushToast({
                    title: "Verified (demo)",
                    description: `Code ${otpCode || "000000"} accepted.`,
                    variant: "success",
                  });
                  setOtpSent(false);
                  setOtpCode("");
                }}
                className="flex flex-col gap-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted">6-digit code</label>
                  <input
                    type="text"
                    maxLength={6}
                        aria-label="6-digit OTP code"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-center font-mono text-base tracking-widest text-foreground"
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="secondary" onPress={() => setOtpSent(false)}>
                    Back
                  </Button>
                  <Button type="submit" size="sm" variant="primary" className="flex-1">
                    Verify &amp; Sign in
                  </Button>
                </div>
              </form>
            )}
          </div>
        ) : null}

        {tab === "forgot" ? (
          <div className="flex flex-col gap-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Reset password</h2>
              <p className="text-xs text-muted">We&apos;ll send a reset link to your email.</p>
            </div>
            {forgotSent ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-surface-secondary/50 p-4 text-center">
                <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                <div className="text-sm font-medium text-foreground">Check your inbox</div>
                <p className="text-xs text-muted">Reset instructions sent to {forgotEmail || "your email"}.</p>
                <Button size="sm" variant="secondary" onPress={() => setForgotSent(false)}>
                  Send again
                </Button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setForgotError(null);
                  if (!EMAIL_RE.test(forgotEmail)) {
                    setForgotError("Enter a valid email address.");
                    return;
                  }
                  setForgotSent(true);
                  pushToast({ title: "Reset link sent (demo)", variant: "success" });
                }}
                className="flex flex-col gap-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted">Email</label>
                  {forgotError ? (
                    <p role="alert" className="text-xs text-danger">{forgotError}</p>
                  ) : null}
                  <input
                    type="email"
                        aria-label="Reset email"
                    aria-invalid={!!forgotError}
                    value={forgotEmail}
                    onChange={(e) => {
                      setForgotEmail(e.target.value);
                      if (forgotError) setForgotError(null);
                    }}
                    placeholder="you@company.com"
                    className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
                  />
                </div>
                <Button type="submit" size="sm" variant="primary">
                  Send reset link
                </Button>
              </form>
            )}
          </div>
        ) : null}

        {tab === "onboarding" ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Workspace Setup</h2>
                <p className="text-xs text-muted">Step {step} of 3</p>
              </div>
              <Chip size="sm" variant="soft">
                {Math.round((step / 3) * 100)}%
              </Chip>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-secondary">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: `${(step / 3) * 100}%` }}
              />
            </div>

            {step === 1 ? (
              <div className="flex flex-col gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted">Workspace name</label>
                  <input
                    type="text"
                    aria-label="Workspace name"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
                  />
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="flex flex-col gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted">Team size</label>
                  <div className="grid grid-cols-3 gap-2">
                    {["1–9", "10–50", "50+"].map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setTeamSize(size)}
                        className={`rounded-xl border py-2 text-xs font-medium ${
                          teamSize === size
                            ? "border-accent bg-accent-soft/30 text-foreground"
                            : "border-border text-muted hover:text-foreground"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted">Primary focus</label>
                  <select
                    aria-label="Primary focus"
                    value={primaryGoal}
                    onChange={(e) => setPrimaryGoal(e.target.value)}
                    className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
                  >
                    <option value="CRM & Pipeline">CRM &amp; Pipeline</option>
                    <option value="Finances & Billing">Finances &amp; Billing</option>
                    <option value="AI & Support">AI &amp; Support</option>
                  </select>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="rounded-xl border border-border bg-surface-secondary/50 p-4 text-xs">
                <div className="font-semibold text-foreground">Ready to launch</div>
                <p className="mt-1 text-muted">
                  Workspace <strong className="text-foreground">{workspaceName}</strong> ({teamSize} members) configured for{" "}
                  <strong className="text-foreground">{primaryGoal}</strong>.
                </p>
              </div>
            ) : null}

            <div className="flex items-center justify-between pt-2">
              <Button
                size="sm"
                variant="secondary"
                isDisabled={step === 1}
                onPress={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
              >
                Back
              </Button>
              {step < 3 ? (
                <Button
                  size="sm"
                  variant="primary"
                  onPress={() => setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s))}
                >
                  Continue
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="primary"
                  onPress={() => {
                    pushToast({
                      title: "Workspace ready",
                      description: `${workspaceName} onboarding complete (demo).`,
                      variant: "success",
                    });
                    setStep(1);
                  }}
                >
                  Finish setup
                </Button>
              )}
            </div>
          </div>
        ) : null}
      </div>

      <p className="text-center text-xs text-muted">
        Demo authentication &amp; onboarding flows — no credentials are transmitted or stored.
      </p>
    </div>
  );
}
