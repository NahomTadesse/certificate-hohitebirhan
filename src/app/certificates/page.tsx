

"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { toast } from "sonner";
import {
  FileText,
  CheckCircle,
  XCircle,
  Droplets,
  Cross,
  HeartHandshake,
  Award,
  ShieldCheck,
  Eye,
  PenLine,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Info,
  Loader2,
  RotateCcw,
  UserCheck,
  UserPlus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import DashboardLayout from "../dashboard/layout";
import ManualCertificateDialog from "@/components/ManualCertificateDialog";
import ManualCertificateForm from "@/components/ManualCertificateForm";
import FormSection from "@/components/FormSection";
import { formatDate } from "@/utils/ethiopianDate";
import DualDateInput, { formatEthiopian } from "@/components/DualDateInput";
import {
  issueBaptismCertificate,
  verifyBaptismCertificate,
  fetchBaptismCertificates,
  BaptismCertificateRequestDTO,
} from "@/services/baptismCertificateService";
import {
  issueWeddingCertificate,
  verifyWeddingCertificate,
  fetchWeddingCertificates,
  WeddingCertificateRequestDTO,
} from "@/services/weddingCertificateService";
import {
  recordDeath,
  verifyDeathRecord,
  fetchDeathRecords,
  DeathRecord,
  DeathRecordRequestDTO,
} from "@/services/deathRecordService";
import { fetchChildrenForDropdown, fetchChildById, ChildDropdownOption } from "@/services/childrenService";
import PhotoAvatar from "@/components/PhotoAvatar";
import { resolveImageUrl } from "@/utils/imageUrl";
import { fetchChurchesForDropdown } from "@/services/churchService";
import { fetchFathersForDropdown } from "@/services/fatherService";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import SearchableSelect from "@/components/SearchableSelect";
import { CertificatePaper, CertificateViewDialog, CertPhotos } from "@/components/CertificateView";

// Unified brand color for certificates - a deep blue-green (teal) mix
const CERT_COLOR = "#6bb1f7";
const CERT_COLOR_DARK = "#6bb1f7";

// Only types that have a real issuing endpoint in the API are offered.
type CertificateType = "BAPTISM" | "WEDDING" | "DEATH";

const certificateOptions: {
  value: CertificateType;
  label: string;
  description: string;
  icon: typeof Droplets;
  color: string;
}[] = [
  {
    value: "BAPTISM",
    label: "Baptism Certificate",
    description: "For a member or a guest baptized in the church",
    icon: Droplets,
    color: "text-teal-700 bg-teal-100",
  },
  {
    value: "WEDDING",
    label: "Wedding Certificate",
    description: "For a couple married in the church",
    icon: HeartHandshake,
    color: "text-rose-700 bg-rose-100",
  },
  {
    value: "DEATH",
    label: "Death Certificate",
    description: "Record of a member's passing and burial",
    icon: Cross,
    color: "text-slate-700 bg-slate-100",
  },
];

function CertificatesPageWr() {
  const { t, i18n } = useTranslation();
  const searchParams = useSearchParams();
  const [children, setChildren] = useState<ChildDropdownOption[]>([]);
  const [loadingChildren, setLoadingChildren] = useState(true);
  const [childId, setChildId] = useState(searchParams?.get("childId") || "");
  const [type, setType] = useState<CertificateType>("BAPTISM");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generatedCert, setGeneratedCert] = useState<{
    type: CertificateType;
    data: any; // raw response payload from the issue endpoint (fields differ per type)
    // photos captured at generation time (so changing the dropdowns afterwards doesn't alter a printed preview)
    photos?: { main?: string | null; groom?: string | null; bride?: string | null };
    childIds?: { main?: string; groom?: string; bride?: string }; // used to look up the English name spelling
  } | null>(null);

  // --- Churches dropdown (shared by the generate form and the records browser) ---
  const [churches, setChurches] = useState<{ id: string; name: string; nameEn?: string | null }[]>([]);
  useEffect(() => {
    (async () => {
      try {
        const data = await fetchChurchesForDropdown();
        setChurches(data || []);
      } catch {
        // ignore
      }
    })();
  }, []);

  // --- Fathers dropdown (for the priest / officiant field) ---
  const [fathers, setFathers] = useState<{ id: string; fullName: string; churchName?: string }[]>([]);
  useEffect(() => {
    (async () => {
      try {
        const data = await fetchFathersForDropdown();
        setFathers(data || []);
      } catch {
        // ignore
      }
    })();
  }, []);

  // --- Per-type issue form fields (only the ones each controller needs) ---
  const [dateOfEvent, setDateOfEvent] = useState(""); // baptism date / marriage date / death date
  const [church, setChurch] = useState(""); // church name, sent as-is to the DTO
  const [officiantId, setOfficiantId] = useState(""); // selected father's id
  const [brideChildId, setBrideChildId] = useState(""); // WEDDING only, groom = childId
  const [burialPlace, setBurialPlace] = useState(""); // DEATH only
  const [deathMemberType, setDeathMemberType] = useState<"CHILD" | "FAMILY_HEAD" | "CLERGY">("CHILD");
  // A registered member of the church (has an id), or a guest who is not in the system.
  // Guest certificates use the same form as Manual Certificate and are saved as holderType = GUEST.
  const [subjectKind, setSubjectKind] = useState<"MEMBER" | "GUEST">("MEMBER");
  // Printed details for a member certificate - Amharic and English, prefilled from the member's record
  // and editable here, so every line of the certificate (both languages) can be filled before generating.
  const [printed, setPrintedState] = useState<Record<string, string>>({});
  const setP = (k: string, v: string) => setPrintedState((p) => ({ ...p, [k]: v }));
  const [loadingPrinted, setLoadingPrinted] = useState(false);
  const isGuest = subjectKind === "GUEST";

  // Prefill the printed details from the selected member(s)
  useEffect(() => {
    let cancelled = false;
    const ids = type === "WEDDING" ? [childId, brideChildId] : [childId];
    if (!ids.some(Boolean)) {
      setPrintedState((p) => ({ churchEn: p.churchEn || "", officiantEn: p.officiantEn || "" }));
      return;
    }
    setLoadingPrinted(true);
    Promise.all(ids.map((id) => (id ? fetchChildById(id).catch(() => null) : Promise.resolve(null))))
      .then(([a, b]: any[]) => {
        if (cancelled) return;
        const v = (x?: string | null) => (x || "").trim();
        // keep the church / priest English names typed in the event section
        const setPrinted = (next: Record<string, string>) =>
          setPrintedState((p) => ({ churchEn: p.churchEn || "", officiantEn: p.officiantEn || "", ...next }));
        if (type === "BAPTISM") {
          setPrinted({
            christianName: v(a?.christianName),
            christianNameEn: v(a?.christianNameEn),
            motherName: v(a?.motherName),
            motherNameEn: v(a?.motherNameEn),
            godParentName: "",
            godParentNameEn: "",
            placeOfBirth: v(a?.placeOfBirth),
            placeOfBirthEn: v(a?.placeOfBirthEn),
            nationality: v(a?.nationality),
            nationalityEn: v(a?.nationalityEn),
            citizenship: "",
            citizenshipEn: "",
          });
        } else if (type === "WEDDING") {
          setPrinted({
            groomNationality: v(a?.nationality),
            groomNationalityEn: v(a?.nationalityEn),
            brideNationality: v(b?.nationality),
            brideNationalityEn: v(b?.nationalityEn),
            witness1Name: "",
            witness1NameEn: "",
            witness2Name: "",
            witness2NameEn: "",
            witness3Name: "",
            witness3NameEn: "",
          });
        } else {
          setPrinted({ burialPlaceEn: "" });
        }
      })
      .finally(() => !cancelled && setLoadingPrinted(false));
    return () => {
      cancelled = true;
    };
  }, [type, childId, brideChildId]);

  // English church name follows the chosen church (from the church record), still editable
  useEffect(() => {
    const en = churches.find((c) => c.name === church)?.nameEn || "";
    setPrintedState((p) => ({ ...p, churchEn: en }));
  }, [church, churches]);

  const loadChildren = useCallback(async () => {
    setLoadingChildren(true);
    try {
      const data = await fetchChildrenForDropdown();
      setChildren(data || []);
    } catch (err) {
      // ignore
    } finally {
      setLoadingChildren(false);
    }
  }, []);

  useEffect(() => {
    loadChildren();
  }, [loadChildren]);

  const nameOf = (id: string) => children.find((c) => c.id === id)?.fullName || "Unknown";
  const photoOf = (id?: string) => (id ? resolveImageUrl(children.find((c) => c.id === id)?.profileImageUrl) : null);

  // ── certificate creation: derived values for the form + live summary ──
  const selectedOption = certificateOptions.find((o) => o.value === type) || certificateOptions[0];
  const selectedPerson = children.find((c) => c.id === childId);
  const eventLabel =
    type === "BAPTISM" ? t("Date of Baptism") : type === "WEDDING" ? t("Date of Marriage") : t("Date of Death");
  const officiantLabel =
    type === "BAPTISM" ? t("Baptizing Priest") : type === "WEDDING" ? t("Officiating Priest") : t("Officiant");
  const displayName = (id: string) => {
    const c = children.find((x) => x.id === id);
    return c ? [c.namePrefixLabel, c.fullName].filter(Boolean).join(" ") : "";
  };
  const bothCalendars = (iso: string) => `${formatDate(iso, "en")} G.C. · ${formatEthiopian(iso)} ዓ.ም.`;

  // 40 days for a boy, 80 for a girl (same rule as the backend)
  const baptismDateError = (() => {
    if (type !== "BAPTISM" || !dateOfEvent || !selectedPerson?.dateOfBirth) return "";
    const days = Math.round(
      (Date.parse(`${dateOfEvent}T00:00:00Z`) - Date.parse(`${String(selectedPerson.dateOfBirth).slice(0, 10)}T00:00:00Z`)) /
        86400000
    );
    if (days < 0) return t("Date of baptism cannot be before date of birth.");
    const min = selectedPerson.gender === "FEMALE" ? 80 : 40;
    return days < min ? t("Baptism must be at least {{min}} days after birth ({{days}} given).", { min, days }) : "";
  })();

  const checklist = [
    { label: type === "WEDDING" ? t("Groom selected") : t("Member selected"), ok: !!childId },
    ...(type === "WEDDING" ? [{ label: t("Bride selected"), ok: !!brideChildId && brideChildId !== childId }] : []),
    { label: t("Event date entered"), ok: !!dateOfEvent },
    ...(type === "BAPTISM" ? [{ label: t("Baptism date rule (40 / 80 days)"), ok: !!dateOfEvent && !baptismDateError }] : []),
  ];
  const memberReady = checklist.every((c) => c.ok);

  const resetForm = () => {
    setChildId("");
    setBrideChildId("");
    setDateOfEvent("");
    setChurch("");
    setOfficiantId("");
    setBurialPlace("");
    setPrintedState({});
  };

  const personCard = (id: string) => {
    const c = children.find((x) => x.id === id);
    if (!c) return null;
    return (
      <div className="mt-2 flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
        <PhotoAvatar src={photoOf(id)} alt={c.fullName} size="h-12 w-12" />
        <div className="min-w-0 flex-1 text-sm">
          <div className="truncate font-medium">{displayName(id)}</div>
          <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
            {c.sebekaMemberId && <span>{c.sebekaMemberId}</span>}
            {c.gender && <span>{c.gender === "FEMALE" ? t("Female") : t("Male")}</span>}
            {c.dateOfBirth && <span>{bothCalendars(String(c.dateOfBirth).slice(0, 10))}</span>}
          </div>
          <div className="text-xs text-muted-foreground">
            {photoOf(id) ? t("This photo will appear on the certificate") : t("No photo on file")}
          </div>
        </div>
      </div>
    );
  };

  const handleGenerate = async () => {
    if (!childId) {
      toast.error(t("Please select a child."));
      return;
    }
    if (!dateOfEvent) {
      toast.error(t("Please select a date."));
      return;
    }

    setIsSubmitting(true);
    try {
      // blank → undefined, so the backend falls back to the member / church / priest records
      const pv = (k: string) => (printed[k] || "").trim() || undefined;
      const childName = nameOf(childId);
      const officiantName = fathers.find((f) => f.id === officiantId)?.fullName || "";
      let issued: any = null;

      if (type === "BAPTISM") {
        // Names, mother, place of birth etc. (Amharic + English) are filled by the backend from the child record.
        const payload: BaptismCertificateRequestDTO = {
          dateOfBaptism: dateOfEvent,
          church,
          baptizingPriestId: officiantId || undefined,
          baptizingPriestName: officiantName,
          christianName: pv("christianName"),
          christianNameEn: pv("christianNameEn"),
          motherName: pv("motherName"),
          motherNameEn: pv("motherNameEn"),
          godParentName: pv("godParentName"),
          godParentNameEn: pv("godParentNameEn"),
          placeOfBirth: pv("placeOfBirth"),
          placeOfBirthEn: pv("placeOfBirthEn"),
          nationality: pv("nationality"),
          nationalityEn: pv("nationalityEn"),
          citizenship: pv("citizenship"),
          citizenshipEn: pv("citizenshipEn"),
          churchEn: pv("churchEn"),
          baptizingPriestNameEn: pv("officiantEn"),
        };
        const res = await issueBaptismCertificate(childId, payload);
        issued = res?.data;
      } else if (type === "WEDDING") {
        if (!brideChildId) {
          toast.error(t("Please select the bride/groom's counterpart."));
          setIsSubmitting(false);
          return;
        }
        const payload: WeddingCertificateRequestDTO = {
          groomChildId: childId,
          groomFullName: childName,
          brideChildId,
          brideFullName: nameOf(brideChildId),
          church,
          officiatingPriestId: officiantId || undefined,
          officiatingPriestName: officiantName,
          dateOfMarriage: dateOfEvent,
          groomNationality: pv("groomNationality"),
          groomNationalityEn: pv("groomNationalityEn"),
          brideNationality: pv("brideNationality"),
          brideNationalityEn: pv("brideNationalityEn"),
          witness1Name: pv("witness1Name"),
          witness1NameEn: pv("witness1NameEn"),
          witness2Name: pv("witness2Name"),
          witness2NameEn: pv("witness2NameEn"),
          witness3Name: pv("witness3Name"),
          witness3NameEn: pv("witness3NameEn"),
          churchEn: pv("churchEn"),
          officiatingPriestNameEn: pv("officiantEn"),
        };
        const res = await issueWeddingCertificate(payload);
        issued = res?.data;
      } else {
        const payload: DeathRecordRequestDTO = {
          memberType: deathMemberType,
          memberId: childId,
          dateOfDeath: dateOfEvent,
          burialPlace,
          officiant: officiantName,
          burialPlaceEn: pv("burialPlaceEn"),
          officiantEn: pv("officiantEn"),
        };
        const res = await recordDeath(payload);
        issued = res?.data;
      }

      const photos =
        type === "WEDDING"
          ? { groom: photoOf(childId), bride: photoOf(brideChildId) }
          : type === "DEATH" && deathMemberType !== "CHILD"
          ? {}
          : { main: photoOf(childId) };
      const childIds = type === "WEDDING" ? { groom: childId, bride: brideChildId } : { main: childId };
      setGeneratedCert({ type, data: issued || {}, photos, childIds });
      toast.success(t("Certificate generated successfully!"));
      loadRecords();
    } catch (err: any) {
      toast.error(err.message || t("Certificate generation failed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // --- Verification tool ---
  const [verifyType, setVerifyType] = useState<CertificateType>("BAPTISM");
  const [verifyRegNo, setVerifyRegNo] = useState("");
  const [verifyResult, setVerifyResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [verifying, setVerifying] = useState(false);

  const handleVerify = async () => {
    if (!verifyRegNo) return;
    setVerifying(true);
    setVerifyResult(null);
    try {
      let res;
      if (verifyType === "BAPTISM") res = await verifyBaptismCertificate(verifyRegNo);
      else if (verifyType === "WEDDING") res = await verifyWeddingCertificate(verifyRegNo);
      else res = await verifyDeathRecord(verifyRegNo);
      setVerifyResult({ ok: res?.success !== false, message: res?.message || t("Verification complete.") });
    } catch (err: any) {
      setVerifyResult({ ok: false, message: err.message || t("Verification failed.") });
    } finally {
      setVerifying(false);
    }
  };

  // --- Certificate records list (Baptism, Wedding, Death) ---
  type RecordTab = CertificateType;
  const [recordTab, setRecordTab] = useState<RecordTab>("BAPTISM");
  const [recordsChurchId, setRecordsChurchId] = useState("");
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [baptismRecords, setBaptismRecords] = useState<any[]>([]);
  const [weddingRecords, setWeddingRecords] = useState<any[]>([]);
  const [deathRecords, setDeathRecords] = useState<DeathRecord[]>([]);

  // Default the records-browser church filter once the shared church list loads
  useEffect(() => {
    if (churches.length > 0) setRecordsChurchId((prev) => prev || churches[0].id);
  }, [churches]);

  const loadRecords = useCallback(async () => {
    setLoadingRecords(true);
    try {
      if (recordTab === "DEATH") {
        const data = await fetchDeathRecords(0, 20);
        setDeathRecords(data || []);
      } else if (recordsChurchId) {
        if (recordTab === "BAPTISM") {
          const page = await fetchBaptismCertificates(recordsChurchId, 0, 20);
          setBaptismRecords(page.content || []);
        } else {
          const page = await fetchWeddingCertificates(recordsChurchId, 0, 20);
          setWeddingRecords(page.content || []);
        }
      }
    } catch (err: any) {
      toast.error(err.message || t("Failed to load certificate records"));
    } finally {
      setLoadingRecords(false);
    }
  }, [recordTab, recordsChurchId]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  // --- "Show certificate" for a saved record in the list ---
  const [manualOpen, setManualOpen] = useState(false);
  const [viewCert, setViewCert] = useState<{ type: CertificateType; data: any; photos: CertPhotos } | null>(null);

  const openRecord = (recType: CertificateType, r: any) => {
    let photos: CertPhotos = {};
    if (recType === "WEDDING") {
      photos = { groom: photoOf(r.groomChildId), bride: photoOf(r.brideChildId) };
    } else if (recType === "DEATH") {
      photos = r.memberType === "CHILD" || !r.memberType ? { main: photoOf(r.memberId) } : {};
    } else {
      photos = { main: photoOf(r.childId) };
    }
    setViewCert({ type: recType, data: r, photos });
  };

  const showBtn = (recType: CertificateType, r: any) => (
    <Button size="sm" variant="outline" onClick={() => openRecord(recType, r)} title={t("Show Certificate")}>
      <Eye className="h-4 w-4 mr-1" /> {t("Show")}
    </Button>
  );

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <FileText className="h-8 w-8 text-primary" /> {t("Certificates")}
            </h1>
            <p className="text-muted-foreground">{t("Generate official certificates for children")}</p>
          </div>
          <Button onClick={() => setManualOpen(true)} size="lg" variant="outline">
            <PenLine className="h-5 w-5 mr-2" /> {t("Manual Certificate")}
          </Button>
        </div>


        <ManualCertificateDialog
          open={manualOpen}
          onClose={() => setManualOpen(false)}
          defaultType="BAPTISM"
          allowedTypes={["BAPTISM", "BIRTH", "WEDDING", "DEATH"]}
          defaultChurchName={churches.find((c) => c.id === recordsChurchId)?.name || ""}
          onCreated={() => loadRecords()}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {certificateOptions.map((opt) => {
            const Icon = opt.icon;
            const selected = type === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setType(opt.value)}
                aria-pressed={selected}
                className={`relative flex items-start gap-4 rounded-xl border bg-card p-5 text-left transition-all hover:border-primary/50 hover:shadow-sm ${
                  selected ? "border-primary ring-2 ring-primary/20 shadow-sm" : ""
                }`}
              >
                <div className={`rounded-xl p-3 ${opt.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div className="pr-6">
                  <div className="font-semibold">{t(opt.label)}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{t(opt.description)}</div>
                </div>
                {selected && <CheckCircle2 className="absolute right-4 top-4 h-5 w-5 text-primary" />}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* ── Left: the form ── */}
          <Card className="lg:col-span-3">
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" /> {t("Generate")} {t(selectedOption.label)}
              </CardTitle>
              <CardDescription>
                {isGuest
                  ? t("For someone who is not registered as a member.")
                  : t("Pick the member, enter the event details and generate.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                  {(["MEMBER", "GUEST"] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSubjectKind(k)}
                      className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                        subjectKind === k ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {k === "MEMBER" ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                      {k === "MEMBER" ? t("Church member") : t("Guest (not a member)")}
                    </button>
                  ))}
                </div>
              <p className="-mt-3 text-xs text-muted-foreground">
                {isGuest
                  ? t("Not registered in the system - the details are typed in and the certificate is saved as a guest certificate.")
                  : t("A registered member - the details come from the member's record (linked by member id).")}
              </p>

              {isGuest ? (
                <ManualCertificateForm
                  key={type}
                  types={[type]}
                  priests={fathers}
                  onIssued={({ record }) => {
                    setGeneratedCert({ type, data: record, photos: {}, childIds: {} });
                    loadRecords();
                  }}
                />
              ) : (
                <>
                  <FormSection
                    step={1}
                    title={type === "WEDDING" ? t("Couple") : t("Person")}
                    description={
                      type === "WEDDING"
                        ? t("Both must be registered members.")
                        : t("Who the certificate is for.")
                    }
                  >
                    {type === "DEATH" && (
                      <div className="space-y-1.5">
                        <Label>{t("Member Type")}</Label>
                        <Select value={deathMemberType} onValueChange={(v) => setDeathMemberType(v as typeof deathMemberType)}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="CHILD">{t("Child")}</SelectItem>
                            <SelectItem value="FAMILY_HEAD">{t("Family Head")}</SelectItem>
                            <SelectItem value="CLERGY">{t("Clergy")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label>
                        {type === "WEDDING" ? t("Groom") : t("Member")} <span className="text-destructive">*</span>
                      </Label>
                      <SearchableSelect
                        value={childId}
                        onChange={setChildId}
                        options={children.map((c) => ({ value: c.id, label: c.fullName }))}
                        placeholder={loadingChildren ? t("Loading...") : t("Search by name")}
                        searchPlaceholder={t("Search children...")}
                        disabled={loadingChildren}
                      />
                      {childId && personCard(childId)}
                    </div>

                    {type === "WEDDING" && (
                      <div className="space-y-1.5">
                        <Label>
                          {t("Bride")} <span className="text-destructive">*</span>
                        </Label>
                        <SearchableSelect
                          value={brideChildId}
                          onChange={setBrideChildId}
                          options={children.map((c) => ({ value: c.id, label: c.fullName }))}
                          placeholder={t("Select the bride")}
                          searchPlaceholder={t("Search children...")}
                          disabled={loadingChildren}
                        />
                        {brideChildId && personCard(brideChildId)}
                      </div>
                    )}
                  </FormSection>

                  <FormSection step={2} title={t("Event details")} description={t("As it should appear on the certificate.")}>
                    <div className="space-y-1.5">
                      <Label>
                        {eventLabel} <span className="text-destructive">*</span>
                        {dateOfEvent && (
                          <span className="ml-2 font-normal text-muted-foreground">· {formatEthiopian(dateOfEvent)} ዓ.ም.</span>
                        )}
                      </Label>
                      <DualDateInput
                        value={dateOfEvent}
                        onChange={setDateOfEvent}
                        max={type === "DEATH" ? new Date().toISOString().slice(0, 10) : undefined}
                        invalid={!!baptismDateError}
                      />
                      {baptismDateError ? (
                        <p className="text-xs text-destructive">{baptismDateError}</p>
                      ) : (
                        type === "BAPTISM" &&
                        selectedPerson?.gender && (
                          <p className="text-xs text-muted-foreground">
                            {t("At least {{min}} days after birth.", { min: selectedPerson.gender === "FEMALE" ? 80 : 40 })}
                          </p>
                        )
                      )}
                    </div>

                    {type !== "DEATH" ? (
                      <div className="space-y-1.5">
                        <Label>{t("Church")}</Label>
                        <SearchableSelect
                          value={church}
                          onChange={setChurch}
                          options={churches.map((c) => ({ value: c.name, label: c.name }))}
                          placeholder={t("Select a church")}
                          searchPlaceholder={t("Search churches...")}
                        />
                        <Input
                          value={printed.churchEn || ""}
                          onChange={(e) => setP("churchEn", e.target.value)}
                          placeholder={t("Church name (English)")}
                          aria-label={t("Church name (English)")}
                        />
                        <p className="text-xs text-muted-foreground">
                          {t("Leave the church empty to use the member's own church. The English name comes from the church record when it has one.")}
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label>{t("Burial Place")}</Label>
                          <Input value={burialPlace} onChange={(e) => setBurialPlace(e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                          <Label>{t("Burial Place (English)")}</Label>
                          <Input value={printed.burialPlaceEn || ""} onChange={(e) => setP("burialPlaceEn", e.target.value)} />
                        </div>
                      </div>
                    )}
                  </FormSection>

                  <FormSection step={3} title={officiantLabel} description={t("Optional. Shown on the certificate.")}>
                    <SearchableSelect
                      value={officiantId}
                      onChange={setOfficiantId}
                      options={fathers.map((f) => ({
                        value: f.id,
                        label: f.fullName + (f.churchName ? ` — ${f.churchName}` : ""),
                      }))}
                      placeholder={t("Select a priest")}
                      searchPlaceholder={t("Search priests...")}
                    />
                    <div className="space-y-1.5">
                      <Label>{t("Priest Name (English)")}</Label>
                      <Input
                        value={printed.officiantEn || ""}
                        onChange={(e) => setP("officiantEn", e.target.value)}
                        placeholder={t("Leave empty to use the English name on the priest's record")}
                      />
                    </div>
                  </FormSection>

                  {type !== "DEATH" && (
                    <FormSection
                      step={4}
                      title={t("Printed details")}
                      description={t("Amharic and English, as they will be printed. Filled from the member's record - correct or complete anything missing.")}
                    >
                      {!childId ? (
                        <p className="text-sm text-muted-foreground">{t("Select the member first.")}</p>
                      ) : loadingPrinted ? (
                        <p className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" /> {t("Loading...")}
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {(type === "BAPTISM"
                            ? [
                                ["christianName", "Christian Name"],
                                ["motherName", "Mother's Name"],
                                ["godParentName", "God Parent's Name"],
                                ["placeOfBirth", "Place of Birth"],
                                ["nationality", "Nationality"],
                                ["citizenship", "Citizenship"],
                              ]
                            : [
                                ["groomNationality", "Groom's Nationality"],
                                ["brideNationality", "Bride's Nationality"],
                                ["witness1Name", "Witness 1"],
                                ["witness2Name", "Witness 2"],
                                ["witness3Name", "Witness 3"],
                              ]
                          ).map(([key, label]) => (
                            <div key={key} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div className="space-y-1.5">
                                <Label>{t(label)}</Label>
                                <Input value={printed[key] || ""} onChange={(e) => setP(key, e.target.value)} />
                              </div>
                              <div className="space-y-1.5">
                                <Label>{t(`${label} (English)`)}</Label>
                                <Input
                                  value={printed[`${key}En`] || ""}
                                  onChange={(e) => setP(`${key}En`, e.target.value)}
                                  className={printed[key] && !printed[`${key}En`] ? "border-amber-400" : ""}
                                />
                              </div>
                            </div>
                          ))}
                          {Object.keys(printed).some((k) => !k.endsWith("En") && printed[k] && !printed[`${k}En`]) && (
                            <p className="text-xs text-amber-700">
                              {t("Fields outlined in amber have an Amharic value but no English one - that line will be empty on the English side.")}
                            </p>
                          )}
                        </div>
                      )}
                    </FormSection>
                  )}

                  <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
                    <Button type="button" variant="outline" onClick={resetForm} disabled={isSubmitting}>
                      <RotateCcw className="mr-2 h-4 w-4" /> {t("Reset")}
                    </Button>
                    <Button onClick={handleGenerate} disabled={isSubmitting || !memberReady} className="sm:min-w-48">
                      {isSubmitting ? (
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
                </>
              )}
            </CardContent>
          </Card>

          {/* ── Right: live summary + verify ── */}
          <div className="space-y-6 lg:col-span-2">
            {!isGuest && (
              <Card className="lg:sticky lg:top-6">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ClipboardCheck className="h-4 w-4 text-primary" /> {t("Certificate summary")}
                  </CardTitle>
                  <CardDescription>{t("Check the details before generating.")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                    <dt className="text-muted-foreground">{t("Type")}</dt>
                    <dd className="font-medium">{t(selectedOption.label)}</dd>
                    <dt className="text-muted-foreground">{type === "WEDDING" ? t("Groom") : t("Name")}</dt>
                    <dd className="font-medium">{childId ? displayName(childId) : "—"}</dd>
                    {type === "WEDDING" && (
                      <>
                        <dt className="text-muted-foreground">{t("Bride")}</dt>
                        <dd className="font-medium">{brideChildId ? displayName(brideChildId) : "—"}</dd>
                      </>
                    )}
                    {type !== "WEDDING" && (
                      <>
                        <dt className="text-muted-foreground">{t("Date of Birth")}</dt>
                        <dd>{selectedPerson?.dateOfBirth ? bothCalendars(selectedPerson.dateOfBirth) : "—"}</dd>
                      </>
                    )}
                    <dt className="text-muted-foreground">{eventLabel}</dt>
                    <dd>{dateOfEvent ? bothCalendars(dateOfEvent) : "—"}</dd>
                    <dt className="text-muted-foreground">{type === "DEATH" ? t("Burial Place") : t("Church")}</dt>
                    <dd>{(type === "DEATH" ? burialPlace : church) || "—"}</dd>
                    <dt className="text-muted-foreground">{officiantLabel}</dt>
                    <dd>{fathers.find((f) => f.id === officiantId)?.fullName || "—"}</dd>
                  </dl>

                  <ul className="space-y-2 border-t pt-4 text-sm">
                    {checklist.map((item) => (
                      <li key={item.label} className="flex items-start gap-2">
                        {item.ok ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        )}
                        <span className={item.ok ? "" : "text-muted-foreground"}>{item.label}</span>
                      </li>
                    ))}
                    <li className="flex items-start gap-2 text-muted-foreground">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{t("The certificate fee / membership is checked when you generate.")}</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" /> {t("Verify a Certificate")}
                </CardTitle>
                <CardDescription>{t("Look up a baptism, wedding, or death record by registration number")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("Type")}</Label>
                    <Select value={verifyType} onValueChange={(v) => setVerifyType(v as CertificateType)}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {certificateOptions.map((v) => (
                          <SelectItem key={v.value} value={v.value}>
                            {t(v.label)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Registration Number")}</Label>
                    <Input value={verifyRegNo} onChange={(e) => setVerifyRegNo(e.target.value)} placeholder="BAP-2026-000001" />
                  </div>
                </div>
                <Button onClick={handleVerify} disabled={verifying || !verifyRegNo} variant="outline" className="w-full">
                  {verifying ? t("Verifying...") : t("Verify")}
                </Button>
                {verifyResult && (
                  <Alert variant={verifyResult.ok ? "default" : "destructive"}>
                    {verifyResult.ok ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                    <AlertDescription>{verifyResult.message}</AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2" >
              <FileText className="h-5 w-5" style={{ color: CERT_COLOR }} /> {t("Certificate Records")}
            </CardTitle>
            <CardDescription>{t("Browse issued baptism, wedding, and death certificates")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-primary">
              {(
                [
                  { value: "BAPTISM", label: "Baptism", icon: Droplets },
                  { value: "WEDDING", label: "Wedding", icon: HeartHandshake },
                  { value: "DEATH", label: "Death", icon: Cross },
                ] as { value: RecordTab; label: string; icon: any }[]
              ).map((tab) => {
                const TabIcon = tab.icon;
                const active = recordTab === tab.value;
                return (
                  <button
                    key={tab.value}
                    onClick={() => setRecordTab(tab.value)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium border transition-colors"
                    style={
                      active
                        ? { backgroundColor:"#1a365d", borderColor: "#1a365d", color: "white" }
                        : { borderColor: "#cbd5e1", color: "#1a365d "}
                    }
                  >
                    <TabIcon className="h-4 w-4" />
                    {t(tab.label)}
                  </button>
                );
              })}

              {recordTab !== "DEATH" && (
                <div className="ml-auto flex items-center gap-2">
                  <div className="w-56">
                    <Select value={recordsChurchId} onValueChange={setRecordsChurchId}>
                      <SelectTrigger>
                        <SelectValue placeholder={t("Select a church")} />
                      </SelectTrigger>
                      <SelectContent>
                        {churches.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Link
                    href={recordTab === "BAPTISM" ? "/baptism-certificates" : "/wedding-certificates"}
                    className="text-sm font-medium underline whitespace-nowrap"
                    style={{ color: "#1a365d" }}
                  >
                    {t("Open full page")}
                  </Link>
                </div>
              )}
              {recordTab === "DEATH" && (
                <Link
                  href="/death-records"
                  className="ml-auto text-sm font-medium underline whitespace-nowrap"
                  style={{ color: "#1a365d" }}
                >
                  {t("Open full page")}
                </Link>
              )}
            </div>

            <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "#cbd5e1" }}>
              <table className="w-full text-sm">
                <thead style={{ backgroundColor: "#e6f3f2" }}>
                  {recordTab === "BAPTISM" && (
                    <tr>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Registration No.")}</th>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Proper Name")}</th>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Christian Name")}</th>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Date of Baptism")}</th>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Church")}</th>
                      <th className="text-right px-4 py-2" style={{ color: "#1a365d" }}>{t("Certificate")}</th>
                    </tr>
                  )}
                  {recordTab === "WEDDING" && (
                    <tr>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Registration No.")}</th>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Groom")}</th>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Bride")}</th>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Date of Marriage")}</th>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Church")}</th>
                      <th className="text-right px-4 py-2" style={{ color: "#1a365d" }}>{t("Certificate")}</th>
                    </tr>
                  )}
                  {recordTab === "DEATH" && (
                    <tr>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Registration No.")}</th>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Member")}</th>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Type")}</th>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Date of Death")}</th>
                      <th className="text-left px-4 py-2" style={{ color: "#1a365d" }}>{t("Burial Place")}</th>
                      <th className="text-right px-4 py-2" style={{ color: "#1a365d" }}>{t("Certificate")}</th>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {loadingRecords && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">
                        {t("Loading...")}
                      </td>
                    </tr>
                  )}

                  {!loadingRecords && recordTab === "BAPTISM" && baptismRecords.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">
                        {t("No baptism certificates found")}
                      </td>
                    </tr>
                  )}
                  {!loadingRecords &&
                    recordTab === "BAPTISM" &&
                    baptismRecords.map((r, i) => (
                      <tr key={r.registrationNo || i} className="border-t" style={{ borderColor: "#e2e8f0" }}>
                        <td className="px-4 py-2 font-mono text-xs">{r.registrationNo}</td>
                        <td className="px-4 py-2">{r.properName}</td>
                        <td className="px-4 py-2">{r.christianName}</td>
                        <td className="px-4 py-2">{r.dateOfBaptism}</td>
                        <td className="px-4 py-2">{r.church}</td>
                        <td className="px-4 py-2 text-right">{showBtn("BAPTISM", r)}</td>
                      </tr>
                    ))}

                  {!loadingRecords && recordTab === "WEDDING" && weddingRecords.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">
                        {t("No wedding certificates found")}
                      </td>
                    </tr>
                  )}
                  {!loadingRecords &&
                    recordTab === "WEDDING" &&
                    weddingRecords.map((r, i) => (
                      <tr key={r.registrationNo || i} className="border-t" style={{ borderColor: "#e2e8f0" }}>
                        <td className="px-4 py-2 font-mono text-xs">{r.registrationNo}</td>
                        <td className="px-4 py-2">{r.groomFullName}</td>
                        <td className="px-4 py-2">{r.brideFullName}</td>
                        <td className="px-4 py-2">{r.dateOfMarriage}</td>
                        <td className="px-4 py-2">{r.church}</td>
                        <td className="px-4 py-2 text-right">{showBtn("WEDDING", r)}</td>
                      </tr>
                    ))}

                  {!loadingRecords && recordTab === "DEATH" && deathRecords.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">
                        {t("No death records found")}
                      </td>
                    </tr>
                  )}
                  {!loadingRecords &&
                    recordTab === "DEATH" &&
                    deathRecords.map((r, i) => (
                      <tr key={r.registrationNo || i} className="border-t" style={{ borderColor: "#e2e8f0" }}>
                        <td className="px-4 py-2 font-mono text-xs">{r.registrationNo}</td>
                        <td className="px-4 py-2">{r.memberName}</td>
                        <td className="px-4 py-2">{r.memberType}</td>
                        <td className="px-4 py-2">{r.dateOfDeath}</td>
                        <td className="px-4 py-2">{r.burialPlace}</td>
                        <td className="px-4 py-2 text-right">{showBtn("DEATH", r)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {generatedCert && (
          <div className="max-w-3xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">{t("Preview")}</h2>
              <Button variant="outline" size="sm" onClick={handlePrint}>
                {t("Print / Save as PDF")}
              </Button>
            </div>
            <div id="certificate-preview">
              <CertificatePaper type={generatedCert.type} data={generatedCert.data} photos={generatedCert.photos} childIds={generatedCert.childIds} />
            </div>
          </div>
        )}
      </div>
      {viewCert && (
        <CertificateViewDialog
          open
          onClose={() => setViewCert(null)}
          type={viewCert.type}
          data={viewCert.data}
          photos={viewCert.photos}
        />
      )}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #certificate-preview,
          #certificate-preview * {
            visibility: visible;
          }
          #certificate-preview {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
          }
        }
      `}</style>
    </DashboardLayout>
  );
}

export default function CertificatesPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CertificatesPageWr />
    </Suspense>
  );
}