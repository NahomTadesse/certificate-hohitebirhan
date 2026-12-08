"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import Link from "next/link";
import { User, KeyRound, CheckCircle2, Circle } from "lucide-react";

import DashboardLayout from "../dashboard/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import PhoneInput from "@/components/PhoneInput";
import { getPhoneValidationError } from "@/utils/phone";
import { fetchMyProfile, updateMyProfile, changePassword } from "@/services/profileService";
import { apiErrorMessage, passwordRules } from "@/utils/passwordRules";
import { useTranslation } from "react-i18next";

// Uses the signed-in user's own endpoints (GET /api/v1/auth/profile, PUT /api/v1/auth/Update/profile,
// POST /api/v1/auth/change-password) - the backend knows who you are from the token, so no user id is needed.
export default function ProfilePage() {
  const { t } = useTranslation();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [details, setDetails] = useState({ firstName: "", lastName: "", phoneNumber: "" });
  const [email, setEmail] = useState("");

  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    fetchMyProfile()
      .then((res: any) => {
        const d = res?.data ?? res ?? {};
        setDetails({
          firstName: d.firstname || d.firstName || "",
          lastName: d.lastname || d.lastName || "",
          phoneNumber: d.phoneNumber || "",
        });
        setEmail(d.email || "");
      })
      .catch((err) => toast.error(apiErrorMessage(err) || t("Failed to load profile")))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveDetails = async () => {
    const phoneError = getPhoneValidationError(details.phoneNumber);
    if (phoneError) {
      toast.error(phoneError);
      return;
    }
    setSaving(true);
    try {
      const res: any = await updateMyProfile({
        firstName: details.firstName.trim(),
        lastName: details.lastName.trim(),
        phoneNumber: details.phoneNumber.replace(/[\s-]/g, ""),
      });
      if (res && res.success === false) throw new Error(res.message);
      toast.success(t("Profile updated successfully"));
    } catch (err) {
      toast.error(apiErrorMessage(err) || t("Failed to update profile"));
    } finally {
      setSaving(false);
    }
  };

  const personal = useMemo(
    () => [details.firstName, details.lastName, email.split("@")[0], details.phoneNumber].filter(Boolean),
    [details, email]
  );
  const rules = passwordRules(passwordForm.newPassword, personal);
  const passwordReady =
    !!passwordForm.oldPassword &&
    rules.every((r) => r.ok) &&
    passwordForm.newPassword === passwordForm.confirmPassword &&
    passwordForm.newPassword !== passwordForm.oldPassword;

  const handleChangePassword = async () => {
    setChangingPassword(true);
    try {
      const res: any = await changePassword({
        userId: "", // set by the backend from the token
        oldPassword: passwordForm.oldPassword,
        newPassword: passwordForm.newPassword,
      });
      if (res && typeof res.code === "number" && res.code >= 400) throw new Error(res.message);
      toast.success(t("Password changed successfully"));
      setPasswordForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(apiErrorMessage(err) || t("Failed to change password"));
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6 max-w-3xl">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <User className="h-7 w-7" /> {t("My Profile")}
          </h1>
          <p className="text-muted-foreground">{t("View and update your account details")}</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{t("Personal Information")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              <p className="text-sm text-muted-foreground">{t("Loading...")}</p>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label>{t("First Name")}</Label>
                    <Input
                      value={details.firstName}
                      onChange={(e) => setDetails({ ...details, firstName: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>{t("Last Name")}</Label>
                    <Input
                      value={details.lastName}
                      onChange={(e) => setDetails({ ...details, lastName: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <Label>{t("Email")}</Label>
                  <Input value={email} disabled />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("Email and phone are used to recover your account.")}{" "}
                    <Link href="/settings" className="text-primary hover:underline">
                      {t("Change in Settings")}
                    </Link>
                  </p>
                </div>
                <PhoneInput
                  label={t("Phone Number")}
                  value={details.phoneNumber}
                  onChange={(v) => setDetails({ ...details, phoneNumber: v })}
                />
                <div className="flex justify-end">
                  <Button onClick={handleSaveDetails} disabled={saving}>
                    {saving ? t("Saving...") : t("Save Changes")}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5" /> {t("Change Password")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>{t("Current Password")}</Label>
              <Input
                type="password"
                value={passwordForm.oldPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>{t("New Password")}</Label>
                <Input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                />
              </div>
              <div>
                <Label>{t("Confirm New Password")}</Label>
                <Input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                />
              </div>
            </div>
            {passwordForm.confirmPassword && passwordForm.confirmPassword !== passwordForm.newPassword && (
              <p className="text-xs text-destructive">{t("The passwords do not match.")}</p>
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
              <Button onClick={handleChangePassword} disabled={changingPassword || !passwordReady}>
                {changingPassword ? t("Updating...") : t("Update Password")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
