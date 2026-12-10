import React, { useState } from "react";
import { ArrowRight, KeyRound, LogIn, ShieldCheck, UserPlus, Headset, Building2, CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { ForgotPasswordDialog } from "@/components/ForgotPasswordDialog";
import { FormField } from "@/components/FormField";
import { USERNAME_RE, hasLetter, maxLength, minLength, passwordRequired, pattern, personName, required, useSubmitForm } from "@/lib/validation";

const field = "h-12 rounded-xl px-4 focus-visible:border-[#2e3192]/60 focus-visible:ring-[#2e3192]/15";

export function Login({ onSignIn, onRegister, onEnter }) {
  const [mode, setMode] = useState("signin");
  const [busy, setBusy] = useState(false);
  const [welcome, setWelcome] = useState(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const usernameRules = [required("Username"), minLength("Username", 2), maxLength("Username", 60), pattern(USERNAME_RE, "Username may only contain letters, numbers, periods, underscores, or hyphens.")];
  const signInForm = useSubmitForm({ username: "" }, () => ({ username: usernameRules }));
  const adminForm = useSubmitForm({ username: "", password: "" }, () => ({ username: usernameRules, password: [passwordRequired(), maxLength("Password", 200)] }));
  const regForm = useSubmitForm({ first_name: "", middle_name: "", last_name: "", department: "" }, () => ({
    first_name: [required("First name"), minLength("First name", 2), maxLength("First name", 60), personName("First name")],
    middle_name: [maxLength("Middle name", 60), personName("Middle name")],
    last_name: [required("Last name"), minLength("Last name", 2), maxLength("Last name", 60), personName("Last name")],
    department: [required("Department"), minLength("Department", 2), maxLength("Department", 120), hasLetter("Department")],
  }));
  const reg = regForm.values;

  const preview = (() => {
    const firstParts = reg.first_name.trim().split(/\s+/).filter(Boolean);
    const middleParts = reg.middle_name.trim().split(/\s+/).filter(Boolean);
    const last = reg.last_name.trim();
    if (!firstParts.length || !last) return "";
    const secondInitial = middleParts[0]?.[0] || firstParts[1]?.[0] || "";
    return (firstParts[0][0] + secondInitial + last)
      .normalize("NFD").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  })();

  async function run(fn) {
    setBusy(true);
    try { await fn(); } finally { setBusy(false); }
  }

  const tab = (id, label) => (
    <button type="button" onClick={() => setMode(id)}
      className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${mode === id ? "bg-white text-[#2e3192] shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:text-slate-800"}`}>
      {label}
    </button>
  );

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[linear-gradient(135deg,#f4f8ff_0%,#ffffff_48%,#f1f6ff_100%)] px-4 py-8 sm:px-6">
      <div className="pointer-events-none absolute -left-28 -top-32 h-80 w-80 rounded-full bg-[#fdd803]/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-[#2e3192]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-[#ed1b24]/10 blur-3xl" />

      <Card className="pop-in relative grid w-full max-w-5xl rounded-3xl border border-white/80 bg-white shadow-[0_24px_80px_-28px_rgba(30,64,175,0.28)] md:min-h-[610px] md:grid-cols-[0.92fr_1.08fr] gap-0 rounded-3xl">
        <div aria-hidden className="absolute inset-x-0 top-0 z-20 flex h-1.5 overflow-hidden rounded-t-3xl"><span className="flex-[3] bg-[#2e3192]" /><span className="flex-1 bg-[#fdd803]" /><span className="flex-1 bg-[#ed1b24]" /></div>
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#2e3192] via-[#272a80] to-[#1c1e5e] p-10 text-white md:flex lg:p-12">
          <div className="absolute -right-24 top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="absolute -right-12 top-36 h-48 w-48 rounded-full border border-white/10" />
          {/* Faint hospital cross, echoing the cross in the RMBGH logo */}
          <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute -bottom-14 -right-14 h-72 w-72 fill-white/[0.06]">
            <path d="M35 0h30v35h35v30H65v35H35V65H0V35h35z" />
          </svg>
          <div className="relative z-10 flex items-center gap-3">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white p-1.5 shadow-lg">
              <Logo size={44} />
            </div>
            <div>
              <div className="text-sm font-bold tracking-[0.18em]">RMBGH</div>
              <div className="mt-0.5 text-xs text-blue-100">Rosario Maclang Bautista General Hospital</div>
            </div>
          </div>

          <div className="relative z-10 my-12">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-50">
              <span className="h-2 w-2 rounded-full bg-[#fdd803]" /> Hospital IT Support Portal
            </div>
            <h1 className="max-w-md text-4xl font-semibold leading-tight tracking-tight lg:text-[2.7rem]">IT support, made <span className="text-[#fdd803]">simple.</span></h1>
            <div aria-hidden className="mt-5 flex h-1 w-20 overflow-hidden rounded-full"><span className="flex-[2] bg-white" /><span className="flex-1 bg-[#fdd803]" /><span className="flex-1 bg-[#ed1b24]" /></div>
            <p className="mt-5 max-w-sm text-sm leading-6 text-blue-50">Submit a service request, follow its progress, and stay connected with the hospital IT team.</p>
            <div className="mt-8 space-y-4 text-sm text-blue-50">
              <div className="flex items-center gap-3"><CheckCircle2 size={17} className="text-[#fdd803]" /> Submit and track IT concerns</div>
              <div className="flex items-center gap-3"><CheckCircle2 size={17} className="text-[#fdd803]" /> Receive updates on your requests</div>
              <div className="flex items-center gap-3"><CheckCircle2 size={17} className="text-[#fdd803]" /> Keep support requests in one place</div>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2 text-xs text-blue-100"><Building2 size={14} /> Quezon City · Philippines</div>
        </aside>

        <div className="flex items-center justify-center p-6 sm:p-10 lg:p-14">
          <div className="w-full max-w-md">
            <div className="mb-8 flex flex-col items-center text-center md:hidden">
              <div className="grid h-20 w-20 place-items-center rounded-2xl border border-[#2e3192]/15 bg-white p-2 shadow-sm"><Logo size={64} /></div>
              <div className="mt-3 text-xl font-bold tracking-tight text-slate-900">RMBGH</div>
              <div className="text-xs text-slate-500">IT Service Request Portal</div>
            </div>

            {welcome ? (
              <div className="py-5 text-center">
                <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><CheckCircle2 size={34} /></div>
                <p className="text-sm font-medium text-slate-600">{welcome.existing ? "Welcome back! This is your username:" : "Your account is ready. Your username is:"}</p>
                <div className="mt-4 rounded-2xl border border-[#fdd803]/60 bg-[#fdd803]/15 px-4 py-5 text-2xl font-bold tracking-widest text-[#2e3192]">{String(welcome.user.username || "").toUpperCase()}</div>
                <p className="mt-4 text-xs leading-5 text-slate-500">There's no password, so keep your username somewhere safe. You'll use it to sign in next time.</p>
                <Button className="mt-7 h-12 w-full rounded-xl bg-[#2e3192] text-white hover:bg-[#24276f]" onClick={() => onEnter(welcome)}>Continue <ArrowRight size={16} /></Button>
              </div>
            ) : (
              <>
                <div className="mb-7">
                  <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#2e3192]">RMBGH · IT SERVICES</div>
                  <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{mode === "admin" ? "Administrator sign in" : mode === "register" ? "Create your account" : "Welcome back"}</h2>
                  <p className="mt-1.5 text-sm text-slate-500">{mode === "admin" ? "Sign in to manage the service request portal." : mode === "register" ? "Enter your details to get started." : "Sign in to view and manage your IT requests."}</p>
                </div>

                {mode === "admin" ? (
                  <form noValidate onSubmit={adminForm.handleSubmit((v) => run(() => onSignIn({ username: v.username.trim(), password: v.password })))}>
                    <div className="mb-5 flex items-center gap-2 rounded-xl bg-[#2e3192]/[0.07] px-3 py-3 text-sm font-semibold text-[#2e3192]"><ShieldCheck size={17} /> IT Admin / Super Admin</div>
                    <FormField id="username" label="Username" required error={adminForm.shown("username")}>
                      <Input {...adminForm.bind("username")} onChange={(e) => adminForm.set("username", e.target.value.toUpperCase())} autoFocus autoCapitalize="characters" autoComplete="username" placeholder="ENTER USERNAME" className={field} />
                    </FormField>
                    <FormField className="mt-4" id="password" label="Password" required error={adminForm.shown("password")}>
                      <PasswordInput {...adminForm.bind("password")} autoComplete="current-password" placeholder="Enter your password" className={field} />
                    </FormField>
                    <div className="mt-2 flex justify-end"><button type="button" onClick={() => setForgotOpen(true)} className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-[#2e3192]/[0.06] hover:text-[#24276f]"><KeyRound size={13} /> Forgot password?</button></div>
                    <Button type="submit" disabled={busy} className="mt-6 h-12 w-full rounded-xl bg-[#2e3192] text-white shadow-sm hover:bg-[#24276f]"><LogIn size={17} /> {busy ? "Signing in…" : "Sign in"}</Button>
                    <button type="button" onClick={() => { setMode("signin"); adminForm.set("password", ""); }} className="mt-5 w-full text-center text-sm font-medium text-slate-500 hover:text-[#2e3192]">← Back to employee sign in</button>
                  </form>
                ) : (
                  <>
                    <div className="mb-6 flex gap-1 rounded-xl bg-slate-100 p-1">{tab("signin", "Sign in")}{tab("register", "Create account")}</div>
                    {mode === "signin" ? (
                      <form noValidate onSubmit={signInForm.handleSubmit((v) => run(() => onSignIn({ username: v.username.trim() })))}>
                        <FormField id="username" label="Username" required error={signInForm.shown("username")}>
                          <Input {...signInForm.bind("username")} onChange={(e) => signInForm.set("username", e.target.value.toUpperCase())} autoFocus autoCapitalize="characters" autoComplete="username" placeholder="e.g. JDELACRUZ" className={field} />
                        </FormField>
                        <Button type="submit" disabled={busy} className="mt-6 h-12 w-full rounded-xl bg-[#2e3192] text-white shadow-sm hover:bg-[#24276f]"><LogIn size={17} /> {busy ? "Signing in…" : "Sign in"}</Button>
                        <p className="mt-4 text-center text-xs text-slate-500">Use the uppercase username provided when you created your account.</p>
                      </form>
                    ) : (
                      <form noValidate onSubmit={regForm.handleSubmit((v) => run(async () => { const res = await onRegister({ first_name: v.first_name.trim(), middle_name: v.middle_name.trim(), last_name: v.last_name.trim(), department: v.department.trim() }); if (res) setWelcome(res); }))}>
                        <div className="grid grid-cols-2 gap-3">
                          <FormField id="first_name" label="First name" required error={regForm.shown("first_name")}>
                            <Input {...regForm.bind("first_name")} autoFocus autoComplete="given-name" placeholder="First name" className={field} />
                          </FormField>
                          <FormField id="last_name" label="Last name" required error={regForm.shown("last_name")}>
                            <Input {...regForm.bind("last_name")} autoComplete="family-name" placeholder="Last name" className={field} />
                          </FormField>
                        </div>
                        <FormField className="mt-4" id="middle_name" label={<>Middle name <span className="font-normal text-slate-400">(optional)</span></>} error={regForm.shown("middle_name")}>
                          <Input {...regForm.bind("middle_name")} autoComplete="additional-name" placeholder="Enter middle name if applicable" className={field} />
                        </FormField>
                        <FormField className="mt-4" id="department" label="Department" required error={regForm.shown("department")}>
                          <Input {...regForm.bind("department")} placeholder="Type your department" autoComplete="organization" maxLength={120} className={field} />
                        </FormField>
                        <div className="mt-4 min-h-5 text-xs text-slate-500">{preview && <>Your username will be <b className="font-bold tracking-wide text-[#2e3192]">{preview}</b></>}</div>
                        <Button type="submit" disabled={busy} className="mt-3 h-12 w-full rounded-xl bg-[#2e3192] text-white shadow-sm hover:bg-[#24276f]"><UserPlus size={17} /> {busy ? "Creating…" : "Create account"}</Button>
                      </form>
                    )}
                    <button type="button" onClick={() => { setMode("admin"); adminForm.set("password", ""); }} className="mt-7 flex w-full items-center justify-center gap-2 border-t border-slate-100 pt-5 text-sm text-slate-500 transition hover:text-[#2e3192]"><ShieldCheck size={15} /> IT Admin Login</button>
                  </>
                )}
              </>
            )}
            <div className="mt-7 flex items-center justify-center gap-2 text-[11px] text-slate-400"><Headset size={13} /> RMBGH Information Technology Department</div>
          </div>
        </div>
      </Card>
      {forgotOpen && <ForgotPasswordDialog onClose={() => setForgotOpen(false)} />}
      <p className="absolute bottom-6 left-0 right-0 px-4 text-center text-[11px] text-slate-400">Authorized hospital personnel only</p>
    </main>
  );
}
