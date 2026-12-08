"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { toast } from "sonner";
import PhoneInput from "@/components/PhoneInput";
import { getPhoneValidationError } from "@/utils/phone";
import SearchableSelect from "@/components/SearchableSelect";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Users,
  Plus,
  Edit,
  Trash2,
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  XCircle,
  Phone,
  Calendar,
  User,
  UserRound,
  GitBranch,
  History,
  Banknote,
  FileText,
  Eye,
  Info,
  Users2,
  UserCheck,
  UserX,
  CalendarDays,
  Hash,
  QrCode,
  Link2,
  Shield,
  IdCard,
  Upload,
  Printer,
  Download,
  MoreVertical,
  Power,
  CalendarClock,
} from "lucide-react";
import { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DualDateInput from "@/components/DualDateInput";

import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";

import DashboardLayout from "../dashboard/layout";
import { formatDate } from "@/utils/ethiopianDate";
import {
  fetchChildrenPage,
  createChild,
  updateChild,
  changeFather,
  deleteChild,
  deactivateChild,
  Child,
} from "@/services/childrenService";
import { fetchFathersForDropdown, FatherDropdownOption } from "@/services/fatherService";
import { fetchFatherTransfersByChild } from "@/services/fatherTransferService";
import {
  fetchNamePrefixes,
  fetchNamePrefixesForGender,
  prefixDisplay,
  NamePrefix,
} from "@/services/namePrefixService";
import PhotoAvatar from "@/components/PhotoAvatar";
import ChildTimelineDialog from "@/components/ChildTimelineDialog";
import { resolveImageUrl } from "@/utils/imageUrl";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

/** Members this age or older must have a phone number (same rule as the backend). */
const ADULT_AGE = 18;

export default function ChildrenManagement() {
  const [children, setChildren] = useState<Child[]>([]);
  const [fathers, setFathers] = useState<FatherDropdownOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // server-side pagination (API pages are 0-based)
  const PAGE_SIZE = 10;
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const pageRef = useRef(0);
  const searchRef = useRef("");
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isChangeFatherDialogOpen, setIsChangeFatherDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeactivateDialogOpen, setIsDeactivateDialogOpen] = useState(false);
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [transferHistory, setTransferHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedChild, setSelectedChild] = useState<Child | null>(null);
  const [editingChildId, setEditingChildId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isIdCardDialogOpen, setIsIdCardDialogOpen] = useState(false);
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  const [idCardChild, setIdCardChild] = useState<Child | null>(null);
  const [idCardPhoto, setIdCardPhoto] = useState<string | null>(null);
  const idCardRef = useRef<HTMLDivElement>(null);
  const { t, i18n } = useTranslation();
  const [allPrefixes, setAllPrefixes] = useState<NamePrefix[]>([]);

  // name shown with its honorific, e.g. "Ato Abebe Kebede"
  const withPrefix = (c?: Partial<Child> | null) => {
    if (!c) return "";
    const name =
      c.fullName || `${c.firstName || ""} ${c.middleName || ""} ${c.lastName || ""}`.trim();
    const label = c.namePrefixLabel;
    return label && !name.toLowerCase().startsWith(label.toLowerCase()) ? `${label} ${name}` : name;
  };

  const handlePrintIdCard = useReactToPrint({
    contentRef: idCardRef,
    documentTitle: idCardChild
      ? `ID-${idCardChild.sebekaMemberId || idCardChild.id}`
      : "ID-Card",
  });

  const handleGenerateId = (child: Child) => {
    setIdCardChild(child);
    setIdCardPhoto(null);
    setIsIdCardDialogOpen(true);
  };

  // Photo used on the ID: the uploaded override if any, otherwise the child's profile photo
  const idPhotoSrc = idCardPhoto || resolveImageUrl(idCardChild?.profileImageUrl);

  const handleIdPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setIdCardPhoto(reader.result as string);
    reader.readAsDataURL(file);
  };

  const getIdCardQrUrl = (child: Child) => {
    const qrData = JSON.stringify({
      id: child.id,
      sebekaId: (child as any).sebekaMemberId || child.id,
      name:
        child.fullName ||
        `${child.firstName || ""} ${child.middleName || ""} ${child.lastName || ""}`.trim(),
      christianName: (child as any).christianName || "",
      dob: child.dateOfBirth,
      fatherName: child.fatherName || "",
      phone: child.phoneNumber || "",
      church: (child as any).churchName || "",
    });
    return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrData)}`;
  };

  const handleViewHistory = async (child: Child) => {
    setSelectedChild(child);
    setIsHistoryDialogOpen(true);
    setHistoryLoading(true);
    try {
      const response = await fetchFatherTransfersByChild(child.id);
      const data = (response as any)?.data;
      setTransferHistory(Array.isArray(data) ? data : []);
    } catch (err) {
      setTransferHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleViewDetails = (child: Child) => {
    setSelectedChild(child);
    setIsViewDialogOpen(true);
  };

  const [formState, setFormState] = useState({
    namePrefixId: "",
    firstName: "",
    middleName: "",
    lastName: "",
    christianName: "",
    firstNameEn: "",
    middleNameEn: "",
    lastNameEn: "",
    placeOfBirth: "",
    nationality: "",
    motherName: "",
    email: "",
    phoneNumber: "",
    dateOfBirth: "",
    gender: "",
    fatherId: "",
  });
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const [profileImagePreview, setProfileImagePreview] = useState<string | null>(null);
  const [activeChildTab, setActiveChildTab] = useState("personal");
  // Age group: set from the date of birth; chosen by hand only while no date of birth is entered.
  const [ageGroupManual, setAgeGroupManual] = useState<"MINOR" | "ADULT">("MINOR");
  const ageYears = useMemo(() => {
    if (!formState.dateOfBirth) return null;
    const dob = new Date(`${String(formState.dateOfBirth).slice(0, 10)}T00:00:00`);
    if (isNaN(dob.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - dob.getFullYear();
    if (now.getMonth() < dob.getMonth() || (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate())) age--;
    return age;
  }, [formState.dateOfBirth]);
  const isAdult = ageYears !== null ? ageYears >= ADULT_AGE : ageGroupManual === "ADULT";

  const [changeFatherState, setChangeFatherState] = useState({
    newFatherId: "",
    reason: "",
  });

  // loadData() with no args reloads the current page + current search (used after create/edit/delete).
  const loadData = useCallback(async (search?: string, pageArg?: number) => {
    const q = search !== undefined ? search : searchRef.current;
    const p = pageArg !== undefined ? pageArg : pageRef.current;
    searchRef.current = q;
    pageRef.current = p;
    setLoading(true);
    setError(null);
    try {
      const [childrenPage, fathersData] = await Promise.all([
        fetchChildrenPage(q, p, PAGE_SIZE),
        fetchFathersForDropdown(),
      ]);

      // e.g. the last row of the last page was deleted - step back one page
      if (childrenPage.content.length === 0 && p > 0 && (childrenPage.totalPages ?? 0) > 0) {
        await loadData(q, Math.min(p - 1, (childrenPage.totalPages as number) - 1));
        return;
      }

      setChildren(childrenPage.content);
      setFathers(Array.isArray(fathersData) ? fathersData : []);
      setPage(p);
      setTotalPages(childrenPage.totalPages ?? 0);
      setTotalElements(childrenPage.totalElements ?? childrenPage.content.length);
    } catch (err: any) {
      console.error('Error loading data:', err);
      setError("Failed to load data. " + err.message);
      setChildren([]);
      setFathers([]);
      setTotalPages(0);
      setTotalElements(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Load every active prefix once (same source the father form uses). If the full list
  // endpoint returns nothing, fall back to the per-gender endpoints.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let list: NamePrefix[] = [];
      try {
        list = await fetchNamePrefixes();
      } catch {
        list = [];
      }
      if (list.length === 0) {
        try {
          const [m, f] = await Promise.all([
            fetchNamePrefixesForGender("MALE"),
            fetchNamePrefixesForGender("FEMALE"),
          ]);
          const seen = new Set<string>();
          list = [...m, ...f].filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
        } catch {
          list = [];
        }
      }
      if (!cancelled) setAllPrefixes(list.filter((p) => p.active !== false));
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Dropdown options: everything until a gender is chosen, then only the prefixes that
  // apply to that gender (prefixes with no gender / BOTH apply to everyone).
  const prefixOptions = allPrefixes.filter((p) => {
    if (!formState.gender) return true;
    const a = String(p.appliesTo || "").toUpperCase();
    return !a || a === "BOTH" || a === "ALL" || a === formState.gender;
  });

  // Debounce the search box, then ask the backend to filter the list
  // (a local filter below still applies as a fallback in case the API
  // doesn't yet honor the `search` query param).
  const isFirstSearchRender = useRef(true);
  useEffect(() => {
    if (isFirstSearchRender.current) {
      isFirstSearchRender.current = false;
      return;
    }
    const handle = setTimeout(() => {
      loadData(searchQuery, 0);
    }, 400);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  const filteredChildren = useMemo(() => {
    if (!Array.isArray(children)) {
      return [];
    }

    const query = searchQuery.toLowerCase().trim();
    if (!query) {
      return children;
    }

    return children.filter((child) => {
      const fullName = (
        child.fullName ||
        `${child.firstName || ''} ${child.middleName || ''} ${child.lastName || ''}`
      ).toLowerCase();
      const phone = child.phoneNumber?.toLowerCase() || '';
      const sebekaId = child.sebekaMemberId?.toLowerCase() || '';

      return fullName.includes(query) || phone.includes(query) || sebekaId.includes(query);
    });
  }, [children, searchQuery]);

  const getFamilyStatusBadge = (status: string) => {
    const statusMap: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      "FAMILY_HEAD": { variant: "default", label: "Family Head" },
      "FAMILY_MEMBER": { variant: "secondary", label: "Family Member" },
      "NO_FAMILY": { variant: "outline", label: "No Family" },
    };
    const config = statusMap[status] || { variant: "outline", label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getActiveBadge = (active: boolean) => {
    return active ? (
      <Badge variant="default" className="bg-green-500 hover:bg-green-600">
        <CheckCircle className="h-3 w-3 mr-1" /> Active
      </Badge>
    ) : (
      <Badge variant="destructive">
        <XCircle className="h-3 w-3 mr-1" /> Inactive
      </Badge>
    );
  };

  const columns: ColumnDef<Child>[] = [
    {
      accessorKey: "fullName",
      header: t("Child Name"),
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <PhotoAvatar
            src={row.original.profileImageUrl}
            alt={row.original.fullName}
            size="h-10 w-10"
          />
          <div>
            <div className="font-semibold">
              {withPrefix(row.original)}
            </div>
            {row.original.sebekaMemberId && (
              <div className="text-xs text-muted-foreground">
                {row.original.sebekaMemberId}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "gender",
      header: t("Gender"),
      cell: ({ row }) => (
        <Badge variant="outline">
          {row.original.gender === "MALE" ? "Male" : row.original.gender === "FEMALE" ? "Female" : row.original.gender}
        </Badge>
      ),
    },
    {
      accessorKey: "dateOfBirth",
      header: t("Date of Birth"),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Calendar className="h-3 w-3 text-muted-foreground" />
          <span className="text-sm">
            {row.original.dateOfBirth ? formatDate(row.original.dateOfBirth) : '-'}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "phoneNumber",
      header: t("Phone"),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Phone className="h-3 w-3 text-muted-foreground" />
          <span className="text-sm">{row.original.phoneNumber || "-"}</span>
        </div>
      ),
    },
    {
      accessorKey: "fatherName",
      header: t("Father"),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <User className="h-3 w-3 text-muted-foreground" />
          <span className="text-sm">
            {row.original.fatherName || (row.original.fatherId ? `Father ID: ${row.original.fatherId}` : 'No Father')}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "familyStatus",
      header: t("Family Status"),
      cell: ({ row }) => getFamilyStatusBadge(row.original.familyStatus || "NO_FAMILY"),
    },
    {
      accessorKey: "active",
      header: t("Status"),
      cell: ({ row }) => getActiveBadge(row.original.active || false),
    },
    {
      id: "actions",
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="ghost">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleViewDetails(row.original)}>
              <Eye className="h-4 w-4 mr-2" /> {t("View Details")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleEdit(row.original)}>
              <Edit className="h-4 w-4 mr-2" /> {t("Edit")}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setSelectedChild(row.original);
                setChangeFatherState({ newFatherId: "", reason: "" });
                setIsChangeFatherDialogOpen(true);
              }}
            >
              <GitBranch className="h-4 w-4 mr-2" /> {t("Change Father")}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setSelectedChild(row.original);
                setIsTimelineOpen(true);
              }}
            >
              <CalendarClock className="h-4 w-4 mr-2" /> {t("Timeline")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleViewHistory(row.original)}>
              <History className="h-4 w-4 mr-2" /> {t("Transfer History")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push(`/payments?childId=${row.original.id}`)}>
              <Banknote className="h-4 w-4 mr-2" /> {t("Record Payment")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push(`/certificates?childId=${row.original.id}`)}>
              <FileText className="h-4 w-4 mr-2" /> {t("Generate Certificate")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleGenerateId(row.original)}>
              <IdCard className="h-4 w-4 mr-2" /> {t("Generate ID Card")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                setSelectedChild(row.original);
                setIsDeactivateDialogOpen(true);
              }}
            >
              <Power className="h-4 w-4 mr-2" />
              {row.original.active ? t("Deactivate") : t("Activate")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-red-600 focus:text-red-600"
              onClick={() => {
                setSelectedChild(row.original);
                setIsDeleteDialogOpen(true);
              }}
            >
              <Trash2 className="h-4 w-4 mr-2" /> {t("Delete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const handleAdd = () => {
    setEditingChildId(null);
    setFormState({
      namePrefixId: "",
      firstName: "",
      middleName: "",
      lastName: "",
      christianName: "",
      firstNameEn: "",
      middleNameEn: "",
      lastNameEn: "",
      placeOfBirth: "",
      nationality: "",
      motherName: "",
      email: "",
      phoneNumber: "",
      dateOfBirth: "",
      gender: "",
      fatherId: "",
    });
    setProfileImageFile(null);
    setProfileImagePreview(null);
    setActiveChildTab("personal");
    setFormErrors({});
    setIsDialogOpen(true);
  };

  // Open the form pre-filled with an existing child (PUT /api/children/{id})
  const handleEdit = (c: Child) => {
    const a: any = c;
    setEditingChildId(c.id);
    setFormState({
      namePrefixId: c.namePrefixId || "",
      firstName: c.firstName || "",
      middleName: c.middleName || "",
      lastName: c.lastName || "",
      christianName: a.christianName || "",
      firstNameEn: c.firstNameEn || "",
      middleNameEn: c.middleNameEn || "",
      lastNameEn: c.lastNameEn || "",
      placeOfBirth: a.placeOfBirth || "",
      nationality: a.nationality || "",
      motherName: a.motherName || "",
      email: "",
      phoneNumber: c.phoneNumber || "",
      dateOfBirth: c.dateOfBirth ? String(c.dateOfBirth).slice(0, 10) : "",
      gender: c.gender || "",
      fatherId: c.fatherId || "",
    });
    setProfileImageFile(null);
    setProfileImagePreview(null);
    setActiveChildTab("personal");
    setFormErrors({});
    setIsDialogOpen(true);
  };

  const handleProfileImageChange = (file: File | null) => {
    setProfileImageFile(file);
    setProfileImagePreview(file ? URL.createObjectURL(file) : null);
  };

  const validateFormState = () => {
    const errors: Record<string, string> = {};
    if (!formState.firstName) errors.firstName = t("First name is required");
    if (!formState.lastName) errors.lastName = t("Last name is required");
    if (!formState.firstNameEn) errors.firstNameEn = t("First name (English) is required");
    if (!formState.lastNameEn) errors.lastNameEn = t("Last name (English) is required");
    if (!formState.dateOfBirth) errors.dateOfBirth = t("Date of birth is required");
    if (!formState.gender) errors.gender = t("Gender is required");
    if (!formState.fatherId) errors.fatherId = t("Please select a father");
    if (formState.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formState.email)) {
      errors.email = t("Enter a valid email address");
    }
    const phoneError = getPhoneValidationError(formState.phoneNumber);
    if (phoneError) errors.phoneNumber = phoneError;
    else if (isAdult && !formState.phoneNumber?.replace(/^\+\d{1,4}$/, "").trim()) {
      errors.phoneNumber = t("Phone number is required for members 18 and over.");
    }
    return errors;
  };

  const handleSubmit = async () => {
    const errors = validateFormState();
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) {
      const personalFields = ["firstName", "lastName", "firstNameEn", "lastNameEn", "dateOfBirth", "gender"];
      if (personalFields.some((f) => errors[f])) setActiveChildTab("personal");
      else setActiveChildTab("family");
      toast.error(t("Please fill all required fields"));
      return;
    }

    setIsSubmitting(true);

    try {
      if (editingChildId) {
        await updateChild(
          editingChildId,
          { ...formState, namePrefixId: formState.namePrefixId || undefined },
          profileImageFile
        );
        toast.success(t("Child updated successfully!"));
      } else {
        await createChild(
          { ...formState, namePrefixId: formState.namePrefixId || undefined },
          profileImageFile
        );
        toast.success(t("Child registered successfully!"));
      }
      setEditingChildId(null);
      await loadData();
      setIsDialogOpen(false);
      setFormErrors({});
    } catch (err: any) {
      toast.error(err.message || t("Operation failed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangeFather = async () => {
    if (!selectedChild || !changeFatherState.newFatherId || !changeFatherState.reason) {
      toast.error("Please select a new father and provide a reason");
      return;
    }

    setIsSubmitting(true);

    try {
      await changeFather(selectedChild.id, changeFatherState.newFatherId, changeFatherState.reason);
      toast.success("Father changed successfully!");
      await loadData();
      setIsChangeFatherDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Operation failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedChild) return;

    setIsSubmitting(true);
    try {
      await deleteChild(selectedChild.id);
      toast.success("Child deleted successfully!");
      await loadData();
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    } finally {
      setIsSubmitting(false);
      setIsDeleteDialogOpen(false);
    }
  };

  const handleToggleActive = async () => {
    if (!selectedChild) return;
    setIsSubmitting(true);
    try {
      if (selectedChild.active) {
        await deactivateChild(selectedChild.id);
        toast.success(t("Child deactivated successfully!"));
      } else {
        await updateChild(selectedChild.id, { ...selectedChild });
        toast.success(t("Child activated successfully!"));
      }
      await loadData();
    } catch (err: any) {
      toast.error(err.message || t("Operation failed"));
    } finally {
      setIsSubmitting(false);
      setIsDeactivateDialogOpen(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold">{t("Children")}</h1>
            <p className="text-muted-foreground">{t("Manage children and their father assignments")}</p>
          </div>
          <Button onClick={handleAdd} size="lg">
            <Plus className="h-5 w-5 mr-2" /> {t("Register Child")}
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("Search by name, phone or Sebeka ID...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button variant="outline" size="icon" onClick={() => loadData()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={filteredChildren}
            pagination={{
              page,
              totalPages,
              totalElements,
              pageSize: PAGE_SIZE,
              loading,
              onPageChange: (p) => loadData(undefined, p),
            }}
          />
        )}

        {/* View Details Dialog */}
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl">
                <UserRound className="h-6 w-6 text-primary" />
                {t("Child Details")}
              </DialogTitle>
            </DialogHeader>
            
            {selectedChild && (
              <div className="space-y-6">
                {/* Basic Information Card */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Info className="h-5 w-5 text-primary" />
                      {t("Basic Information")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col sm:flex-row gap-6">
                      <div className="flex flex-col items-center gap-2 shrink-0">
                        <PhotoAvatar
                          src={selectedChild.profileImageUrl}
                          alt={selectedChild.fullName}
                          size="h-32 w-32"
                          shape="square"
                        />
                        {!selectedChild.profileImageUrl && (
                          <span className="text-xs text-muted-foreground">{t("No photo")}</span>
                        )}
                      </div>
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <Label className="text-muted-foreground">{t("Full Name")}</Label>
                        <p className="font-semibold">{withPrefix(selectedChild)}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">{t("Sebeka Member ID")}</Label>
                        <p className="font-semibold">{selectedChild.sebekaMemberId || "-"}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">{t("Gender")}</Label>
                        <p className="font-semibold">{selectedChild.gender || "-"}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">{t("Date of Birth")}</Label>
                        <p className="font-semibold">
                          {selectedChild.dateOfBirth ? formatDate(selectedChild.dateOfBirth) : "-"}
                        </p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">{t("Phone Number")}</Label>
                        <p className="font-semibold">{selectedChild.phoneNumber || "-"}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">{t("Father Name")}</Label>
                        <p className="font-semibold">{selectedChild.fatherName || "-"}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">{t("Family Status")}</Label>
                        <div className="mt-1">{getFamilyStatusBadge(selectedChild.familyStatus || "NO_FAMILY")}</div>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">{t("Status")}</Label>
                        <div className="mt-1">{getActiveBadge(selectedChild.active || false)}</div>
                      </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* QR Code Card */}
                {selectedChild.qrCode && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <QrCode className="h-5 w-5 text-primary" />
                        {t("QR Code")}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-6">
                        <img 
                          src={selectedChild.qrCode} 
                          alt="QR Code" 
                          className="w-32 h-32 border rounded-lg"
                        />
                        {selectedChild.qrLink && (
                          <div>
                            <Label className="text-muted-foreground">{t("QR Link")}</Label>
                            <p className="text-sm text-blue-600 break-all">{selectedChild.qrLink}</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Family Information Card */}
                {selectedChild.family ? (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Users2 className="h-5 w-5 text-primary" />
                        {t("Family Information")}
                      </CardTitle>
                      <CardDescription>
                        {t("Family Head:")} {selectedChild.family.fullName || selectedChild.family.familyHeadId}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <Label className="text-muted-foreground">{t("Family Head ID")}</Label>
                          <p className="font-semibold">{selectedChild.family.familyHeadId}</p>
                        </div>
                        <div>
                          <Label className="text-muted-foreground">{t("Family Sebeka ID")}</Label>
                          <p className="font-semibold">{selectedChild.family.sebekaMemberId}</p>
                        </div>
                      </div>

                      {selectedChild.family.members && selectedChild.family.members.length > 0 && (
                        <div className="mt-4">
                          <Label className="text-muted-foreground mb-2 block">{t("Family Members")}</Label>
                          <ScrollArea className="h-[200px] rounded-md border">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>{t("Name")}</TableHead>
                                  <TableHead>{t("Relation")}</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedChild.family.members.map((member, index) => (
                                  <TableRow key={index}>
                                    <TableCell className="font-medium">{member.fullName}</TableCell>
                                    <TableCell>
                                      <Badge variant="outline">{member.relationType}</Badge>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </ScrollArea>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardContent className="py-8">
                      <div className="text-center text-muted-foreground">
                        <UserX className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>{t("No family information available")}</p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="h-5 w-5 text-primary" />
                      {t("Quick Actions")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsViewDialogOpen(false);
                          setSelectedChild(selectedChild);
                          setChangeFatherState({ newFatherId: "", reason: "" });
                          setIsChangeFatherDialogOpen(true);
                        }}
                      >
                        <GitBranch className="h-4 w-4 mr-2" />
                        {t("Change Father")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsViewDialogOpen(false);
                          handleViewHistory(selectedChild);
                        }}
                      >
                        <History className="h-4 w-4 mr-2" />
                        {t("Transfer History")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsViewDialogOpen(false);
                          router.push(`/payments?childId=${selectedChild.id}`);
                        }}
                      >
                        <Banknote className="h-4 w-4 mr-2" />
                        {t("Record Payment")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsViewDialogOpen(false);
                          router.push(`/certificates?childId=${selectedChild.id}`);
                        }}
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        {t("Generate Certificate")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            <DialogFooter>
              <Button onClick={() => setIsViewDialogOpen(false)}>{t("Close")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Child Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">{editingChildId ? t("Edit Child") : t("Register New Child")}</DialogTitle>
            </DialogHeader>
            <Tabs value={activeChildTab} onValueChange={setActiveChildTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="personal">{t("Personal Info")}</TabsTrigger>
                <TabsTrigger value="family">{t("Family")}</TabsTrigger>
              </TabsList>

              <TabsContent value="personal" className="space-y-4 py-4">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-full bg-muted overflow-hidden flex items-center justify-center shrink-0">
                    {profileImagePreview ? (
                      <img src={profileImagePreview} alt="Preview" className="h-full w-full object-cover" />
                    ) : (
                      <UserRound className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <Label>{t("Profile Image")}</Label>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleProfileImageChange(e.target.files?.[0] || null)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("Gender")} *</Label>
                    <Select
                      value={formState.gender}
                      onValueChange={(v) => {
                        // keep the chosen prefix only if it still applies to the new gender
                        const cur = allPrefixes.find((p) => p.id === formState.namePrefixId);
                        const a = String(cur?.appliesTo || "").toUpperCase();
                        const keep = !cur || !a || a === "BOTH" || a === "ALL" || a === v;
                        setFormState({ ...formState, gender: v, namePrefixId: keep ? formState.namePrefixId : "" });
                        if (formErrors.gender) setFormErrors({ ...formErrors, gender: "" });
                      }}
                    >
                      <SelectTrigger className={`w-full ${formErrors.gender ? "border-destructive focus-visible:ring-destructive" : ""}`}>
                        <SelectValue placeholder={t("Select gender")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MALE">{t("Male")}</SelectItem>
                        <SelectItem value="FEMALE">{t("Female")}</SelectItem>
                      </SelectContent>
                    </Select>
                    {formErrors.gender && <p className="text-xs text-destructive">{formErrors.gender}</p>}
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>{t("Date of Birth")} *</Label>
                    <DualDateInput
                      value={formState.dateOfBirth}
                      max={new Date().toISOString().slice(0, 10)}
                      onChange={(iso) => {
                        setFormState({ ...formState, dateOfBirth: iso });
                        if (formErrors.dateOfBirth) setFormErrors({ ...formErrors, dateOfBirth: "" });
                      }}
                      className={formErrors.dateOfBirth ? "[&_input]:border-destructive [&_button]:border-destructive" : ""}
                    />
                    <p className="text-xs text-muted-foreground">
                      {t("Picking a day in either calendar fills the other. Pagume (the 13th month, 5 or 6 days) is included.")}
                    </p>
                    {formErrors.dateOfBirth && <p className="text-xs text-destructive">{formErrors.dateOfBirth}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("Prefix")}</Label>
                    <Select
                      value={formState.namePrefixId || "none"}
                      onValueChange={(v) => {
                        const picked = allPrefixes.find((p) => p.id === v);
                        const a = String(picked?.appliesTo || "").toUpperCase();
                        setFormState({
                          ...formState,
                          namePrefixId: v === "none" ? "" : v,
                          // picking a gendered prefix fills in the gender if it is still empty
                          gender: !formState.gender && (a === "MALE" || a === "FEMALE") ? a : formState.gender,
                        });
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={t("None")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{t("None")}</SelectItem>
                        {prefixOptions.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {prefixDisplay(p, i18n.language)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("First Name")} *</Label>
                    <Input
                      value={formState.firstName}
                      onChange={(e) => {
                        setFormState({ ...formState, firstName: e.target.value });
                        if (formErrors.firstName) setFormErrors({ ...formErrors, firstName: "" });
                      }}
                      placeholder="First name"
                      aria-invalid={!!formErrors.firstName}
                      className={formErrors.firstName ? "border-destructive focus-visible:ring-destructive" : ""}
                    />
                    {formErrors.firstName && <p className="text-xs text-destructive">{formErrors.firstName}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Middle Name")}</Label>
                    <Input
                      value={formState.middleName}
                      onChange={(e) => setFormState({ ...formState, middleName: e.target.value })}
                      placeholder="Middle name"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("Last Name")} *</Label>
                    <Input
                      value={formState.lastName}
                      onChange={(e) => {
                        setFormState({ ...formState, lastName: e.target.value });
                        if (formErrors.lastName) setFormErrors({ ...formErrors, lastName: "" });
                      }}
                      placeholder="Last name"
                      aria-invalid={!!formErrors.lastName}
                      className={formErrors.lastName ? "border-destructive focus-visible:ring-destructive" : ""}
                    />
                    {formErrors.lastName && <p className="text-xs text-destructive">{formErrors.lastName}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Christian Name")}</Label>
                    <Input
                      value={formState.christianName}
                      onChange={(e) => setFormState({ ...formState, christianName: e.target.value })}
                      placeholder={t("Christian name")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Mother's Name")}</Label>
                    <Input
                      value={formState.motherName}
                      onChange={(e) => setFormState({ ...formState, motherName: e.target.value })}
                      placeholder={t("Mother's name")}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("First Name (English)")} *</Label>
                    <Input
                      value={formState.firstNameEn}
                      onChange={(e) => {
                        setFormState({ ...formState, firstNameEn: e.target.value });
                        if (formErrors.firstNameEn) setFormErrors({ ...formErrors, firstNameEn: "" });
                      }}
                      placeholder="First name"
                      className={formErrors.firstNameEn ? "border-destructive focus-visible:ring-destructive" : ""}
                    />
                    {formErrors.firstNameEn && <p className="text-xs text-destructive">{formErrors.firstNameEn}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Middle Name (English)")}</Label>
                    <Input
                      value={formState.middleNameEn}
                      onChange={(e) => setFormState({ ...formState, middleNameEn: e.target.value })}
                      placeholder="Middle name"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Last Name (English)")} *</Label>
                    <Input
                      value={formState.lastNameEn}
                      onChange={(e) => {
                        setFormState({ ...formState, lastNameEn: e.target.value });
                        if (formErrors.lastNameEn) setFormErrors({ ...formErrors, lastNameEn: "" });
                      }}
                      placeholder="Last name"
                      className={formErrors.lastNameEn ? "border-destructive focus-visible:ring-destructive" : ""}
                    />
                    {formErrors.lastNameEn && <p className="text-xs text-destructive">{formErrors.lastNameEn}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("Place of Birth")}</Label>
                    <Input value={formState.placeOfBirth} onChange={(e) => setFormState({ ...formState, placeOfBirth: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Nationality")}</Label>
                    <Input value={formState.nationality} onChange={(e) => setFormState({ ...formState, nationality: e.target.value })} />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="family" className="space-y-4 py-4">
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                    {(["MINOR", "ADULT"] as const).map((g) => {
                      const active = (g === "ADULT") === isAdult;
                      return (
                        <button
                          key={g}
                          type="button"
                          disabled={ageYears !== null}
                          onClick={() => setAgeGroupManual(g)}
                          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                            active ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
                          } ${ageYears !== null ? "cursor-default" : "hover:text-foreground"}`}
                        >
                          {g === "MINOR" ? t("Under 18") : t("18 and over")}
                          {active && ageYears !== null && ` · ${t("age")} ${ageYears}`}
                        </button>
                      );
                    })}
                  </div>
                  <p
                    className={`rounded-md px-3 py-2 text-xs ${
                      isAdult ? "bg-emerald-50 text-emerald-800" : "text-muted-foreground"
                    }`}
                  >
                    {ageYears !== null
                      ? t("Age group was set from the date of birth.")
                      : t("No date of birth yet - choose the age group.")}{" "}
                    {isAdult && t("A phone number is required for 18+.")}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("Email")}</Label>
                    <Input
                      type="email"
                      value={formState.email}
                      onChange={(e) => {
                        setFormState({ ...formState, email: e.target.value });
                        if (formErrors.email) setFormErrors({ ...formErrors, email: "" });
                      }}
                      placeholder={t("Email (optional)")}
                      aria-invalid={!!formErrors.email}
                      className={formErrors.email ? "border-destructive focus-visible:ring-destructive" : ""}
                    />
                    {formErrors.email && <p className="text-xs text-destructive">{formErrors.email}</p>}
                  </div>
                  <div
                    className={`space-y-1.5 ${
                      formErrors.phoneNumber && isAdult ? "rounded-lg border border-amber-300 bg-amber-50 p-2" : ""
                    }`}
                  >
                    <PhoneInput
                      className="space-y-1.5 [&>label]:mb-0"
                      label={t("Phone Number")}
                      required={isAdult}
                      value={formState.phoneNumber}
                      onChange={(v) => {
                        setFormState({ ...formState, phoneNumber: v });
                        if (formErrors.phoneNumber) setFormErrors({ ...formErrors, phoneNumber: "" });
                      }}
                    />
                    {formErrors.phoneNumber && <p className="text-xs text-destructive">{formErrors.phoneNumber}</p>}
                  </div>
                </div>
                <div>
                  <Label>{t("Father")} *</Label>
                  <SearchableSelect
                    value={formState.fatherId}
                    onChange={(v) => {
                      setFormState({ ...formState, fatherId: v });
                      if (formErrors.fatherId) setFormErrors({ ...formErrors, fatherId: "" });
                    }}
                    options={(fathers || []).map((father) => ({
                      value: father.id,
                      label: father.fullName || "Unknown",
                    }))}
                    placeholder={t("Select father")}
                    searchPlaceholder={t("Search fathers...")}
                    className={formErrors.fatherId ? "border-destructive focus-visible:ring-destructive" : ""}
                  />
                  {formErrors.fatherId && (
                    <p className="text-xs text-destructive mt-1">{formErrors.fatherId}</p>
                  )}
                </div>
              </TabsContent>
            </Tabs>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSubmitting}>
                {t("Cancel")}
              </Button>
              {activeChildTab === "personal" ? (
                <Button type="button" onClick={() => setActiveChildTab("family")}>
                  {t("Next")}
                </Button>
              ) : (
                <Button onClick={handleSubmit} disabled={isSubmitting}>
                  {isSubmitting ? t("Saving...") : editingChildId ? t("Save Changes") : t("Register")}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Change Father Dialog */}
        <Dialog open={isChangeFatherDialogOpen} onOpenChange={setIsChangeFatherDialogOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{t("Change Father")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>{t("Current Child")}</Label>
                <Input
                  value={selectedChild ? `${selectedChild.firstName} ${selectedChild.lastName}` : ""}
                  disabled
                />
              </div>
              <div>
                <Label>{t("New Father")} *</Label>
                <SearchableSelect
                  value={changeFatherState.newFatherId}
                  onChange={(v) => setChangeFatherState({ ...changeFatherState, newFatherId: v })}
                  options={(fathers || []).map((father) => ({
                    value: father.id,
                    label: father.fullName || "Unknown",
                  }))}
                  placeholder={t("Select new father")}
                  searchPlaceholder={t("Search fathers...")}
                />
              </div>
              <div>
                <Label>{t("Reason")} *</Label>
                <Input
                  value={changeFatherState.reason}
                  onChange={(e) => setChangeFatherState({ ...changeFatherState, reason: e.target.value })}
                  placeholder="Reason for changing father"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsChangeFatherDialogOpen(false)} disabled={isSubmitting}>
                {t("Cancel")}
              </Button>
              <Button onClick={handleChangeFather} disabled={isSubmitting}>
                {isSubmitting ? t("Changing...") : t("Change Father")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Transfer History Dialog */}
        <Dialog open={isHistoryDialogOpen} onOpenChange={setIsHistoryDialogOpen}>
          <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <History className="h-5 w-5 text-primary" /> {t("Father Transfer History")}
              </DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              {t("For")} <strong>{selectedChild?.fullName || selectedChild?.firstName}</strong>
            </p>
            {historyLoading ? (
              <div className="flex justify-center py-8">
                <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : transferHistory.length === 0 ? (
              <div className="text-center text-muted-foreground py-8 text-sm">
                {t("No transfer history recorded for this child.")}
              </div>
            ) : (
              <div className="space-y-3">
                {transferHistory.map((tr: any, idx: number) => (
                  <div key={tr.id || idx} className="bg-muted p-3 rounded-lg text-sm space-y-1">
                    <p><strong>{t("Reason")}:</strong> {tr.reason || "-"}</p>
                    <p>
                      <strong>{t("New Father")}:</strong>{" "}
                      {(() => {
                        const f = fathers?.find((f) => f.id === tr.newFatherId);
                        return f?.fullName || tr.newFatherId || "-";
                      })()}
                    </p>
                    {tr.transferDate && (
                      <p><strong>{t("Date")}:</strong> {new Date(tr.transferDate).toLocaleString()}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
            <DialogFooter>
              <Button onClick={() => setIsHistoryDialogOpen(false)}>{t("Close")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>{t("Delete Child?")}</DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground text-sm">
              {t("Are you sure you want to delete")} <strong>{selectedChild?.firstName} {selectedChild?.lastName}</strong>?
              {" "}{t("This action cannot be undone.")}
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                {t("Cancel")}
              </Button>
              <Button variant="destructive" onClick={handleDelete} disabled={isSubmitting}>
                {isSubmitting ? t("Deleting...") : t("Delete")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Activate / Deactivate Dialog */}
        <Dialog open={isDeactivateDialogOpen} onOpenChange={setIsDeactivateDialogOpen}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>
                {selectedChild?.active ? t("Deactivate Child?") : t("Activate Child?")}
              </DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground text-sm">
              {selectedChild?.active
                ? t("Are you sure you want to deactivate")
                : t("Are you sure you want to activate")}{" "}
              <strong>{selectedChild?.firstName} {selectedChild?.lastName}</strong>?
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeactivateDialogOpen(false)}>
                {t("Cancel")}
              </Button>
              <Button
                variant={selectedChild?.active ? "destructive" : "default"}
                onClick={handleToggleActive}
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? t("Saving...")
                  : selectedChild?.active
                  ? t("Deactivate")
                  : t("Activate")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Generate ID Card Dialog */}
        <Dialog open={isIdCardDialogOpen} onOpenChange={setIsIdCardDialogOpen}>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <IdCard className="h-5 w-5 text-primary" /> {t("Generate ID Card")}
              </DialogTitle>
            </DialogHeader>

            {idCardChild && (
              <div className="space-y-4">
                <div>
                  <Label>{t("Member Photo")}</Label>
                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    {idPhotoSrc && (
                      <img
                        src={idPhotoSrc}
                        alt="preview"
                        className="h-16 w-16 rounded-full object-cover border"
                      />
                    )}
                    <label className="flex items-center gap-2 cursor-pointer text-sm text-primary border border-dashed rounded-md px-3 py-2 hover:bg-muted">
                      <Upload className="h-4 w-4" />
                      {idPhotoSrc ? t("Use a different photo for this ID") : t("Upload Photo")}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleIdPhotoUpload}
                      />
                    </label>
                    {idCardPhoto && idCardChild.profileImageUrl && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => setIdCardPhoto(null)}>
                        {t("Use profile photo")}
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {idCardPhoto
                      ? t("This photo is used for this ID only; the member's profile photo is not changed.")
                      : idCardChild.profileImageUrl
                      ? t("Using the member's profile photo.")
                      : t("No profile photo on file - upload one for the ID.")}
                  </p>
                </div>

                {/* Printable ID Card */}
                <div className="flex justify-center bg-muted/40 p-4 rounded-lg overflow-x-auto">
                  <div
                    ref={idCardRef}
                    className="w-[560px] shrink-0 bg-white rounded-xl overflow-hidden border shadow-md font-sans"
                  >
                    {/* Header */}
                    <div className="bg-[#4d8f96] text-white px-4 py-3 flex items-start justify-between gap-3">
                      <div className="flex-1 text-center">
                        <p className="text-sm font-bold leading-snug">
                          በኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያን የሰበካ መንፈሳዊ ጉባኤ የአባልነት መታወቂያ
                        </p>
                        <p className="text-xs opacity-95 mt-1">
                          The Ethiopian Orthodox Tewahedo Church Parish Spiritual Council Membership Identification Card
                        </p>
                      </div>
                      <img
                        src="/church-logo.png"
                        alt="Church logo"
                        className="h-14 w-14 rounded-full object-cover border-2 border-white shrink-0"
                      />
                    </div>

                    {/* Body */}
                    <div className="relative flex px-4 py-4 gap-4">
                      {/* QR code */}
                      <div className="flex flex-col items-center gap-1 shrink-0">
                        <img
                          src={getIdCardQrUrl(idCardChild)}
                          alt="QR code"
                          className="h-[130px] w-[130px] border"
                        />
                        {/* <p className="text-[10px] text-muted-foreground">
                          {t("Validity")}: {new Date().getFullYear()}
                        </p> */}
                      </div>

                      {/* Fields */}
                      <div className="flex-1 space-y-1.5 text-sm pr-24">
                        <p>
                          <span className="font-semibold">{t("Name")}: </span>
                          {withPrefix(idCardChild)}
                        </p>
                        {(idCardChild as any).christianName && (
                          <p>
                            <span className="font-semibold">{t("Christian Name")}: </span>
                            {(idCardChild as any).christianName}
                          </p>
                        )}
                        <p>
                          <span className="font-semibold">{t("Date of Birth")}: </span>
                          {idCardChild.dateOfBirth
                            ? formatDate(idCardChild.dateOfBirth)
                            : "-"}
                        </p>
                        <p>
                          <span className="font-semibold">{t("Guardian Name")}: </span>
                          {idCardChild.fatherName || "-"}
                        </p>
                        <p>
                          <span className="font-semibold">{t("Phone")}: </span>
                          {idCardChild.phoneNumber || "-"}
                        </p>
                      </div>

                      {/* Photo, top-right ID number */}
                      <div className="absolute top-4 right-4 flex flex-col items-center gap-1">
                        <p className="text-[10px] font-semibold text-muted-foreground">
                          {t("ID No")}: {(idCardChild as any).sebekaMemberId || idCardChild.id}
                        </p>
                        {idPhotoSrc ? (
                          <img
                            src={idPhotoSrc}
                            alt="member"
                            className="h-20 w-20 rounded-sm object-cover border-2 border-[#4d8f96]"
                          />
                        ) : (
                          <div className="h-20 w-20 rounded-sm border-2 border-dashed border-[#4d8f96] flex items-center justify-center text-[9px] text-muted-foreground text-center px-1">
                            {t("No photo")}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="bg-[#eef3f6] px-4 py-2 text-center border-t">
                      {/* <p className="text-xs font-medium">
                        {t("Contact")}: {(idCardChild as any).contactPhone1 || "-"}
                        {(idCardChild as any).contactPhone2
                          ? ` | ${(idCardChild as any).contactPhone2}`
                          : ""}
                      </p> */}
                      <p className="text-[8px] leading-tight text-muted-foreground mt-1">
                        ይህን መታወቂያ የያዘ ክርስቲያን ምናልባት በእግድነትና በማይታወቅበት ሰበካ ከዚህ ዓለም በሞት ቢለይ በአቅራቢያው ያሉ ካህናትና ምእመናን ይህ ምልክት አይተው ጸሎተ ፍትሐተሰ ይፈጽሙ።
                      </p>
                      <p className="text-[8px] leading-tight text-muted-foreground mt-0.5">
                        If a Christian holding this identification card passes away in a foreign land or in an another parish, the clergy and faithful nearby should perform the funeral/absolution prayers (Tselote Fithat) upon seeing this emblem.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setIsIdCardDialogOpen(false)}>
                {t("Close")}
              </Button>
              <Button variant="outline" onClick={() => handlePrintIdCard?.()}>
                <Download className="h-4 w-4 mr-2" /> {t("Download")}
              </Button>
              <Button onClick={() => handlePrintIdCard?.()}>
                <Printer className="h-4 w-4 mr-2" /> {t("Print")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <ChildTimelineDialog
        open={isTimelineOpen}
        onClose={() => setIsTimelineOpen(false)}
        childId={selectedChild?.id}
        childName={selectedChild?.fullName}
      />
    </DashboardLayout>
  );
}