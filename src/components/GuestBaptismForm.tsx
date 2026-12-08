"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SearchableSelect from "@/components/SearchableSelect";
import PhoneInput from "@/components/PhoneInput";
import DualDateInput, { formatEthiopian } from "@/components/DualDateInput";
import { fetchOriginChurches, generateManualCertificate, OriginChurchOption } from "@/services/certificateService";
import { manualToCertificateRecord } from "@/utils/manualCertificate";
import { getPhoneValidationError } from "@/utils/phone";

interface GuestBaptismFormProps {
  /** priests for the "Baptizing Priest" dropdown (same list the member form uses) */
  fathers: { id: string; fullName: string; churchName?: string }[];
  /** called with the certificate record ready for <CertificatePaper type="BAPTISM" /> */
  onIssued: (record: Record<string, unknown>) => void;
}

const MIN_DAYS = { MALE: 40, FEMALE: 80 } as const;

/** "ሰላም ተስፋዬ በቀለ" -> first / middle / last */
const splitName = (full: string) => {
  const w = full.trim().split(/\s+/).filter(Boolean);
  return {
    first: w[0] || "",
    middle: w.length > 2 ? w.slice(1, -1).join(" ") : "",
    last: w.length > 1 ? w[w.length - 1] : "",
  };
};

const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

/**
 * Baptism certificate for someone who is not a registered member (a guest).
 * Saved through POST /api/certificates/manual; the church comes from the dropdown so
 * its name and address are filled by the backend.
 */
