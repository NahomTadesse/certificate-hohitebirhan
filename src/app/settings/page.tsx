"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import Cookies from "js-cookie";
import { CheckCircle2, Circle, Eye, EyeOff, Globe, KeyRound, Loader2, ShieldCheck } from "lucide-react";

import DashboardLayout from "../dashboard/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { changePassword, fetchMyProfile, updateMyProfile } from "@/services/profileService";
import { getCurrentUser } from "@/services/authService";
import { changeLanguage } from "@/services/i18next";
import { EMAIL_PATTERN, PHONE_PATTERN, apiErrorMessage, passwordRules } from "@/utils/passwordRules";
import BrandingSettingsCard from "@/components/BrandingSettingsCard";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "am", label: "አማርኛ" },
];

export default function SettingsPage() {
  const { t, i18n } = useTranslation();

  // Branding can only be changed by admins (the backend enforces this too)
  const [isAdmin, setIsAdmin] = useState(false);
  const adminRole = (role?: string | null) => {
    const r = (role || "").toUpperCase();
    return r === "ADMIN" || r === "SUPER_ADMINISTRATOR" || r === "SUPER_ADMIN";
  };
  useEffect(() => {
    // the role saved at sign-in (any of the places the login page stores it)
    let saved = Cookies.get("user_role") || getCurrentUser()?.role || "";
    try {
      saved = saved || JSON.parse(Cookies.get("user_login") || "{}")?.role || "";
    } catch {
      /* ignore */
    }
    if (adminRole(saved)) setIsAdmin(true);
  }, []);

  // ── language ──
  const [lang, setLang] = useState("en");
  useEffect(() => setLang(Cookies.get("selectedLanguage") || i18n.language || "en"), [i18n.language]);
  const pickLanguage = async (code: string) => {
    setLang(code);
    changeLanguage(code);
    Cookies.set("selectedLanguage", code, { expires: 365 });
    // also saved on the account, so it follows the user to other devices
    updateMyProfile({ language: code }).catch(() => undefined);
  };

  // ── recovery contacts ──
  const [loading, setLoading] = useState(true);
  const [names, setNames] = useState({ firstName: "", lastName: "" });
  const [contacts, setContacts] = useState({ email: "", phoneNumber: "" });
  const [savedContacts, setSavedContacts] = useState({ email: "", phoneNumber: "" });
  const [savingContacts, setSavingContacts] = useState(false);
  useEffect(() => {
    fetchMyProfile()
      .then((res: any) => {
        const d = res?.data ?? res ?? {};
        if (adminRole(d.role)) setIsAdmin(true);
        setNames({ firstName: d.firstName || d.firstname || "", lastName: d.lastName || d.lastname || "" });
        const c = { email: d.email || "", phoneNumber: d.phoneNumber || "" };
        setContacts(c);
        setSavedContacts(c);
      })
      .catch(() => {
        const u = getCurrentUser();
        if (u) {
          const c = { email: u.email || "", phoneNumber: u.phone || "" };
          setContacts(c);
          setSavedContacts(c);
        }
      })
      .finally(() => setLoading(false));
  }, []);
  const emailBad = !EMAIL_PATTERN.test(contacts.email.trim());
  const phoneBad = !PHONE_PATTERN.test(contacts.phoneNumber.replace(/[\s-]/g, ""));
  const contactsChanged =
    contacts.email.trim() !== savedContacts.email || contacts.phoneNumber.trim() !== savedContacts.phoneNumber;
  const saveContacts = async () => {
    setSavingContacts(true);
    try {
      const payload = { email: contacts.email.trim(), phoneNumber: contacts.phoneNumber.replace(/[\s-]/g, "") };
      const res: any = await updateMyProfile(payload);
      if (res && res.success === false) throw new Error(res.message);
      setSavedContacts(payload);
      setContacts(payload);
      toast.success(t("Recovery contacts saved."));
    } catch (e) {
      toast.error(apiErrorMessage(e) || t("Could not save your email and phone."));
    } finally {
      setSavingContacts(false);
    }
  };

  // ── password ──
  const [pw, setPw] = useState({ current: "", next: "", repeat: "" });
  const [show, setShow] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const personal = useMemo(
    () => [names.firstName, names.lastName, contacts.email.split("@")[0], contacts.phoneNumber].filter(Boolean),
    [names, contacts]
  );
  const rules = passwordRules(pw.next, personal);
  const pwReady =
    !!pw.current && rules.every((r) => r.ok) && pw.next === pw.repeat && pw.next !== pw.current && !savingPw;
  const savePassword = async () => {
    setSavingPw(true);
    try {
      const res: any = await changePassword({
        userId: getCurrentUser()?.userId || "",
        oldPassword: pw.current,
        newPassword: pw.next,
      });
      if (res && typeof res.code === "number" && res.code >= 400) throw new Error(res.message);
      setPw({ current: "", next: "", repeat: "" });
      toast.success(t("Password changed."));
    } catch (e) {
      toast.error(apiErrorMessage(e) || t("Could not change the password"));
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("Settings")}</h1>
          <p className="text-sm text-muted-foreground">{t("Language, password and account recovery.")}</p>
        </div>

        {isAdmin && <BrandingSettingsCard />}

        {/* Language */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Globe className="h-4 w-4 text-primary" /> {t("Language")}
            </CardTitle>
            <CardDescription>{t("The language of the dashboard.")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 sm:max-w-sm">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => pickLanguage(l.code)}
                  className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    lang === l.code ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recovery contacts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-primary" /> {t("Recovery contacts")}
            </CardTitle>
            <CardDescription>
              {t("If you forget your password, a temporary one is sent to this email and phone.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> {t("Loading...")}
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="settings-email">{t("Email")} *</Label>
                    <Input
                      id="settings-email"
                      type="email"
                      autoComplete="email"
                      value={contacts.email}
                      onChange={(e) => setContacts({ ...contacts, email: e.target.value })}
                      className={contacts.email && emailBad ? "border-destructive" : ""}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="settings-phone">{t("Phone Number")} *</Label>
                    <Input
                      id="settings-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+251912345678"
                      value={contacts.phoneNumber}
                      onChange={(e) => setContacts({ ...contacts, phoneNumber: e.target.value })}
                      className={contacts.phoneNumber && phoneBad ? "border-destructive" : ""}
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button onClick={saveContacts} disabled={!contactsChanged || emailBad || phoneBad || savingContacts}>
                    {savingContacts && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {t("Save")}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Password */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4 text-primary" /> {t("Change password")}
            </CardTitle>
            <CardDescription>{t("You stay signed in on this device after changing it.")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="settings-current">{t("Current password")} *</Label>
              <Input
                id="settings-current"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                value={pw.current}
                onChange={(e) => setPw({ ...pw, current: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="settings-new">{t("New password")} *</Label>
                <div className="relative">
                  <Input
                    id="settings-new"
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
                <Label htmlFor="settings-repeat">{t("Repeat new password")} *</Label>
                <Input
                  id="settings-repeat"
                  type={show ? "text" : "password"}
                  autoComplete="new-password"
                  value={pw.repeat}
                  onChange={(e) => setPw({ ...pw, repeat: e.target.value })}
                  className={pw.repeat && pw.repeat !== pw.next ? "border-destructive" : ""}
                />
              </div>
            </div>
            {pw.repeat && pw.repeat !== pw.next && (
              <p className="text-xs text-destructive">{t("The passwords do not match.")}</p>
            )}
            {pw.next && pw.next === pw.current && (
              <p className="text-xs text-destructive">{t("The new password must be different from the current one.")}</p>
            )}
            <ul className="grid grid-cols-1 gap-1 rounded-lg border bg-muted/40 p-3 text-xs sm:grid-cols-3">
              {rules.map((r) => (
                <li key={r.key} className={`flex items-center gap-1.5 ${r.ok ? "text-emerald-700" : "text-muted-foreground"}`}>
                  {r.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                  {t(r.label)}
                </li>
              ))}
            </ul>
            <div className="flex justify-end">
              <Button onClick={savePassword} disabled={!pwReady}>
                {savingPw && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t("Change password")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
