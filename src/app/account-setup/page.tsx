"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getCookie } from "cookies-next";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CheckCircle2, Circle, Eye, EyeOff, Loader2, LogOut, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { changePassword, fetchMyProfile, updateMyProfile } from "@/services/profileService";
import { ACCOUNT_SETUP_COOKIE, clearAccountSetup, getCurrentUser, logoutUser } from "@/services/authService";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;
const PHONE = /^\+?[0-9]{9,15}$/;

/** Same rules as the backend (AuthenticationService.passwordProblem). */
const passwordRules = (pw: string, personal: string[]) => [
  { key: "len", label: "At least 8 characters", ok: pw.length >= 8 },
  { key: "upper", label: "An uppercase letter", ok: /[A-Z]/.test(pw) },
  { key: "lower", label: "A lowercase letter", ok: /[a-z]/.test(pw) },
  { key: "digit", label: "A number", ok: /[0-9]/.test(pw) },
  { key: "symbol", label: "A symbol (e.g. ! @ # $)", ok: /[^A-Za-z0-9\s]/.test(pw) },
  {
    key: "personal",
    label: "Not your name, email or phone",
    ok: !!pw && !personal.some((p) => p.length >= 4 && pw.toLowerCase().includes(p.toLowerCase())),
  },
];

function AccountSetup() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useSearchParams();
  const next = (() => {
    const n = params?.get("next") || "";
    return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/account-setup") ? n : "/dashboard";
  })();

  // read on the client only (the cookie is not part of the server render)
  const [steps, setSteps] = useState<string | null>(null);
  useEffect(() => setSteps(String(getCookie(ACCOUNT_SETUP_COOKIE) || "")), []);
  const needPassword = !!steps?.includes("password");
  const needProfile = !!steps?.includes("profile");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({ firstName: "", lastName: "", email: "", phoneNumber: "" });
  const [pw, setPw] = useState({ current: "", next: "", repeat: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (steps === null) return;
    // nothing left to do (e.g. opened the page by hand) → continue
    if (!needPassword && !needProfile) {
      router.replace(next);
      return;
    }
    fetchMyProfile()
      .then((res: any) => {
        const d = res?.data ?? res ?? {};
        setProfile({
          firstName: d.firstName || d.firstname || "",
          lastName: d.lastName || d.lastname || "",
          email: d.email || "",
          phoneNumber: d.phoneNumber || "",
        });
      })
      .catch(() => {
        const u = getCurrentUser();
        if (u) setProfile((p) => ({ ...p, email: u.email || "", phoneNumber: u.phone || "" }));
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps]);

  const personal = useMemo(
    () =>
      [profile.firstName, profile.lastName, profile.email.split("@")[0], profile.phoneNumber].filter(Boolean) as string[],
    [profile]
  );
  const rules = passwordRules(pw.next, personal);
  const emailBad = needProfile && !EMAIL.test(profile.email.trim());
  const phoneBad = needProfile && !PHONE.test(profile.phoneNumber.replace(/[\s-]/g, ""));
  const passwordBad =
    needPassword && (!pw.current || rules.some((r) => !r.ok) || pw.next !== pw.repeat || pw.next === pw.current);
  const canSave = !loading && !saving && !emailBad && !phoneBad && !passwordBad;

  const messageOf = (e: any) => {
    try {
      return JSON.parse(e?.message || "")?.message || e?.message;
    } catch {
      return e?.message;
    }
  };

  const save = async () => {
    setError("");
    setSaving(true);
    try {
      if (needProfile) {
        const res: any = await updateMyProfile({
          email: profile.email.trim(),
          phoneNumber: profile.phoneNumber.replace(/[\s-]/g, ""),
        });
        if (res && res.success === false) throw new Error(res.message || t("Could not save your email and phone."));
      }
      if (needPassword) {
        const user = getCurrentUser();
        const res: any = await changePassword({ userId: user?.userId || "", oldPassword: pw.current, newPassword: pw.next });
        if (res && typeof res.code === "number" && res.code >= 400) throw new Error(res.message);
      }
      clearAccountSetup();
      toast.success(t("Your account is ready."));
      router.replace(next);
    } catch (e: any) {
      setError(messageOf(e) || t("Something went wrong. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10">
            <ShieldCheck className="h-6 w-6 text-primary" />
          </div>
          <CardTitle>{t("Finish setting up your account")}</CardTitle>
          <CardDescription>
            {needPassword
              ? t("You signed in with a temporary password. Choose your own password to continue.")
              : t("Add your email and phone number. They are used to recover your account if you forget your password.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("Loading...")}
            </p>
          ) : (
            <>
              {needProfile && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("Recovery contacts")}</p>
                  <div className="space-y-1.5">
                    <Label>{t("Email")} *</Label>
                    <Input
                      type="email"
                      autoComplete="email"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      className={profile.email && emailBad ? "border-destructive" : ""}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Phone Number")} *</Label>
                    <Input
                      type="tel"
                      autoComplete="tel"
                      placeholder="+251912345678"
                      value={profile.phoneNumber}
                      onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })}
                      className={profile.phoneNumber && phoneBad ? "border-destructive" : ""}
                    />
                  </div>
                </div>
              )}

              {needPassword && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("New password")}</p>
                  <div className="space-y-1.5">
                    <Label>{t("Temporary password")} *</Label>
                    <Input
                      type={show ? "text" : "password"}
                      autoComplete="current-password"
                      value={pw.current}
                      onChange={(e) => setPw({ ...pw, current: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("New password")} *</Label>
                    <div className="relative">
                      <Input
                        type={show ? "text" : "password"}
                        autoComplete="new-password"
                        value={pw.next}
                        onChange={(e) => setPw({ ...pw, next: e.target.value })}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShow((s) => !s)}
                        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
                        aria-label={show ? t("Hide passwords") : t("Show passwords")}
                      >
                        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Repeat new password")} *</Label>
                    <Input
                      type={show ? "text" : "password"}
                      autoComplete="new-password"
                      value={pw.repeat}
                      onChange={(e) => setPw({ ...pw, repeat: e.target.value })}
                      className={pw.repeat && pw.repeat !== pw.next ? "border-destructive" : ""}
                    />
                    {pw.repeat && pw.repeat !== pw.next && (
                      <p className="text-xs text-destructive">{t("The passwords do not match.")}</p>
                    )}
                    {pw.next && pw.next === pw.current && (
                      <p className="text-xs text-destructive">{t("Choose a password different from the temporary one.")}</p>
                    )}
                  </div>
                  <ul className="grid grid-cols-1 gap-1 rounded-lg border bg-muted/40 p-3 text-xs sm:grid-cols-2">
                    {rules.map((r) => (
                      <li key={r.key} className={`flex items-center gap-1.5 ${r.ok ? "text-emerald-700" : "text-muted-foreground"}`}>
                        {r.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                        {t(r.label)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {error && <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}

              <Button className="w-full" onClick={save} disabled={!canSave}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {t("Save and continue")}
              </Button>
              <button
                type="button"
                onClick={logoutUser}
                className="flex w-full items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
              >
                <LogOut className="h-4 w-4" /> {t("Sign out")}
              </button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AccountSetupPage() {
  return (
    <Suspense fallback={null}>
      <AccountSetup />
    </Suspense>
  );
}