export default function GuestBaptismForm({ fathers, onIssued }: GuestBaptismFormProps) {
  const { t } = useTranslation();
  const [churches, setChurches] = useState<OriginChurchOption[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [fatherTouched, setFatherTouched] = useState(false);
  const [f, setF] = useState({
    fullNameAm: "",
    fullNameEn: "",
    christianName: "",
    gender: "" as "" | "MALE" | "FEMALE",
    fatherFullName: "",
    phoneNumber: "",
    dateOfBirth: "",
    dateOfBaptism: "",
    originChurchId: "",
    priestId: "",
  });

  useEffect(() => {
    fetchOriginChurches()
      .then(setChurches)
      .catch(() => setChurches([]));
  }, []);

  const set = (k: keyof typeof f, v: string) => {
    setF((prev) => {
      const next = { ...prev, [k]: v };
      // Ethiopian naming: the father's full name is the person's middle + last name
      if (k === "fullNameAm" && !fatherTouched) {
        const n = splitName(v);
        next.fatherFullName = [n.middle, n.last].filter(Boolean).join(" ");
      }
      return next;
    });
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  const church = churches.find((c) => c.id === f.originChurchId);

  // 40 days for a boy, 80 for a girl
  const dateRuleError = useMemo(() => {
    if (!f.dateOfBirth || !f.dateOfBaptism || !f.gender) return "";
    const days = daysBetween(f.dateOfBirth, f.dateOfBaptism);
    if (days < 0) return t("Date of baptism cannot be before date of birth.");
    const min = MIN_DAYS[f.gender];
    return days < min
      ? t("Baptism must be at least {{min}} days after birth ({{days}} given).", { min, days })
      : "";
  }, [f.dateOfBirth, f.dateOfBaptism, f.gender, t]);

  const validate = () => {
    const e: Record<string, string> = {};
    const am = splitName(f.fullNameAm);
    const en = splitName(f.fullNameEn);
    if (!am.first || !am.last) e.fullNameAm = t("Enter at least the first name and father's name.");
    if (!en.first || !en.last) e.fullNameEn = t("Enter at least the first name and father's name.");
    if (!f.gender) e.gender = t("Gender is required");
    if (!f.fatherFullName.trim()) e.fatherFullName = t("Father's full name is required");
    if (!f.dateOfBirth) e.dateOfBirth = t("Date of birth is required");
    if (!f.dateOfBaptism) e.dateOfBaptism = t("Date of baptism is required");
    else if (dateRuleError) e.dateOfBaptism = dateRuleError;
    const phoneError = f.phoneNumber && f.phoneNumber.replace(/^\+\d{1,4}$/, "") ? getPhoneValidationError(f.phoneNumber) : null;
    if (phoneError) e.phoneNumber = phoneError;
    return e;
  };

  const submit = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).some((k) => e[k])) {
      toast.error(t("Please fill all required fields"));
      return;
    }
    const am = splitName(f.fullNameAm);
    const en = splitName(f.fullNameEn);
    const priest = fathers.find((p) => p.id === f.priestId);
    setSubmitting(true);
    try {
      const res = await generateManualCertificate({
        type: "BAPTISM",
        firstName: am.first,
        middleName: am.middle,
        lastName: am.last,
        firstNameEn: en.first,
        middleNameEn: en.middle,
        lastNameEn: en.last,
        gender: f.gender as "MALE" | "FEMALE",
        dateOfBirth: f.dateOfBirth,
        phoneNumber: f.phoneNumber.replace(/^\+\d{1,4}$/, ""),
        christianName: f.christianName,
        fatherFullName: f.fatherFullName.trim(),
        eventDate: f.dateOfBaptism,
        originChurchId: f.originChurchId || undefined,
        // church not chosen: the backend still needs a name
        originChurchName: f.originChurchId ? undefined : t("Not specified"),
        officiatingPriestName: priest?.fullName,
      });
      if (res && res.success === false) throw new Error(res.message);
      const saved = res?.data;
      if (saved) onIssued(manualToCertificateRecord(saved, "BAPTISM"));
      toast.success(t("Certificate generated successfully!"));
    } catch (err: unknown) {
      toast.error(err instanceof Error && err.message ? err.message : t("Certificate generation failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const err = (k: string) => (errors[k] ? <p className="text-xs text-destructive">{errors[k]}</p> : null);
  const bad = (k: string) => (errors[k] ? "border-destructive focus-visible:ring-destructive" : "");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>{t("Full Name (Amharic)")} *</Label>
          <Input value={f.fullNameAm} onChange={(e) => set("fullNameAm", e.target.value)} placeholder="ሰላም ተስፋዬ በቀለ" className={bad("fullNameAm")} />
          {err("fullNameAm")}
        </div>
        <div className="space-y-1.5">
          <Label>{t("Full Name (English)")} *</Label>
          <Input value={f.fullNameEn} onChange={(e) => set("fullNameEn", e.target.value)} placeholder="Selam Tesfaye Bekele" className={bad("fullNameEn")} />
          {err("fullNameEn")}
        </div>
        <div className="space-y-1.5">
          <Label>{t("Christian Name")}</Label>
          <Input value={f.christianName} onChange={(e) => set("christianName", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>{t("Gender")} *</Label>
          <Select value={f.gender} onValueChange={(v) => set("gender", v)}>
            <SelectTrigger className={bad("gender")}>
              <SelectValue placeholder={t("Select gender")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MALE">{t("Male")}</SelectItem>
              <SelectItem value="FEMALE">{t("Female")}</SelectItem>
            </SelectContent>
          </Select>
          {err("gender")}
        </div>
        <div className="space-y-1.5">
          <Label>{t("Father's Full Name")} *</Label>
          <Input
            value={f.fatherFullName}
            onChange={(e) => {
              setFatherTouched(true);
              set("fatherFullName", e.target.value);
            }}
            className={bad("fatherFullName")}
          />
          {err("fatherFullName")}
        </div>
        <div className="space-y-1.5">
          <PhoneInput className="space-y-1.5 [&>label]:mb-0" label={t("Phone")} value={f.phoneNumber} onChange={(v) => set("phoneNumber", v)} />
          {err("phoneNumber")}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>{t("Date of Birth")} *</Label>
        <DualDateInput value={f.dateOfBirth} onChange={(v) => set("dateOfBirth", v)} max={new Date().toISOString().slice(0, 10)} />
        {err("dateOfBirth")}
      </div>

      <div className="space-y-1.5">
        <Label>
          {t("Date of Baptism")} *{" "}
          {f.dateOfBaptism && <span className="font-normal text-muted-foreground">· {formatEthiopian(f.dateOfBaptism)} ዓ.ም.</span>}
        </Label>
        <DualDateInput value={f.dateOfBaptism} onChange={(v) => set("dateOfBaptism", v)} min={f.dateOfBirth || undefined} />
        {errors.dateOfBaptism ? err("dateOfBaptism") : dateRuleError && <p className="text-xs text-destructive">{dateRuleError}</p>}
        {!errors.dateOfBaptism && !dateRuleError && f.gender && (
          <p className="text-xs text-muted-foreground">
            {t("At least {{min}} days after birth.", { min: MIN_DAYS[f.gender] })}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>{t("Church")}</Label>
          <SearchableSelect
            value={f.originChurchId}
            onChange={(v) => set("originChurchId", v)}
            options={churches.map((c) => ({ value: c.id, label: c.name }))}
            placeholder={t("Select a church")}
            searchPlaceholder={t("Search churches...")}
          />
          {church?.address && <p className="text-xs text-muted-foreground">{church.address}</p>}
        </div>
        <div className="space-y-1.5">
          <Label>{t("Baptizing Priest")}</Label>
          <SearchableSelect
            value={f.priestId}
            onChange={(v) => set("priestId", v)}
            options={fathers.map((p) => ({ value: p.id, label: p.fullName + (p.churchName ? ` — ${p.churchName}` : "") }))}
            placeholder={t("Select a priest")}
            searchPlaceholder={t("Search priests...")}
          />
        </div>
      </div>

      <Button onClick={submit} disabled={submitting} size="lg" className="w-full">
        {submitting ? t("Generating...") : t("Generate Certificate")}
      </Button>
    </div>
  );
}
