"use client";

import { ReactNode, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Award, Loader2, MapPin, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SearchableSelect from "@/components/SearchableSelect";
import PhoneInput from "@/components/PhoneInput";
import FormSection from "@/components/FormSection";
import DualDateInput, { formatEthiopian } from "@/components/DualDateInput";
import {
  CertificateType,
  ManualCertificatePayload,
  OriginChurchOption,
  fetchOriginChurches,
  generateManualCertificate,
} from "@/services/certificateService";
import { fetchFathersForDropdown } from "@/services/fatherService";
import { manualToCertificateRecord } from "@/utils/manualCertificate";
import { getPhoneValidationError } from "@/utils/phone";

export const MANUAL_TYPE_LABELS: Record<CertificateType, string> = {
  BAPTISM: "Baptism Certificate",
  BIRTH: "Birth Certificate",
  DEATH: "Death Certificate",
  WEDDING: "Wedding Certificate",
};

const EVENT_DATE_LABELS: Record<CertificateType, string> = {
  BAPTISM: "Date of Baptism",
  BIRTH: "Date of Birth (event)",
  DEATH: "Date of Death",
  WEDDING: "Date of Marriage",
};

const ADULT_AGE = 18;
const MIN_BAPTISM_DAYS = { MALE: 40, FEMALE: 80 } as const;
const OTHER = "__other__";

type Priest = { id: string; fullName: string; churchName?: string };

const emptyForm = (type: CertificateType): ManualCertificatePayload => ({
  type,
  firstName: "",
  middleName: "",
  lastName: "",
  firstNameEn: "",
  middleNameEn: "",
  lastNameEn: "",
  gender: "MALE",
  dateOfBirth: "",
  phoneNumber: "",
  christianName: "",
  namePrefixLabel: "",
  motherName: "",
  placeOfBirth: "",
  nationality: "",
  fatherFullName: "",
  godParentName: "",
  country: "",
  citizenship: "",
  originChurchId: "",
  originChurchName: "",
  originChurchAddress: "",
  officiatingPriestName: "",
  officiatingPriestRank: "",
  eventDate: "",
  receiptNumber: "",
  feeNote: "",
  notes: "",
  confirmDuplicate: false,
});

const ageOn = (dob: string, on = new Date()) => {
  const d = new Date(`${dob.slice(0, 10)}T00:00:00`);
  if (isNaN(d.getTime())) return null;
  let age = on.getFullYear() - d.getFullYear();
  if (on.getMonth() < d.getMonth() || (on.getMonth() === d.getMonth() && on.getDate() < d.getDate())) age--;
  return age;
};

const isBlankPhone = (p?: string) => !p || !p.replace(/^\+\d{1,4}$/, "").trim();

interface ManualCertificateFormProps {
  /** Types the user may choose from; one entry = fixed type (no type picker shown). */
  types: CertificateType[];
  defaultType?: CertificateType;
  /** Priests for the officiant dropdown; loaded here when not given. */
  priests?: Priest[];
  /** Typed origin-church name to start with (for a church that is not in the list). */
  defaultChurchName?: string;
  /** Called after a successful save with the record ready for the certificate preview. */
  onIssued: (result: { type: CertificateType; record: Record<string, unknown>; response: unknown }) => void;
  /** Extra buttons placed left of Generate (e.g. Cancel in a dialog). */
  secondaryAction?: ReactNode;
}

/**
 * The one form for certificates of people who are not registered members (guests),
 * for every type: baptism, wedding, death (and birth). Used by the Manual Certificate
 * dialog and by the "Guest" tab of Generate Certificate. Saves via POST /api/certificates/manual,
 * which records the certificate as holderType = GUEST.
 */
export default function ManualCertificateForm({
  types,
  defaultType,
  priests: priestsProp,
  defaultChurchName,
  onIssued,
  secondaryAction,
}: ManualCertificateFormProps) {
  const { t } = useTranslation();
  const initialType = defaultType && types.includes(defaultType) ? defaultType : types[0];
  const [form, setForm] = useState<ManualCertificatePayload>(() => emptyForm(initialType));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [churches, setChurches] = useState<OriginChurchOption[]>([]);
  // Always start with the church dropdown; "Church not in the list?" switches to typing it in.
  const [churchNotListed, setChurchNotListed] = useState(false);
  const [priests, setPriests] = useState<Priest[]>(priestsProp || []);
  const [priestChoice, setPriestChoice] = useState("");
  const [fatherTouched, setFatherTouched] = useState(false);

  // the type is fixed by the parent (e.g. Guest tab follows the selected certificate card)
  useEffect(() => {
    if (types.length === 1 && form.type !== types[0]) setForm((f) => ({ ...f, type: types[0] }));
  }, [types, form.type]);

  useEffect(() => {
    fetchOriginChurches().then(setChurches).catch(() => setChurches([]));
  }, []);

  /** Pick a church from the list: its English name (from the church record) fills the English field. */
  const pickChurch = (id: string) => {
    const ch = churches.find((c) => c.id === id);
    setForm((f) => ({ ...f, originChurchId: id, churchNameEn: ch?.nameEn || "" }));
    setErrors((e) => ({ ...e, church: "" }));
  };

  // Preselect the default church (e.g. the user's own church) once the list has loaded
  useEffect(() => {
    if (!defaultChurchName || !churches.length || form.originChurchId || churchNotListed) return;
    const match = churches.find((c) => c.name.trim().toLowerCase() === defaultChurchName.trim().toLowerCase());
    if (match) pickChurch(match.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [churches, defaultChurchName]);

  useEffect(() => {
    if (priestsProp) {
      setPriests(priestsProp);
      return;
    }
    fetchFathersForDropdown()
      .then((list) => setPriests((list || []) as Priest[]))
      .catch(() => setPriests([]));
  }, [priestsProp]);

  const type = form.type;
  const isWedding = type === "WEDDING";
  const isDeath = type === "DEATH";
  const isBaptism = type === "BAPTISM";
  const age = form.dateOfBirth ? ageOn(form.dateOfBirth) : null;
  const isAdult = age !== null && age >= ADULT_AGE;
  const church = churches.find((c) => c.id === form.originChurchId);

  const set = <K extends keyof ManualCertificatePayload>(key: K, value: ManualCertificatePayload[K]) => {
    setForm((f) => {
      const next = { ...f, [key]: value };
      // Ethiopian naming: father's full name = the holder's middle + last name
      if ((key === "middleName" || key === "lastName") && !fatherTouched) {
        next.fatherFullName = [next.middleName, next.lastName].filter(Boolean).join(" ");
      }
      return next;
    });
    if (errors[key as string]) setErrors((e) => ({ ...e, [key as string]: "" }));
  };

  // 40 days for a boy, 80 for a girl
  const baptismRuleError = useMemo(() => {
    if (!isBaptism || !form.dateOfBirth || !form.eventDate) return "";
    const days = Math.round((Date.parse(`${form.eventDate}T00:00:00Z`) - Date.parse(`${form.dateOfBirth}T00:00:00Z`)) / 86400000);
    if (days < 0) return t("Date of baptism cannot be before date of birth.");
    const min = MIN_BAPTISM_DAYS[form.gender];
    return days < min ? t("Baptism must be at least {{min}} days after birth ({{days}} given).", { min, days }) : "";
  }, [isBaptism, form.dateOfBirth, form.eventDate, form.gender, t]);

  const validate = () => {
    const e: Record<string, string> = {};
    const need = t("Required");
    if (!form.firstName?.trim()) e.firstName = need;
    if (!form.lastName?.trim()) e.lastName = need;
    if (!form.firstNameEn?.trim()) e.firstNameEn = need;
    if (!form.lastNameEn?.trim()) e.lastNameEn = need;
    if (!form.dateOfBirth) e.dateOfBirth = t("Date of birth is required");
    if (!form.eventDate) e.eventDate = t("This date is required");
    else if (baptismRuleError) e.eventDate = baptismRuleError;
    if (!form.originChurchId && !form.originChurchName?.trim()) e.church = t("Select the church, or enter it if it is not listed");
    if (!isDeath && !form.churchNameEn?.trim()) e.churchNameEn = t("Church name in English is printed on the certificate");
    if (isWedding && !form.spouseFullName?.trim()) e.spouseFullName = need;
    if (isWedding && !form.spouseFullNameEn?.trim()) e.spouseFullNameEn = need;
    if (isAdult && isBlankPhone(form.phoneNumber)) e.phoneNumber = t("Phone number is required for people 18 and over.");
    else if (!isBlankPhone(form.phoneNumber)) {
      const pe = getPhoneValidationError(form.phoneNumber || "");
      if (pe) e.phoneNumber = pe;
    }
    return e;
  };

  const reset = () => {
    setForm(emptyForm(type));
    setErrors({});
    setDuplicateWarning(null);
    setPriestChoice("");
    setFatherTouched(false);
    setChurchNotListed(false);
    const match = defaultChurchName
      ? churches.find((c) => c.name.trim().toLowerCase() === defaultChurchName.trim().toLowerCase())
      : undefined;
    if (match) setForm((f) => ({ ...emptyForm(type), originChurchId: match.id, churchNameEn: match.nameEn || "" }));
  };

  const submit = async (confirmDuplicate = false) => {
    const e = validate();
    setErrors(e);
    if (Object.values(e).some(Boolean)) {
      toast.error(t("Please fill in all required fields (*)"));
      return;
    }
    setSubmitting(true);
    try {
      const payload: ManualCertificatePayload = {
        ...form,
        phoneNumber: isBlankPhone(form.phoneNumber) ? "" : form.phoneNumber,
        originChurchId: churchNotListed ? undefined : form.originChurchId || undefined,
        originChurchName: churchNotListed ? form.originChurchName : undefined,
        originChurchAddress: churchNotListed ? form.originChurchAddress : undefined,
        confirmDuplicate,
      };
      const res = await generateManualCertificate(payload);
      if (res?.success === false) {
        if (/duplicate|already exist/i.test(res.message || "")) setDuplicateWarning(res.message || t("A similar certificate already exists."));
        else toast.error(res.message || t("Failed to generate certificate"));
        return;
      }
      toast.success(res?.message || t("Certificate generated successfully!"));
      const saved = (res as { data?: Record<string, unknown> })?.data;
      if (saved) {
        const kind = ((saved.type as CertificateType) || type) as CertificateType;
        onIssued({ type: kind, record: manualToCertificateRecord(saved, kind), response: res });
      }
      reset();
    } catch (err: unknown) {
      const msg = err instanceof Error && err.message ? err.message : t("Failed to generate certificate");
      if (/duplicate|already exist/i.test(msg)) setDuplicateWarning(msg);
      else toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // ── small field helpers ──
  const req = <span className="text-destructive">*</span>;
  const errText = (k: string) => (errors[k] ? <p className="text-xs text-destructive">{errors[k]}</p> : null);
  const bad = (k: string) => (errors[k] ? "border-destructive focus-visible:ring-destructive/30" : "");
  const textField = (key: keyof ManualCertificatePayload, label: string, opts: { required?: boolean; placeholder?: string } = {}) => (
    <div className="space-y-1.5">
      <Label>
        {t(label)} {opts.required && req}
      </Label>
      <Input
        value={(form[key] as string) || ""}
        onChange={(e) => set(key, e.target.value as never)}
        placeholder={opts.placeholder}
        className={bad(key as string)}
      />
      {errText(key as string)}
    </div>
  );
  /** Amharic value | English value, side by side */
  const pair = (am: keyof ManualCertificatePayload, en: keyof ManualCertificatePayload, label: string, required = false) => (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {textField(am, label, { required })}
      {textField(en, `${label} (English)`, { required })}
    </div>
  );

  return (
    <div className="space-y-6">
      {types.length > 1 && (
        <div className="space-y-1.5">
          <Label>{t("Certificate Type")} {req}</Label>
          <Select value={type} onValueChange={(v) => set("type", v as CertificateType)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {types.map((ty) => (
                <SelectItem key={ty} value={ty}>
                  {t(MANUAL_TYPE_LABELS[ty])}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* 1 ── the person ── */}
      <FormSection
        step={1}
        title={isWedding ? t("Groom or bride") : isDeath ? t("The deceased") : t("Person")}
        description={isWedding ? t("One spouse here; the other spouse in the next step.") : t("Names exactly as they should be printed.")}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {textField("firstName", "First Name", { required: true })}
          {textField("middleName", "Middle Name")}
          {textField("lastName", "Last Name", { required: true })}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {textField("firstNameEn", "First Name (English)", { required: true })}
          {textField("middleNameEn", "Middle Name (English)")}
          {textField("lastNameEn", "Last Name (English)", { required: true })}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>{t("Gender")} {req}</Label>
            <Select value={form.gender} onValueChange={(v) => set("gender", v as "MALE" | "FEMALE")}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MALE">{t("Male")}</SelectItem>
                <SelectItem value="FEMALE">{t("Female")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {textField("namePrefixLabel", "Name Prefix", { placeholder: "Ato / W/ro" })}
          <div className="space-y-1.5">
            <Label>{t("Father's Full Name")}</Label>
            <Input
              value={form.fatherFullName || ""}
              onChange={(e) => {
                setFatherTouched(true);
                set("fatherFullName", e.target.value);
              }}
            />
            {!fatherTouched && form.fatherFullName && (
              <p className="text-xs text-muted-foreground">{t("Filled from the name - edit if needed.")}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>
            {t("Date of Birth")} {req}
            {age !== null && (
              <span className="ml-2 font-normal text-muted-foreground">
                · {t("age")} {age} {isAdult ? `· ${t("18 and over")}` : `· ${t("Under 18")}`}
              </span>
            )}
          </Label>
          <DualDateInput
            value={form.dateOfBirth}
            onChange={(v) => set("dateOfBirth", v)}
            max={new Date().toISOString().slice(0, 10)}
            invalid={!!errors.dateOfBirth}
          />
          {errText("dateOfBirth")}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <PhoneInput
              className="space-y-1.5 [&>label]:mb-0"
              label={t("Phone Number")}
              required={isAdult}
              value={form.phoneNumber || ""}
              onChange={(v) => set("phoneNumber", v)}
            />
            {errors.phoneNumber
              ? errText("phoneNumber")
              : isAdult && <p className="text-xs text-muted-foreground">{t("Required because the person is 18 or older.")}</p>}
          </div>
        </div>

        {pair("christianName", "christianNameEn", "Christian Name")}

        {pair("motherName", "motherNameEn", "Mother's Name")}
        {pair("placeOfBirth", "placeOfBirthEn", "Place of Birth")}
        {pair("nationality", "nationalityEn", "Nationality")}
        {pair("citizenship", "citizenshipEn", "Citizenship")}
        {pair("country", "countryEn", "Country")}
        {isBaptism && pair("godParentName", "godParentNameEn", "God Parent's Name")}
      </FormSection>

      {/* 2 ── wedding: the other spouse + witnesses ── */}
      {isWedding && (
        <FormSection step={2} title={t("Spouse & witnesses")} description={t("The other spouse and up to three witnesses.")}>
          {pair("spouseFullName", "spouseFullNameEn", "Spouse Full Name", true)}
          {pair("spouseNationality", "spouseNationalityEn", "Spouse Nationality")}
          {pair("witness1Name", "witness1NameEn", "Witness 1")}
          {pair("witness2Name", "witness2NameEn", "Witness 2")}
          {pair("witness3Name", "witness3NameEn", "Witness 3")}
        </FormSection>
      )}

      {/* event, church, officiant */}
      <FormSection
        step={isWedding ? 3 : 2}
        title={t("Event & church")}
        description={t("Pick dates in either calendar - the other fills in.")}
      >
        <div className="space-y-1.5">
          <Label>
            {t(EVENT_DATE_LABELS[type])} {req}
            {form.eventDate && <span className="ml-2 font-normal text-muted-foreground">· {formatEthiopian(form.eventDate)} ዓ.ም.</span>}
          </Label>
          <DualDateInput
            value={form.eventDate}
            onChange={(v) => set("eventDate", v)}
            min={isBaptism && form.dateOfBirth ? form.dateOfBirth : undefined}
            max={isDeath ? new Date().toISOString().slice(0, 10) : undefined}
            invalid={!!errors.eventDate || !!baptismRuleError}
          />
          {errors.eventDate
            ? errText("eventDate")
            : baptismRuleError
            ? <p className="text-xs text-destructive">{baptismRuleError}</p>
            : isBaptism && (
                <p className="text-xs text-muted-foreground">
                  {t("At least {{min}} days after birth.", { min: MIN_BAPTISM_DAYS[form.gender] })}
                </p>
              )}
        </div>

        {isDeath && pair("burialPlace", "burialPlaceEn", "Burial Place")}

        <div className="space-y-1.5">
          <Label>
            {t("Church")} {req}
          </Label>
          {!churchNotListed ? (
            <>
              <SearchableSelect
                value={form.originChurchId || ""}
                onChange={pickChurch}
                options={churches.map((c) => ({ value: c.id, label: c.nameEn ? `${c.name} (${c.nameEn})` : c.name }))}
                placeholder={t("Select a church")}
                searchPlaceholder={t("Search churches...")}
              />
              {church?.address && (
                <p className="flex items-start gap-1 text-xs text-muted-foreground">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0" /> {church.address}
                </p>
              )}
            </>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                value={form.originChurchName || ""}
                onChange={(e) => {
                  set("originChurchName", e.target.value);
                  setErrors((er) => ({ ...er, church: "" }));
                }}
                placeholder={t("Church name")}
                className={bad("church")}
              />
              <Input
                value={form.originChurchAddress || ""}
                onChange={(e) => set("originChurchAddress", e.target.value)}
                placeholder={t("Church address")}
              />
            </div>
          )}
          {errText("church")}
          <button
            type="button"
            className="text-xs text-primary hover:underline"
            onClick={() => {
              setChurchNotListed((v) => !v);
              setForm((f) => ({ ...f, originChurchId: "", originChurchName: "", originChurchAddress: "", churchNameEn: "" }));
            }}
          >
            {churchNotListed ? t("Choose from the church list") : t("Church not in the list?")}
          </button>
          {textField("churchNameEn", "Church name (English)", {
            required: !isDeath,
            placeholder: churchNotListed ? undefined : t("Filled from the church record - type it if empty"),
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{isDeath ? t("Officiant") : isWedding ? t("Officiating Priest") : t("Baptizing Priest")}</Label>
            <SearchableSelect
              value={priestChoice}
              onChange={(v) => {
                setPriestChoice(v);
                const p = priests.find((x) => x.id === v);
                set("officiatingPriestName", v === OTHER ? "" : p?.fullName || "");
              }}
              options={[
                ...priests.map((p) => ({ value: p.id, label: p.fullName + (p.churchName ? ` — ${p.churchName}` : "") })),
                { value: OTHER, label: t("Other (type the name)") },
              ]}
              placeholder={t("Select a priest")}
              searchPlaceholder={t("Search priests...")}
            />
            {priestChoice === OTHER && (
              <Input
                value={form.officiatingPriestName || ""}
                onChange={(e) => set("officiatingPriestName", e.target.value)}
                placeholder={t("Priest's full name")}
              />
            )}
          </div>
          {textField("officiatingPriestRank", "Priest Rank", { placeholder: "ቀሲስ / Kesis" })}
        </div>
        {textField("officiatingPriestNameEn", "Priest Name (English)")}
      </FormSection>

      {/* fee & notes */}
      <FormSection step={isWedding ? 4 : 3} title={t("Fee & notes")} description={t("Optional.")}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {textField("receiptNumber", "Receipt Number")}
          {textField("feeNote", "Fee Note")}
        </div>
        <div className="space-y-1.5">
          <Label>{t("Notes")}</Label>
          <Textarea value={form.notes || ""} onChange={(e) => set("notes", e.target.value)} rows={3} />
        </div>
      </FormSection>

      {duplicateWarning && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="mb-2 font-medium">{duplicateWarning}</p>
          <Button size="sm" variant="outline" disabled={submitting} onClick={() => submit(true)}>
            {t("Create anyway")}
          </Button>
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
        {secondaryAction}
        <Button type="button" variant="outline" onClick={reset} disabled={submitting}>
          <RotateCcw className="mr-2 h-4 w-4" /> {t("Reset")}
        </Button>
        <Button onClick={() => submit(false)} disabled={submitting} className="sm:min-w-48">
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> {t("Generating...")}
            </>
          ) : (
            <>
              <Award className="mr-2 h-4 w-4" /> {t("Generate Certificate")}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
