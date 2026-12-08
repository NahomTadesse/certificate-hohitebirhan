

// "use client";

// import { useState, useEffect, useCallback, useMemo } from "react";
// import {
//   Users,
//   Plus,
//   Edit,
//   Trash2,
//   Search,
//   RefreshCw,
//   AlertCircle,
//   CheckCircle,
//   XCircle,
//   Phone,
//   Calendar,
//   BookOpen,
//   Briefcase,
//   Church,
//   GraduationCap,
//   User,
//   ArrowRightLeft,
//   Power,
//   Award,
//   Landmark,
//   Filter,
//   Eye,
//   Info,
//   Clock,
//   Building2,
//   UserCog,
//   Hash,
//   CalendarDays,
//   MapPin,
// } from "lucide-react";

// import { ColumnDef } from "@tanstack/react-table";
// import { DataTable } from "@/components/ui/DataTable";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { Badge } from "@/components/ui/badge";
// import { Alert, AlertDescription } from "@/components/ui/alert";
// import {
//   Dialog,
//   DialogContent,
//   DialogHeader,
//   DialogTitle,
//   DialogFooter,
// } from "@/components/ui/dialog";
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from "@/components/ui/select";
// import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// import { Textarea } from "@/components/ui/textarea";
// import {
//   Card,
//   CardContent,
//   CardDescription,
//   CardHeader,
//   CardTitle,
// } from "@/components/ui/card";
// import {
//   Table,
//   TableBody,
//   TableCell,
//   TableHead,
//   TableHeader,
//   TableRow,
// } from "@/components/ui/table";
// import { ScrollArea } from "@/components/ui/scroll-area";

// import DashboardLayout from "../dashboard/layout";
// import {
//   fetchFathers,
//   createFather,
//   deleteFather,
//   transferFather,
//   deactivateFather,
//   fetchFathersByRank,
//   fetchFathersByMonasticism,
//   fetchFathersByDiocese,
//   Father,
//   SpiritualInfo,
//   ServiceHistory,
//   Education,
// } from "@/services/fatherService";
// import { fetchChurchesForDropdown } from "@/services/churchService";
// import { fetchDiocesesForDropdown } from "@/services/dioceseService";
// import { useRouter } from "next/navigation";
// import { useTranslation } from "react-i18next";

// const CLERICAL_RANKS = [
//   "DEACON",
//   "PRIEST",
//   "ARCHPRIEST",
//   "MONK_DEACON",
//   "MONK_PRIEST",
//   "HEGUMEN",
//   "ARCHIMANDRITE",
//   "BISHOP",
//   "ARCHBISHOP",
//   "PATRIARCH",
// ];

// const MONASTICISM_TYPES = ["SECULAR", "MONK"];

// export default function FatherManagement() {
//   const [fathers, setFathers] = useState<Father[]>([]);
//   const [churches, setChurches] = useState<{ id: string; name: string }[]>([]);
//   const [dioceses, setDioceses] = useState<{ id: string; name: string }[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//   const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);
//   const router = useRouter();
//   const [searchQuery, setSearchQuery] = useState("");
//   const [rankFilter, setRankFilter] = useState("ALL");
//   const [monasticismFilter, setMonasticismFilter] = useState("ALL");
//   const [isDialogOpen, setIsDialogOpen] = useState(false);
//   const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
//   const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
//   const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false);
//   const [isDeactivateDialogOpen, setIsDeactivateDialogOpen] = useState(false);
//   const [selectedFather, setSelectedFather] = useState<Father | null>(null);
//   const [transferChurchId, setTransferChurchId] = useState("");
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const [activeTab, setActiveTab] = useState("basic");
//   const { t } = useTranslation();

//   const defaultSpiritualInfo: SpiritualInfo = {
//     kinetPlace: "",
//     kinetDate: "",
//     currentChurchStartDate: "",
//     role: "",
//     startDate: "",
//     endDate: "",
//     numberOfChildren: 0,
//   };

//   const defaultServiceHistory: ServiceHistory = {
//     churchName: "",
//     startDate: "",
//     endDate: "",
//   };

//   const defaultEducation: Education = {
//     institutionName: "",
//     fieldOfStudy: "",
//     startDate: "",
//     endDate: "",
//   };

//   const [formState, setFormState] = useState({
//     firstName: "",
//     middleName: "",
//     lastName: "",
//     phoneNumber: "",
//     churchId: "",
//     dioceseId: "",
//     clericalRank: "PRIEST",
//     monasticismType: "SECULAR",
//     monasticName: "",
//     spiritualInfo: [defaultSpiritualInfo],
//     serviceHistory: [defaultServiceHistory],
//     educationList: [defaultEducation],
//   });

// const loadData = useCallback(async () => {
//   setLoading(true);
//   setError(null);
//   try {
//     const [fathersData, churchesData, diocesesData] = await Promise.all([
//       fetchFathers(),
//       fetchChurchesForDropdown(),
//       fetchDiocesesForDropdown(),
//     ]);
    
//     // Extract and transform the data
//     let fathersArray = [];
//     if (fathersData) {
//       if (Array.isArray(fathersData)) {
//         fathersArray = fathersData;
//       } else if (fathersData.content && Array.isArray(fathersData.content)) {
//         // Transform the data to include fullName
//         fathersArray = fathersData.content.map((father: any) => ({
//           ...father,
//           fullName: [father.firstName, father.middleName, father.lastName]
//             .filter(Boolean) // Remove null/undefined
//             .join(' ')
//         }));
//       } else {
//         fathersArray = [];
//       }
//     }
    
//     setFathers(fathersArray);
//     setChurches(churchesData || []);
//     setDioceses(diocesesData || []);
//   } catch (err: any) {
//     console.error('Error loading data:', err);
//     setError("Failed to load data. " + err.message);
//     setFathers([]);
//   } finally {
//     setLoading(false);
//   }
// }, []);

//   useEffect(() => {
//     loadData();
//   }, [loadData]);

//   const normalizeFatherPage = (data: any) => {
//     if (!data) return [];
//     const content = Array.isArray(data) ? data : data.content;
//     if (!Array.isArray(content)) return [];
//     return content.map((father: any) => ({
//       ...father,
//       fullName:
//         father.fullName ||
//         [father.firstName, father.middleName, father.lastName].filter(Boolean).join(" "),
//     }));
//   };

//   const applyFilters = useCallback(
//     async (rank: string, monasticism: string) => {
//       // If both filters are ALL, just reload the full list
//       if (rank === "ALL" && monasticism === "ALL") {
//         await loadData();
//         return;
//       }
//       setLoading(true);
//       setError(null);
//       try {
//         let result: any = null;
//         if (rank !== "ALL") {
//           result = await fetchFathersByRank(rank);
//         } else if (monasticism !== "ALL") {
//           result = await fetchFathersByMonasticism(monasticism);
//         }
//         let list = normalizeFatherPage(result);
//         // If both set, further narrow client-side by monasticism/rank
//         if (rank !== "ALL" && monasticism !== "ALL") {
//           list = list.filter((f: any) => f.monasticismType === monasticism);
//         }
//         setFathers(list);
//       } catch (err: any) {
//         setError("Failed to filter fathers. " + err.message);
//         setFathers([]);
//       } finally {
//         setLoading(false);
//       }
//     },
//     [loadData]
//   );

//   useEffect(() => {
//     applyFilters(rankFilter, monasticismFilter);
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [rankFilter, monasticismFilter]);

//  const filteredFathers = useMemo(() => {
//   if (!Array.isArray(fathers)) {
//     return [];
//   }
  
//   const query = searchQuery.toLowerCase().trim();
//   if (!query) {
//     return fathers;
//   }
  
//   return fathers.filter((father) => {
//     const fullName = father.fullName?.toLowerCase() || '';
//     const phone = father.phoneNumber?.toLowerCase() || '';
//     const church = father.churchName?.toLowerCase() || '';
    
//     return fullName.includes(query) || 
//            phone.includes(query) || 
//            church.includes(query);
//   });
// }, [fathers, searchQuery]);

//   const columns: ColumnDef<Father>[] = [
//     {
//       accessorKey: "fullName",
//       header: t("Father Name"),
//       cell: ({ row }) => (
//         <div className="flex items-center gap-3">
//           <div className="p-2 bg-primary/10 rounded-lg">
//             <User className="h-5 w-5 text-primary" />
//           </div>
//           <div>
//             <div className="font-semibold">{row.original.fullName}</div>
//             <div className="text-sm text-muted-foreground">ID: {row.original.id}</div>
//           </div>
//         </div>
//       ),
//     },
//     {
//       accessorKey: "phoneNumber",
//       header: t("Phone"),
//       cell: ({ row }) => (
//         <div className="flex items-center gap-2">
//           <Phone className="h-3 w-3 text-muted-foreground" />
//           <span className="text-sm">{row.original.phoneNumber || "-"}</span>
//         </div>
//       ),
//     },
//     {
//       accessorKey: "churchName",
//       header: t("Church"),
//       cell: ({ row }) => (
//         <div className="flex items-center gap-2">
//           <Church className="h-3 w-3 text-muted-foreground" />
//           <span className="text-sm">{row.original.churchName || "-"}</span>
//         </div>
//       ),
//     },
//     {
//       accessorKey: "clericalRank",
//       header: t("Rank"),
//       cell: ({ row }) => (
//         <div className="flex items-center gap-2">
//           <Award className="h-3 w-3 text-muted-foreground" />
//           <span className="text-sm">{row.original.clericalRankLabel || row.original.clericalRank || "-"}</span>
//         </div>
//       ),
//     },
//     {
//       accessorKey: "dioceseName",
//       header: t("Diocese"),
//       cell: ({ row }) => (
//         <div className="flex items-center gap-2">
//           <Landmark className="h-3 w-3 text-muted-foreground" />
//           <span className="text-sm">{row.original.dioceseName || "-"}</span>
//         </div>
//       ),
//     },
//     {
//       accessorKey: "monasticismType",
//       header: t("Type"),
//       cell: ({ row }) => (
//         <Badge variant="outline">
//           {row.original.monasticismType || "SECULAR"}
//         </Badge>
//       ),
//     },
//     {
//       accessorKey: "active",
//       header: t("Status"),
//       cell: ({ row }) => (
//         <Badge
//           className={
//             row.original.active
//               ? "bg-green-100 text-green-800"
//               : "bg-red-100 text-red-800"
//           }
//         >
//           {row.original.active ? "ACTIVE" : "INACTIVE"}
//         </Badge>
//       ),
//     },
//     {
//       id: "actions",
//       cell: ({ row }) => (
//         <div className="flex gap-2">
//           <Button
//             size="sm"
//             variant="ghost"
//             title={t("View Details")}
//             onClick={() => {
//               setSelectedFather(row.original);
//               setIsViewDialogOpen(true);
//             }}
//           >
//             <Eye className="h-4 w-4" />
//           </Button>
//           <Button
//             size="sm"
//             variant="ghost"
//             title={t("Transfer to another church")}
//             onClick={() => {
//               setSelectedFather(row.original);
//               setTransferChurchId("");
//               setIsTransferDialogOpen(true);
//             }}
//           >
//             <ArrowRightLeft className="h-4 w-4" />
//           </Button>
//           <Button
//             size="sm"
//             variant="ghost"
//             className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
//             title={t("Deactivate")}
//             onClick={() => {
//               setSelectedFather(row.original);
//               setIsDeactivateDialogOpen(true);
//             }}
//           >
//             <Power className="h-4 w-4" />
//           </Button>
//           <Button
//             size="sm"
//             variant="ghost"
//             className="text-red-600 hover:text-red-700 hover:bg-red-50"
//             onClick={() => {
//               setSelectedFather(row.original);
//               setIsDeleteDialogOpen(true);
//             }}
//           >
//             <Trash2 className="h-4 w-4" />
//           </Button>
//         </div>
//       ),
//     },
//   ];

//   const handleAdd = () => {
//     setFormState({
//       firstName: "",
//       middleName: "",
//       lastName: "",
//       phoneNumber: "",
//       churchId: "",
//       dioceseId: "",
//       clericalRank: "PRIEST",
//       monasticismType: "SECULAR",
//       monasticName: "",
//       spiritualInfo: [defaultSpiritualInfo],
//       serviceHistory: [defaultServiceHistory],
//       educationList: [defaultEducation],
//     });
//     setActiveTab("basic");
//     setIsDialogOpen(true);
//   };

//   const handleTransfer = async () => {
//     if (!selectedFather || !transferChurchId) {
//       setAlert({ type: "error", message: "Please select a destination church." });
//       return;
//     }
//     setIsSubmitting(true);
//     try {
//       await transferFather(selectedFather.id, transferChurchId);
//       setAlert({ type: "success", message: "Father transferred successfully!" });
//       await applyFilters(rankFilter, monasticismFilter);
//       setTimeout(() => setAlert(null), 3000);
//     } catch (err: any) {
//       setAlert({ type: "error", message: err.message || "Transfer failed" });
//     } finally {
//       setIsSubmitting(false);
//       setIsTransferDialogOpen(false);
//     }
//   };

//   const handleDeactivate = async () => {
//     if (!selectedFather) return;
//     setIsSubmitting(true);
//     try {
//       await deactivateFather(selectedFather.id);
//       setAlert({ type: "success", message: "Father deactivated successfully!" });
//       await applyFilters(rankFilter, monasticismFilter);
//       setTimeout(() => setAlert(null), 3000);
//     } catch (err: any) {
//       setAlert({ type: "error", message: err.message || "Deactivation failed" });
//     } finally {
//       setIsSubmitting(false);
//       setIsDeactivateDialogOpen(false);
//     }
//   };

//   const addSpiritualInfo = () => {
//     setFormState({
//       ...formState,
//       spiritualInfo: [...formState.spiritualInfo, defaultSpiritualInfo],
//     });
//   };

//   const removeSpiritualInfo = (index: number) => {
//     setFormState({
//       ...formState,
//       spiritualInfo: formState.spiritualInfo.filter((_, i) => i !== index),
//     });
//   };

//   const updateSpiritualInfo = (index: number, field: keyof SpiritualInfo, value: any) => {
//     const updated = [...formState.spiritualInfo];
//     updated[index] = { ...updated[index], [field]: value };
//     setFormState({ ...formState, spiritualInfo: updated });
//   };

//   const addServiceHistory = () => {
//     setFormState({
//       ...formState,
//       serviceHistory: [...formState.serviceHistory, defaultServiceHistory],
//     });
//   };

//   const removeServiceHistory = (index: number) => {
//     setFormState({
//       ...formState,
//       serviceHistory: formState.serviceHistory.filter((_, i) => i !== index),
//     });
//   };

//   const updateServiceHistory = (index: number, field: keyof ServiceHistory, value: string) => {
//     const updated = [...formState.serviceHistory];
//     updated[index] = { ...updated[index], [field]: value };
//     setFormState({ ...formState, serviceHistory: updated });
//   };

//   const addEducation = () => {
//     setFormState({
//       ...formState,
//       educationList: [...formState.educationList, defaultEducation],
//     });
//   };

//   const removeEducation = (index: number) => {
//     setFormState({
//       ...formState,
//       educationList: formState.educationList.filter((_, i) => i !== index),
//     });
//   };

//   const updateEducation = (index: number, field: keyof Education, value: string) => {
//     const updated = [...formState.educationList];
//     updated[index] = { ...updated[index], [field]: value };
//     setFormState({ ...formState, educationList: updated });
//   };

//   const handleSubmit = async () => {
//     if (!formState.firstName || !formState.lastName || !formState.churchId) {
//       setAlert({ type: "error", message: "Please fill all required fields" });
//       return;
//     }

//     setIsSubmitting(true);
//     setAlert(null);

//     try {
//       await createFather(formState);
//       setAlert({ type: "success", message: "Father registered successfully!" });
//       await loadData();
//       setIsDialogOpen(false);
//       setTimeout(() => setAlert(null), 3000);
//     } catch (err: any) {
//       setAlert({ type: "error", message: err.message || "Operation failed" });
//     } finally {
//       setIsSubmitting(false);
//     }
//   };

//   const handleDelete = async () => {
//     if (!selectedFather) return;

//     setIsSubmitting(true);
//     try {
//       await deleteFather(selectedFather.id);
//       setAlert({ type: "success", message: "Father deleted successfully!" });
//       await loadData();
//       setTimeout(() => setAlert(null), 3000);
//     } catch (err: any) {
//       setAlert({ type: "error", message: err.message || "Delete failed" });
//     } finally {
//       setIsSubmitting(false);
//       setIsDeleteDialogOpen(false);
//     }
//   };

//   const getStatusBadge = (active: boolean) => {
//     return active ? (
//       <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
//         <CheckCircle className="h-3 w-3 mr-1" /> Active
//       </Badge>
//     ) : (
//       <Badge variant="destructive">
//         <XCircle className="h-3 w-3 mr-1" /> Inactive
//       </Badge>
//     );
//   };

//   return (
//     <DashboardLayout>
//       <div className="p-6 space-y-6">
//         <div className="flex justify-between items-start">
//           <div>
//             <h1 className="text-3xl font-bold">{t("Fathers")}</h1>
//             <p className="text-muted-foreground">{t("Manage spiritual fathers and their information")}</p>
//           </div>
//           <Button onClick={handleAdd} size="lg">
//             <Plus className="h-5 w-5 mr-2" /> {t("Add Father")}
//           </Button>
//         </div>

//         {error && (
//           <Alert variant="destructive">
//             <AlertCircle className="h-4 w-4" />
//             <AlertDescription>{error}</AlertDescription>
//           </Alert>
//         )}

//         {alert && (
//           <Alert variant={alert.type === "error" ? "destructive" : "default"}>
//             {alert.type === "success" ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
//             <AlertDescription>{alert.message}</AlertDescription>
//           </Alert>
//         )}

//         <div className="flex flex-col sm:flex-row gap-4">
//           <div className="relative flex-1 max-w-md">
//             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
//             <Input
//               placeholder={t("Search by name, phone, or church...")}
//               value={searchQuery}
//               onChange={(e) => setSearchQuery(e.target.value)}
//               className="pl-10"
//             />
//           </div>
//           <Select value={rankFilter} onValueChange={setRankFilter}>
//             <SelectTrigger className="w-full sm:w-48">
//               <Filter className="h-3.5 w-3.5 mr-1 text-muted-foreground" />
//               <SelectValue placeholder={t("Filter by rank")} />
//             </SelectTrigger>
//             <SelectContent>
//               <SelectItem value="ALL">{t("All Ranks")}</SelectItem>
//               {CLERICAL_RANKS.map((r) => (
//                 <SelectItem key={r} value={r}>
//                   {r}
//                 </SelectItem>
//               ))}
//             </SelectContent>
//           </Select>
//           <Select value={monasticismFilter} onValueChange={setMonasticismFilter}>
//             <SelectTrigger className="w-full sm:w-48">
//               <SelectValue placeholder={t("Filter by type")} />
//             </SelectTrigger>
//             <SelectContent>
//               <SelectItem value="ALL">{t("All Types")}</SelectItem>
//               {MONASTICISM_TYPES.map((m) => (
//                 <SelectItem key={m} value={m}>
//                   {m}
//                 </SelectItem>
//               ))}
//             </SelectContent>
//           </Select>
//           <Button variant="outline" size="icon" onClick={() => applyFilters(rankFilter, monasticismFilter)} disabled={loading}>
//             <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
//           </Button>
//         </div>

//         {loading ? (
//           <div className="flex justify-center items-center h-64">
//             <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
//           </div>
//         ) : (
//           <DataTable columns={columns} data={filteredFathers} />
//         )}

//         {/* View Father Dialog */}
//         <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
//           <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
//             <DialogHeader>
//               <DialogTitle className="flex items-center gap-2 text-2xl">
//                 <UserCog className="h-6 w-6 text-primary" />
//                 {t("Father Details")}
//               </DialogTitle>
//             </DialogHeader>
            
//             {selectedFather && (
//               <div className="space-y-6">
//                 {/* Basic Information Card */}
//                 <Card>
//                   <CardHeader>
//                     <CardTitle className="flex items-center gap-2">
//                       <Info className="h-5 w-5 text-primary" />
//                       {t("Basic Information")}
//                     </CardTitle>
//                   </CardHeader>
//                   <CardContent>
//                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
//                       <div>
//                         <Label className="text-muted-foreground">{t("Full Name")}</Label>
//                         <p className="font-semibold text-lg">{selectedFather.fullName}</p>
//                       </div>
//                       <div>
//                         <Label className="text-muted-foreground">{t("ID")}</Label>
//                         <p className="font-semibold">{selectedFather.id}</p>
//                       </div>
//                       <div>
//                         <Label className="text-muted-foreground">{t("Phone Number")}</Label>
//                         <p className="font-semibold">{selectedFather.phoneNumber || "-"}</p>
//                       </div>
//                       <div>
//                         <Label className="text-muted-foreground">{t("Church")}</Label>
//                         <p className="font-semibold flex items-center gap-1">
//                           <Church className="h-4 w-4 text-muted-foreground" />
//                           {selectedFather.churchName || "-"}
//                         </p>
//                       </div>
//                       <div>
//                         <Label className="text-muted-foreground">{t("Diocese")}</Label>
//                         <p className="font-semibold flex items-center gap-1">
//                           <Landmark className="h-4 w-4 text-muted-foreground" />
//                           {selectedFather.dioceseName || "-"}
//                         </p>
//                       </div>
//                       <div>
//                         <Label className="text-muted-foreground">{t("Status")}</Label>
//                         <div className="mt-1">{getStatusBadge(selectedFather.active)}</div>
//                       </div>
//                     </div>
//                   </CardContent>
//                 </Card>

//                 {/* Church & Rank Information */}
//                 <Card>
//                   <CardHeader>
//                     <CardTitle className="flex items-center gap-2">
//                       <Award className="h-5 w-5 text-primary" />
//                       {t("Church & Rank Information")}
//                     </CardTitle>
//                   </CardHeader>
//                   <CardContent>
//                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                       <div>
//                         <Label className="text-muted-foreground">{t("Clerical Rank")}</Label>
//                         <p className="font-semibold">
//                           {selectedFather.clericalRankLabel || selectedFather.clericalRank || "-"}
//                         </p>
//                       </div>
//                       <div>
//                         <Label className="text-muted-foreground">{t("Monasticism Type")}</Label>
//                         <p className="font-semibold">{selectedFather.monasticismType || "-"}</p>
//                       </div>
//                       {selectedFather.monasticName && (
//                         <div>
//                           <Label className="text-muted-foreground">{t("Monastic Name")}</Label>
//                           <p className="font-semibold">{selectedFather.monasticName}</p>
//                         </div>
//                       )}
//                       {selectedFather.ordination && (
//                         <div>
//                           <Label className="text-muted-foreground">{t("Ordination")}</Label>
//                           <p className="font-semibold">{selectedFather.ordination}</p>
//                         </div>
//                       )}
//                     </div>
//                   </CardContent>
//                 </Card>

//                 {/* Spiritual Information Card */}
//                 {selectedFather.spiritualInfo && selectedFather.spiritualInfo.length > 0 && (
//                   <Card>
//                     <CardHeader>
//                       <CardTitle className="flex items-center gap-2">
//                         <Briefcase className="h-5 w-5 text-primary" />
//                         {t("Spiritual Information")}
//                       </CardTitle>
//                       <CardDescription>
//                         {t("Spiritual journey and ministry details")}
//                       </CardDescription>
//                     </CardHeader>
//                     <CardContent>
//                       <ScrollArea className="max-h-[300px]">
//                         <div className="space-y-4">
//                           {selectedFather.spiritualInfo.map((info, idx) => (
//                             <div key={idx} className="border rounded-lg p-4">
//                               <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
//                                 <div>
//                                   <Label className="text-muted-foreground">{t("Kinet Place")}</Label>
//                                   <p className="font-semibold">{info.kinetPlace || "-"}</p>
//                                 </div>
//                                 <div>
//                                   <Label className="text-muted-foreground">{t("Kinet Date")}</Label>
//                                   <p className="font-semibold">{info.kinetDate ? formatDate(info.kinetDate) : "-"}</p>
//                                 </div>
//                                 <div>
//                                   <Label className="text-muted-foreground">{t("Current Church Start Date")}</Label>
//                                   <p className="font-semibold">{info.currentChurchStartDate ? formatDate(info.currentChurchStartDate) : "-"}</p>
//                                 </div>
//                                 <div>
//                                   <Label className="text-muted-foreground">{t("Role")}</Label>
//                                   <p className="font-semibold">{info.role || "-"}</p>
//                                 </div>
//                                 <div>
//                                   <Label className="text-muted-foreground">{t("Start Date")}</Label>
//                                   <p className="font-semibold">{info.startDate ? formatDate(info.startDate) : "-"}</p>
//                                 </div>
//                                 <div>
//                                   <Label className="text-muted-foreground">{t("End Date")}</Label>
//                                   <p className="font-semibold">{info.endDate ? formatDate(info.endDate) : "-"}</p>
//                                 </div>
//                                 <div>
//                                   <Label className="text-muted-foreground">{t("Number of Children")}</Label>
//                                   <p className="font-semibold">{info.numberOfChildren || 0}</p>
//                                 </div>
//                               </div>
//                             </div>
//                           ))}
//                         </div>
//                       </ScrollArea>
//                     </CardContent>
//                   </Card>
//                 )}

//                 {/* Service History Card */}
//                 {selectedFather.serviceHistory && selectedFather.serviceHistory.length > 0 && (
//                   <Card>
//                     <CardHeader>
//                       <CardTitle className="flex items-center gap-2">
//                         <Clock className="h-5 w-5 text-primary" />
//                         {t("Service History")}
//                       </CardTitle>
//                       <CardDescription>
//                         {t("Historical service records at different churches")}
//                       </CardDescription>
//                     </CardHeader>
//                     <CardContent>
//                       <ScrollArea className="max-h-[250px]">
//                         <Table>
//                           <TableHeader>
//                             <TableRow>
//                               <TableHead>{t("Church Name")}</TableHead>
//                               <TableHead>{t("Start Date")}</TableHead>
//                               <TableHead>{t("End Date")}</TableHead>
//                             </TableRow>
//                           </TableHeader>
//                           <TableBody>
//                             {selectedFather.serviceHistory.map((service, idx) => (
//                               <TableRow key={idx}>
//                                 <TableCell className="font-medium">{service.churchName || "-"}</TableCell>
//                                 <TableCell>{service.startDate ? formatDate(service.startDate) : "-"}</TableCell>
//                                 <TableCell>{service.endDate ? formatDate(service.endDate) : "-"}</TableCell>
//                               </TableRow>
//                             ))}
//                           </TableBody>
//                         </Table>
//                       </ScrollArea>
//                     </CardContent>
//                   </Card>
//                 )}

//                 {/* Education Card */}
//                 {selectedFather.educationList && selectedFather.educationList.length > 0 && (
//                   <Card>
//                     <CardHeader>
//                       <CardTitle className="flex items-center gap-2">
//                         <GraduationCap className="h-5 w-5 text-primary" />
//                         {t("Education")}
//                       </CardTitle>
//                       <CardDescription>
//                         {t("Educational background and qualifications")}
//                       </CardDescription>
//                     </CardHeader>
//                     <CardContent>
//                       <ScrollArea className="max-h-[250px]">
//                         <Table>
//                           <TableHeader>
//                             <TableRow>
//                               <TableHead>{t("Institution")}</TableHead>
//                               <TableHead>{t("Field of Study")}</TableHead>
//                               <TableHead>{t("Start Date")}</TableHead>
//                               <TableHead>{t("End Date")}</TableHead>
//                             </TableRow>
//                           </TableHeader>
//                           <TableBody>
//                             {selectedFather.educationList.map((edu, idx) => (
//                               <TableRow key={idx}>
//                                 <TableCell className="font-medium">{edu.institutionName || "-"}</TableCell>
//                                 <TableCell>{edu.fieldOfStudy || "-"}</TableCell>
//                                 <TableCell>{edu.startDate ? formatDate(edu.startDate) : "-"}</TableCell>
//                                 <TableCell>{edu.endDate ? formatDate(edu.endDate) : "-"}</TableCell>
//                               </TableRow>
//                             ))}
//                           </TableBody>
//                         </Table>
//                       </ScrollArea>
//                     </CardContent>
//                   </Card>
//                 )}

//                 {/* Transfer History Card */}
//                 {selectedFather.transferHistory && selectedFather.transferHistory.length > 0 && (
//                   <Card>
//                     <CardHeader>
//                       <CardTitle className="flex items-center gap-2">
//                         <ArrowRightLeft className="h-5 w-5 text-primary" />
//                         {t("Transfer History")}
//                       </CardTitle>
//                       <CardDescription>
//                         {t("Church transfer records")}
//                       </CardDescription>
//                     </CardHeader>
//                     <CardContent>
//                       <ScrollArea className="max-h-[250px]">
//                         <Table>
//                           <TableHeader>
//                             <TableRow>
//                               <TableHead>{t("From Church")}</TableHead>
//                               <TableHead>{t("To Church")}</TableHead>
//                               <TableHead>{t("Transfer Date")}</TableHead>
//                             </TableRow>
//                           </TableHeader>
//                           <TableBody>
//                             {selectedFather.transferHistory.map((transfer, idx) => (
//                               <TableRow key={idx}>
//                                 <TableCell className="font-medium">{transfer.fromChurchName || "-"}</TableCell>
//                                 <TableCell>{transfer.toChurchName || "-"}</TableCell>
//                                 <TableCell>
//                                   {transfer.transferDate ? new Date(transfer.transferDate).toLocaleString() : "-"}
//                                 </TableCell>
//                               </TableRow>
//                             ))}
//                           </TableBody>
//                         </Table>
//                       </ScrollArea>
//                     </CardContent>
//                   </Card>
//                 )}

//                 {/* Quick Actions */}
//                 <Card>
//                   <CardHeader>
//                     <CardTitle className="flex items-center gap-2">
//                       <UserCog className="h-5 w-5 text-primary" />
//                       {t("Quick Actions")}
//                     </CardTitle>
//                   </CardHeader>
//                   <CardContent>
//                     <div className="flex flex-wrap gap-2">
//                       <Button
//                         variant="outline"
//                         size="sm"
//                         onClick={() => {
//                           setIsViewDialogOpen(false);
//                           setTransferChurchId("");
//                           setIsTransferDialogOpen(true);
//                         }}
//                       >
//                         <ArrowRightLeft className="h-4 w-4 mr-2" />
//                         {t("Transfer to Church")}
//                       </Button>
//                       <Button
//                         variant="outline"
//                         size="sm"
//                         className="text-amber-600 hover:text-amber-700"
//                         onClick={() => {
//                           setIsViewDialogOpen(false);
//                           setIsDeactivateDialogOpen(true);
//                         }}
//                       >
//                         <Power className="h-4 w-4 mr-2" />
//                         {t("Deactivate")}
//                       </Button>
//                       <Button
//                         variant="outline"
//                         size="sm"
//                         className="text-red-600 hover:text-red-700"
//                         onClick={() => {
//                           setIsViewDialogOpen(false);
//                           setIsDeleteDialogOpen(true);
//                         }}
//                       >
//                         <Trash2 className="h-4 w-4 mr-2" />
//                         {t("Delete")}
//                       </Button>
//                     </div>
//                   </CardContent>
//                 </Card>
//               </div>
//             )}

//             <DialogFooter>
//               <Button onClick={() => setIsViewDialogOpen(false)}>{t("Close")}</Button>
//             </DialogFooter>
//           </DialogContent>
//         </Dialog>

//         {/* Add Father Dialog */}
//         <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
//           <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
//             <DialogHeader>
//               <DialogTitle className="text-2xl">{t("Register New Father")}</DialogTitle>
//             </DialogHeader>
            
//             <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
//               <TabsList className="grid w-full grid-cols-4">
//                 <TabsTrigger value="basic">Basic Info</TabsTrigger>
//                 <TabsTrigger value="spiritual">Spiritual Info</TabsTrigger>
//                 <TabsTrigger value="service">Service History</TabsTrigger>
//                 <TabsTrigger value="education">Education</TabsTrigger>
//               </TabsList>
              
//               <TabsContent value="basic" className="space-y-4 py-4">
//                 <div className="grid grid-cols-2 gap-4">
//                   <div>
//                     <Label>{t("First Name")} *</Label>
//                     <Input
//                       value={formState.firstName}
//                       onChange={(e) => setFormState({ ...formState, firstName: e.target.value })}
//                     />
//                   </div>
//                   <div>
//                     <Label>{t("Middle Name")}</Label>
//                     <Input
//                       value={formState.middleName}
//                       onChange={(e) => setFormState({ ...formState, middleName: e.target.value })}
//                     />
//                   </div>
//                 </div>
//                 <div>
//                   <Label>{t("Last Name")} *</Label>
//                   <Input
//                     value={formState.lastName}
//                     onChange={(e) => setFormState({ ...formState, lastName: e.target.value })}
//                   />
//                 </div>
//                 <div>
//                   <Label>{t("Phone Number")}</Label>
//                   <Input
//                     type="tel"
//                     value={formState.phoneNumber}
//                     onChange={(e) => setFormState({ ...formState, phoneNumber: e.target.value })}
//                   />
//                 </div>
//                 <div>
//                   <Label>{t("Church")} *</Label>
//                   <Select
//                     value={formState.churchId}
//                     onValueChange={(v) => setFormState({ ...formState, churchId: v })}
//                   >
//                     <SelectTrigger>
//                       <SelectValue placeholder="Select church" />
//                     </SelectTrigger>
//                     <SelectContent>
//                       {churches.map((church) => (
//                         <SelectItem key={church.id} value={church.id}>
//                           {church.name}
//                         </SelectItem>
//                       ))}
//                     </SelectContent>
//                   </Select>
//                 </div>
//                 <div>
//                   <Label>{t("Diocese")}</Label>
//                   <Select
//                     value={formState.dioceseId}
//                     onValueChange={(v) => setFormState({ ...formState, dioceseId: v })}
//                   >
//                     <SelectTrigger>
//                       <SelectValue placeholder={t("Select diocese")} />
//                     </SelectTrigger>
//                     <SelectContent>
//                       {dioceses.map((d) => (
//                         <SelectItem key={d.id} value={d.id}>
//                           {d.name}
//                         </SelectItem>
//                       ))}
//                     </SelectContent>
//                   </Select>
//                 </div>
//                 <div className="grid grid-cols-2 gap-4">
//                   <div>
//                     <Label>{t("Clerical Rank")}</Label>
//                     <Select
//                       value={formState.clericalRank}
//                       onValueChange={(v) => setFormState({ ...formState, clericalRank: v })}
//                     >
//                       <SelectTrigger>
//                         <SelectValue />
//                       </SelectTrigger>
//                       <SelectContent>
//                         {CLERICAL_RANKS.map((r) => (
//                           <SelectItem key={r} value={r}>
//                             {r}
//                           </SelectItem>
//                         ))}
//                       </SelectContent>
//                     </Select>
//                   </div>
//                   <div>
//                     <Label>{t("Monasticism Type")}</Label>
//                     <Select
//                       value={formState.monasticismType}
//                       onValueChange={(v) => setFormState({ ...formState, monasticismType: v })}
//                     >
//                       <SelectTrigger>
//                         <SelectValue />
//                       </SelectTrigger>
//                       <SelectContent>
//                         {MONASTICISM_TYPES.map((m) => (
//                           <SelectItem key={m} value={m}>
//                             {m}
//                           </SelectItem>
//                         ))}
//                       </SelectContent>
//                     </Select>
//                   </div>
//                 </div>
//                 {formState.monasticismType === "MONK" && (
//                   <div>
//                     <Label>{t("Monastic Name")}</Label>
//                     <Input
//                       value={formState.monasticName}
//                       onChange={(e) => setFormState({ ...formState, monasticName: e.target.value })}
//                       placeholder={t("e.g. Abba X")}
//                     />
//                   </div>
//                 )}
//               </TabsContent>
              
//               <TabsContent value="spiritual" className="space-y-4 py-4">
//                 {formState.spiritualInfo.map((info, index) => (
//                   <div key={index} className="border p-4 rounded-lg space-y-3">
//                     <div className="flex justify-between items-center">
//                       <Label className="font-semibold">Spiritual Info #{index + 1}</Label>
//                       {index > 0 && (
//                         <Button variant="ghost" size="sm" onClick={() => removeSpiritualInfo(index)}>
//                           Remove
//                         </Button>
//                       )}
//                     </div>
//                     <div className="grid grid-cols-2 gap-3">
//                       <div>
//                         <Label>Kinet Place</Label>
//                         <Input
//                           value={info.kinetPlace}
//                           onChange={(e) => updateSpiritualInfo(index, "kinetPlace", e.target.value)}
//                         />
//                       </div>
//                       <div>
//                         <Label>Kinet Date</Label>
//                         <Input
//                           type="date"
//                           value={info.kinetDate}
//                           onChange={(e) => updateSpiritualInfo(index, "kinetDate", e.target.value)}
//                         />
//                       </div>
//                       <div>
//                         <Label>Current Church Start Date</Label>
//                         <Input
//                           type="date"
//                           value={info.currentChurchStartDate}
//                           onChange={(e) => updateSpiritualInfo(index, "currentChurchStartDate", e.target.value)}
//                         />
//                       </div>
//                       <div>
//                         <Label>Role</Label>
//                         <Input
//                           value={info.role}
//                           onChange={(e) => updateSpiritualInfo(index, "role", e.target.value)}
//                         />
//                       </div>
//                       <div>
//                         <Label>Start Date</Label>
//                         <Input
//                           type="date"
//                           value={info.startDate}
//                           onChange={(e) => updateSpiritualInfo(index, "startDate", e.target.value)}
//                         />
//                       </div>
//                       <div>
//                         <Label>End Date</Label>
//                         <Input
//                           type="date"
//                           value={info.endDate}
//                           onChange={(e) => updateSpiritualInfo(index, "endDate", e.target.value)}
//                         />
//                       </div>
//                       <div>
//                         <Label>Number of Children</Label>
//                         <Input
//                           type="number"
//                           value={info.numberOfChildren}
//                           onChange={(e) => updateSpiritualInfo(index, "numberOfChildren", parseInt(e.target.value))}
//                         />
//                       </div>
//                     </div>
//                   </div>
//                 ))}
//                 <Button type="button" variant="outline" onClick={addSpiritualInfo} className="w-full">
//                   + Add Spiritual Info
//                 </Button>
//               </TabsContent>
              
//               <TabsContent value="service" className="space-y-4 py-4">
//                 {formState.serviceHistory.map((service, index) => (
//                   <div key={index} className="border p-4 rounded-lg space-y-3">
//                     <div className="flex justify-between items-center">
//                       <Label className="font-semibold">Service #{index + 1}</Label>
//                       {index > 0 && (
//                         <Button variant="ghost" size="sm" onClick={() => removeServiceHistory(index)}>
//                           Remove
//                         </Button>
//                       )}
//                     </div>
//                     <div>
//                       <Label>Church Name</Label>
//                       <Input
//                         value={service.churchName}
//                         onChange={(e) => updateServiceHistory(index, "churchName", e.target.value)}
//                       />
//                     </div>
//                     <div className="grid grid-cols-2 gap-3">
//                       <div>
//                         <Label>Start Date</Label>
//                         <Input
//                           type="date"
//                           value={service.startDate}
//                           onChange={(e) => updateServiceHistory(index, "startDate", e.target.value)}
//                         />
//                       </div>
//                       <div>
//                         <Label>End Date</Label>
//                         <Input
//                           type="date"
//                           value={service.endDate}
//                           onChange={(e) => updateServiceHistory(index, "endDate", e.target.value)}
//                         />
//                       </div>
//                     </div>
//                   </div>
//                 ))}
//                 <Button type="button" variant="outline" onClick={addServiceHistory} className="w-full">
//                   + Add Service History
//                 </Button>
//               </TabsContent>
              
//               <TabsContent value="education" className="space-y-4 py-4">
//                 {formState.educationList.map((edu, index) => (
//                   <div key={index} className="border p-4 rounded-lg space-y-3">
//                     <div className="flex justify-between items-center">
//                       <Label className="font-semibold">Education #{index + 1}</Label>
//                       {index > 0 && (
//                         <Button variant="ghost" size="sm" onClick={() => removeEducation(index)}>
//                           Remove
//                         </Button>
//                       )}
//                     </div>
//                     <div>
//                       <Label>Institution Name</Label>
//                       <Input
//                         value={edu.institutionName}
//                         onChange={(e) => updateEducation(index, "institutionName", e.target.value)}
//                       />
//                     </div>
//                     <div>
//                       <Label>Field of Study</Label>
//                       <Input
//                         value={edu.fieldOfStudy}
//                         onChange={(e) => updateEducation(index, "fieldOfStudy", e.target.value)}
//                       />
//                     </div>
//                     <div className="grid grid-cols-2 gap-3">
//                       <div>
//                         <Label>Start Date</Label>
//                         <Input
//                           type="date"
//                           value={edu.startDate}
//                           onChange={(e) => updateEducation(index, "startDate", e.target.value)}
//                         />
//                       </div>
//                       <div>
//                         <Label>End Date</Label>
//                         <Input
//                           type="date"
//                           value={edu.endDate}
//                           onChange={(e) => updateEducation(index, "endDate", e.target.value)}
//                         />
//                       </div>
//                     </div>
//                   </div>
//                 ))}
//                 <Button type="button" variant="outline" onClick={addEducation} className="w-full">
//                   + Add Education
//                 </Button>
//               </TabsContent>
//             </Tabs>

//             <DialogFooter>
//               <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSubmitting}>
//                 {t("Cancel")}
//               </Button>
//               <Button onClick={handleSubmit} disabled={isSubmitting}>
//                 {isSubmitting ? t("Saving...") : t("Register")}
//               </Button>
//             </DialogFooter>
//           </DialogContent>
//         </Dialog>

//         {/* Transfer Dialog */}
//         <Dialog open={isTransferDialogOpen} onOpenChange={setIsTransferDialogOpen}>
//           <DialogContent>
//             <DialogHeader>
//               <DialogTitle>{t("Transfer Father")}</DialogTitle>
//             </DialogHeader>
//             <p className="text-muted-foreground text-sm">
//               {t("Move")} <strong>{selectedFather?.fullName}</strong> {t("to a new church.")}
//             </p>
//             <div>
//               <Label>{t("New Church")} *</Label>
//               <Select value={transferChurchId} onValueChange={setTransferChurchId}>
//                 <SelectTrigger>
//                   <SelectValue placeholder={t("Select destination church")} />
//                 </SelectTrigger>
//                 <SelectContent>
//                   {churches.map((church) => (
//                     <SelectItem key={church.id} value={church.id}>
//                       {church.name}
//                     </SelectItem>
//                   ))}
//                 </SelectContent>
//               </Select>
//             </div>
//             <DialogFooter>
//               <Button variant="outline" onClick={() => setIsTransferDialogOpen(false)}>
//                 {t("Cancel")}
//               </Button>
//               <Button onClick={handleTransfer} disabled={isSubmitting}>
//                 {isSubmitting ? t("Transferring...") : t("Transfer")}
//               </Button>
//             </DialogFooter>
//           </DialogContent>
//         </Dialog>

//         {/* Deactivate Dialog */}
//         <Dialog open={isDeactivateDialogOpen} onOpenChange={setIsDeactivateDialogOpen}>
//           <DialogContent>
//             <DialogHeader>
//               <DialogTitle>{t("Deactivate Father?")}</DialogTitle>
//             </DialogHeader>
//             <p className="text-muted-foreground">
//               {t("Are you sure you want to deactivate")} <strong>{selectedFather?.fullName}</strong>?
//             </p>
//             <DialogFooter>
//               <Button variant="outline" onClick={() => setIsDeactivateDialogOpen(false)}>
//                 {t("Cancel")}
//               </Button>
//               <Button variant="destructive" onClick={handleDeactivate} disabled={isSubmitting}>
//                 {isSubmitting ? t("Deactivating...") : t("Deactivate")}
//               </Button>
//             </DialogFooter>
//           </DialogContent>
//         </Dialog>

//         {/* Delete Confirmation Dialog */}
//         <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
//           <DialogContent>
//             <DialogHeader>
//               <DialogTitle>{t("Delete Father?")}</DialogTitle>
//             </DialogHeader>
//             <p className="text-muted-foreground">
//               {t("Are you sure you want to delete")} <strong>{selectedFather?.fullName}</strong>?
//               {t("This action cannot be undone.")}
//             </p>
//             <DialogFooter>
//               <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
//                 {t("Cancel")}
//               </Button>
//               <Button variant="destructive" onClick={handleDelete} disabled={isSubmitting}>
//                 {isSubmitting ? t("Deleting...") : t("Delete")}
//               </Button>
//             </DialogFooter>
//           </DialogContent>
//         </Dialog>
//       </div>
//     </DashboardLayout>
//   );
// }

"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { toast } from "sonner";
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
  BookOpen,
  Briefcase,
  Church,
  GraduationCap,
  User,
  ArrowRightLeft,
  Power,
  Award,
  Landmark,
  Filter,
  Eye,
  Info,
  Clock,
  Building2,
  UserCog,
  Hash,
  CalendarDays,
  MapPin,
  MoreVertical,
  Upload,
} from "lucide-react";

import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DateInput from "@/components/DateInput";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import DashboardLayout from "../dashboard/layout";
import { formatDate } from "@/utils/ethiopianDate";
import {
  fetchFathers,
  createFather,
  updateFather,
  deleteFather,
  transferFather,
  deactivateFather,
  fetchFathersByRank,
  fetchFathersByMonasticism,
  fetchFathersByDiocese,
  Father,
  bulkUploadFathers,
  SpiritualInfo,
  ServiceHistory,
  Education,
} from "@/services/fatherService";
import { fetchChurchesForDropdown } from "@/services/churchService";
import { fetchDiocesesForDropdown } from "@/services/dioceseService";
import { fetchNamePrefixesForGender, prefixDisplay, NamePrefix } from "@/services/namePrefixService";
import PhotoAvatar from "@/components/PhotoAvatar";
import FatherChildrenPanel from "@/components/FatherChildrenPanel";
import { getFatherPhotoUrl } from "@/utils/imageUrl";
import SearchableSelect from "@/components/SearchableSelect";
import PhoneInput from "@/components/PhoneInput";
import { getPhoneValidationError } from "@/utils/phone";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

const CLERICAL_RANKS = [
  "DEACON",
  "PRIEST",
  "ARCHPRIEST",
  "MONK_DEACON",
  "MONK_PRIEST",
  "HEGUMEN",
  "ARCHIMANDRITE",
  "BISHOP",
  "ARCHBISHOP",
  "PATRIARCH",
];

const MONASTICISM_TYPES = ["SECULAR", "MONK"];

export default function FatherManagement() {
  const [fathers, setFathers] = useState<Father[]>([]);
  const [churches, setChurches] = useState<{ id: string; name: string }[]>([]);
  const [dioceses, setDioceses] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  // server-side pagination (API pages are 0-based)
  const PAGE_SIZE = 10;
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const pageRef = useRef(0);
  const searchRef = useRef("");
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [rankFilter, setRankFilter] = useState("ALL");
  const [monasticismFilter, setMonasticismFilter] = useState("ALL");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false);
  const [isDeactivateDialogOpen, setIsDeactivateDialogOpen] = useState(false);
  const [selectedFather, setSelectedFather] = useState<Father | null>(null);
  const [editingFatherId, setEditingFatherId] = useState<string | null>(null);
  const [transferChurchId, setTransferChurchId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const [registrationDocuments, setRegistrationDocuments] = useState<File[]>([]);
  const [profilePhoto, setProfilePhoto] = useState<File | null>(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string | null>(null);
  const [prefixOptions, setPrefixOptions] = useState<NamePrefix[]>([]);
  const { t, i18n } = useTranslation();

  // name shown with its honorific, e.g. "Kes Abebe Kebede"
  const withPrefix = (f?: Partial<Father> | null) => {
    if (!f) return "";
    const name =
      f.fullName || [f.firstName, f.middleName, f.lastName].filter(Boolean).join(" ");
    const label = f.namePrefixLabel;
    return label && !name.toLowerCase().startsWith(label.toLowerCase()) ? `${label} ${name}` : name;
  };

  const handleProfilePhotoChange = (file: File | null) => {
    setProfilePhoto(file);
    setProfilePhotoPreview(file ? URL.createObjectURL(file) : null);
  };

  const defaultSpiritualInfo: SpiritualInfo = {
    kinetPlace: "",
    kinetDate: "",
    currentChurchStartDate: "",
    role: "",
    startDate: "",
    endDate: "",
    numberOfChildren: 0,
  };

  const defaultServiceHistory: ServiceHistory = {
    churchName: "",
    startDate: "",
    endDate: "",
  };

  const defaultEducation: Education = {
    institutionName: "",
    fieldOfStudy: "",
    startDate: "",
    endDate: "",
  };

  const [formState, setFormState] = useState({
    namePrefixId: "",
    firstName: "",
    middleName: "",
    lastName: "",
    christianName: "",
    motherName: "",
    phoneNumber: "",
    churchId: "",
    dioceseId: "",
    clericalRank: "PRIEST",
    monasticismType: "SECULAR",
    monasticName: "",
    placeOfBirth: "",
    nationality: "",
    ordinationDate: "",
    bishopName: "",
    ordinationPlace: "",
    spiritualInfo: [defaultSpiritualInfo],
    serviceHistory: [defaultServiceHistory],
    educationList: [defaultEducation],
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
    const [fathersPage, churchesData, diocesesData] = await Promise.all([
      fetchFathers(q, p, PAGE_SIZE),
      fetchChurchesForDropdown(),
      fetchDiocesesForDropdown(),
    ]);

    // e.g. the last row of the last page was deleted - step back one page
    if ((fathersPage.content || []).length === 0 && p > 0 && (fathersPage.totalPages ?? 0) > 0) {
      await loadData(q, Math.min(p - 1, fathersPage.totalPages - 1));
      return;
    }

    const fathersArray = (fathersPage.content || []).map((father: any) => ({
      ...father,
      fullName: [father.firstName, father.middleName, father.lastName].filter(Boolean).join(' '),
    }));

    setFathers(fathersArray);
    setPage(p);
    setTotalPages(fathersPage.totalPages ?? 0);
    setTotalElements(fathersPage.totalElements ?? fathersArray.length);
    setChurches(churchesData || []);
    setDioceses(diocesesData || []);
  } catch (err: any) {
    console.error('Error loading data:', err);
    setError("Failed to load data. " + err.message);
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

  // Prefix choices come from the name-prefix API (clergy use the MALE list)
  useEffect(() => {
    fetchNamePrefixesForGender("MALE")
      .then((list) => setPrefixOptions(list.filter((p) => p.active !== false)))
      .catch(() => setPrefixOptions([]));
  }, []);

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

  const normalizeFatherPage = (data: any) => {
    if (!data) return [];
    const content = Array.isArray(data) ? data : data.content;
    if (!Array.isArray(content)) return [];
    return content.map((father: any) => ({
      ...father,
      fullName:
        father.fullName ||
        [father.firstName, father.middleName, father.lastName].filter(Boolean).join(" "),
    }));
  };

  const applyFilters = useCallback(
    async (rank: string, monasticism: string, pageArg?: number) => {
      // If both filters are ALL, just reload the paged list
      if (rank === "ALL" && monasticism === "ALL") {
        await loadData(searchRef.current, pageArg);
        return;
      }
      const p = pageArg !== undefined ? pageArg : pageRef.current;
      pageRef.current = p;
      setLoading(true);
      setError(null);
      try {
        const both = rank !== "ALL" && monasticism !== "ALL";
        // Both filters set: the API can only filter by one, so pull a big page and narrow
        // client-side (everything fits on one page in that case).
        const size = both ? 1000 : PAGE_SIZE;
        const reqPage = both ? 0 : p;
        const result: any =
          rank !== "ALL"
            ? await fetchFathersByRank(rank, reqPage, size)
            : await fetchFathersByMonasticism(monasticism, reqPage, size);
        let list = normalizeFatherPage(result);
        if (both) {
          list = list.filter((f: any) => f.monasticismType === monasticism);
          setPage(0);
          setTotalPages(list.length ? 1 : 0);
          setTotalElements(list.length);
        } else {
          setPage(p);
          setTotalPages(result?.totalPages ?? 1);
          setTotalElements(result?.totalElements ?? list.length);
        }
        setFathers(list);
      } catch (err: any) {
        setError("Failed to filter fathers. " + err.message);
        setFathers([]);
        setTotalPages(0);
        setTotalElements(0);
      } finally {
        setLoading(false);
      }
    },
    [loadData]
  );

  useEffect(() => {
    applyFilters(rankFilter, monasticismFilter, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rankFilter, monasticismFilter]);

 const filteredFathers = useMemo(() => {
  if (!Array.isArray(fathers)) {
    return [];
  }
  
  const query = searchQuery.toLowerCase().trim();
  if (!query) {
    return fathers;
  }
  
  return fathers.filter((father) => {
    const fullName = father.fullName?.toLowerCase() || '';
    const phone = father.phoneNumber?.toLowerCase() || '';
    const church = father.churchName?.toLowerCase() || '';
    
    return fullName.includes(query) || 
           phone.includes(query) || 
           church.includes(query);
  });
}, [fathers, searchQuery]);

  const columns: ColumnDef<Father>[] = [
    {
      accessorKey: "fullName",
      header: t("Father Name"),
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <PhotoAvatar src={getFatherPhotoUrl(row.original)} alt={row.original.fullName} size="h-10 w-10" />
          <div>
            <div className="font-semibold">{withPrefix(row.original)}</div>
            <div className="text-sm text-muted-foreground">ID: {row.original.id}</div>
          </div>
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
      accessorKey: "churchName",
      header: t("Church"),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Church className="h-3 w-3 text-muted-foreground" />
          <span className="text-sm">{row.original.churchName || "-"}</span>
        </div>
      ),
    },
    {
      accessorKey: "clericalRank",
      header: t("Rank"),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Award className="h-3 w-3 text-muted-foreground" />
          <span className="text-sm">{row.original.clericalRankLabel || row.original.clericalRank || "-"}</span>
        </div>
      ),
    },
    {
      accessorKey: "dioceseName",
      header: t("Diocese"),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Landmark className="h-3 w-3 text-muted-foreground" />
          <span className="text-sm">{row.original.dioceseName || "-"}</span>
        </div>
      ),
    },
    {
      accessorKey: "monasticismType",
      header: t("Type"),
      cell: ({ row }) => (
        <Badge variant="outline">
          {row.original.monasticismType || "SECULAR"}
        </Badge>
      ),
    },
    {
      accessorKey: "active",
      header: t("Status"),
      cell: ({ row }) => (
        <Badge
          className={
            row.original.active
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
          }
        >
          {row.original.active ? "ACTIVE" : "INACTIVE"}
        </Badge>
      ),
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
            <DropdownMenuItem
              onClick={() => {
                setSelectedFather(row.original);
                setIsViewDialogOpen(true);
              }}
            >
              <Eye className="h-4 w-4 mr-2" /> {t("View Details")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleEdit(row.original)}>
              <Edit className="h-4 w-4 mr-2" /> {t("Edit")}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setSelectedFather(row.original);
                setTransferChurchId("");
                setIsTransferDialogOpen(true);
              }}
            >
              <ArrowRightLeft className="h-4 w-4 mr-2" /> {t("Transfer to another church")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-amber-600 focus:text-amber-600"
              onClick={() => {
                setSelectedFather(row.original);
                setIsDeactivateDialogOpen(true);
              }}
            >
              <Power className="h-4 w-4 mr-2" /> {t("Deactivate")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-red-600 focus:text-red-600"
              onClick={() => {
                setSelectedFather(row.original);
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

  // Bulk upload (POST /api/fathers/bulk-upload, multipart "file")
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const [bulkUploading, setBulkUploading] = useState(false);
  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBulkUploading(true);
    try {
      const res = await bulkUploadFathers(file);
      toast.success(res?.message || t("Fathers uploaded successfully!"));
      await loadData();
    } catch (err: any) {
      toast.error(err.message || t("Upload failed"));
    } finally {
      setBulkUploading(false);
    }
  };

  const handleAdd = () => {
    setEditingFatherId(null);
    setFormState({
      namePrefixId: "",
      firstName: "",
      middleName: "",
      lastName: "",
      christianName: "",
      motherName: "",
      phoneNumber: "",
      churchId: "",
      dioceseId: "",
      clericalRank: "PRIEST",
      monasticismType: "SECULAR",
      monasticName: "",
      placeOfBirth: "",
      nationality: "",
      ordinationDate: "",
      bishopName: "",
      ordinationPlace: "",
      spiritualInfo: [defaultSpiritualInfo],
      serviceHistory: [defaultServiceHistory],
      educationList: [defaultEducation],
    });
    setActiveTab("basic");
    setRegistrationDocuments([]);
    handleProfilePhotoChange(null);
    setIsDialogOpen(true);
  };

  // Open the form pre-filled with an existing father (PUT /api/fathers/{id})
  const handleEdit = (f: Father) => {
    const a: any = f;
    const norm = (v?: string) => (v || "").trim().toLowerCase();
    const churchId =
      a.churchId || churches.find((c) => norm(c.name) === norm(a.churchName))?.id || "";
    const dioceseId =
      a.dioceseId || dioceses.find((d) => norm(d.name) === norm(a.dioceseName))?.id || "";
    const prefixId =
      a.namePrefixId ||
      prefixOptions.find(
        (p) => norm(p.label) === norm(a.namePrefixLabel) || norm(p.amharicLabel) === norm(a.namePrefixLabel)
      )?.id ||
      "";
    const ord: any = a.ordination && typeof a.ordination === "object" ? a.ordination : {};
    setEditingFatherId(f.id);
    setFormState({
      namePrefixId: prefixId,
      firstName: f.firstName || "",
      middleName: f.middleName || "",
      lastName: f.lastName || "",
      christianName: a.christianName || "",
      motherName: a.motherName || "",
      phoneNumber: f.phoneNumber || "",
      churchId,
      dioceseId,
      clericalRank: a.clericalRank || "PRIEST",
      monasticismType: a.monasticismType || "SECULAR",
      monasticName: a.monasticName || "",
      placeOfBirth: a.placeOfBirth || "",
      nationality: a.nationality || "",
      ordinationDate: ord.ordinationDate || "",
      bishopName: ord.bishopName || "",
      ordinationPlace: ord.ordinationPlace || "",
      spiritualInfo: f.spiritualInfo && f.spiritualInfo.length ? f.spiritualInfo.map((x) => ({ ...defaultSpiritualInfo, ...x })) : [defaultSpiritualInfo],
      serviceHistory: f.serviceHistory && f.serviceHistory.length ? f.serviceHistory.map((x) => ({ ...defaultServiceHistory, ...x })) : [defaultServiceHistory],
      educationList: f.educationList && f.educationList.length ? f.educationList.map((x) => ({ ...defaultEducation, ...x })) : [defaultEducation],
    });
    setActiveTab("basic");
    setRegistrationDocuments([]);
    handleProfilePhotoChange(null);
    setIsDialogOpen(true);
  };

  const handleTransfer = async () => {
    if (!selectedFather || !transferChurchId) {
      toast.error("Please select a destination church.");
      return;
    }
    setIsSubmitting(true);
    try {
      await transferFather(selectedFather.id, transferChurchId);
      toast.success("Father transferred successfully!");
      await applyFilters(rankFilter, monasticismFilter);
    } catch (err: any) {
      toast.error(err.message || "Transfer failed");
    } finally {
      setIsSubmitting(false);
      setIsTransferDialogOpen(false);
    }
  };

  const handleDeactivate = async () => {
    if (!selectedFather) return;
    setIsSubmitting(true);
    try {
      await deactivateFather(selectedFather.id);
      toast.success("Father deactivated successfully!");
      await applyFilters(rankFilter, monasticismFilter);
    } catch (err: any) {
      toast.error(err.message || "Deactivation failed");
    } finally {
      setIsSubmitting(false);
      setIsDeactivateDialogOpen(false);
    }
  };

  const addSpiritualInfo = () => {
    setFormState({
      ...formState,
      spiritualInfo: [...formState.spiritualInfo, defaultSpiritualInfo],
    });
  };

  const removeSpiritualInfo = (index: number) => {
    setFormState({
      ...formState,
      spiritualInfo: formState.spiritualInfo.filter((_, i) => i !== index),
    });
  };

  const updateSpiritualInfo = (index: number, field: keyof SpiritualInfo, value: any) => {
    const updated = [...formState.spiritualInfo];
    updated[index] = { ...updated[index], [field]: value };
    setFormState({ ...formState, spiritualInfo: updated });
  };

  const addServiceHistory = () => {
    setFormState({
      ...formState,
      serviceHistory: [...formState.serviceHistory, defaultServiceHistory],
    });
  };

  const removeServiceHistory = (index: number) => {
    setFormState({
      ...formState,
      serviceHistory: formState.serviceHistory.filter((_, i) => i !== index),
    });
  };

  const updateServiceHistory = (index: number, field: keyof ServiceHistory, value: string) => {
    const updated = [...formState.serviceHistory];
    updated[index] = { ...updated[index], [field]: value };
    setFormState({ ...formState, serviceHistory: updated });
  };

  const addEducation = () => {
    setFormState({
      ...formState,
      educationList: [...formState.educationList, defaultEducation],
    });
  };

  const removeEducation = (index: number) => {
    setFormState({
      ...formState,
      educationList: formState.educationList.filter((_, i) => i !== index),
    });
  };

  const updateEducation = (index: number, field: keyof Education, value: string) => {
    const updated = [...formState.educationList];
    updated[index] = { ...updated[index], [field]: value };
    setFormState({ ...formState, educationList: updated });
  };

  const handleSubmit = async () => {
    if (!formState.firstName || !formState.lastName || !formState.churchId) {
      toast.error("Please fill all required fields");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        ...formState,
        namePrefixId: formState.namePrefixId || undefined,
        christianName: formState.christianName || undefined,
        motherName: formState.motherName || undefined,
        placeOfBirth: formState.placeOfBirth || undefined,
        nationality: formState.nationality || undefined,
        dioceseId: formState.dioceseId || undefined,
        ordinationDate: formState.ordinationDate || undefined,
        bishopName: formState.bishopName || undefined,
        ordinationPlace: formState.ordinationPlace || undefined,
        ordination:
          formState.ordinationDate || formState.bishopName || formState.ordinationPlace
            ? {
                ordinationDate: formState.ordinationDate || undefined,
                bishopName: formState.bishopName || undefined,
                ordinationPlace: formState.ordinationPlace || undefined,
              }
            : undefined,
      };
      // The Swagger has no father photo field, so the photo travels as a document
      // typed PROFILE_PHOTO; it is picked up again by getFatherPhotoUrl().
      const files: File[] = [];
      const types: string[] = [];
      if (profilePhoto) {
        const ext = (profilePhoto.name.split(".").pop() || "jpg").toLowerCase();
        files.push(new File([profilePhoto], `profile-photo.${ext}`, { type: profilePhoto.type }));
        types.push("PROFILE_PHOTO");
      }
      registrationDocuments.forEach((d) => {
        files.push(d);
        types.push("REGISTRATION");
      });
      if (editingFatherId) {
        await updateFather(editingFatherId, payload as any, files, files.length ? types : undefined);
        toast.success(t("Father updated successfully!"));
      } else {
        await createFather(payload, files, files.length ? types : undefined);
        toast.success("Father registered successfully!");
      }
      setEditingFatherId(null);
      await loadData();
      setIsDialogOpen(false);
      setRegistrationDocuments([]);
      handleProfilePhotoChange(null);
    } catch (err: any) {
      toast.error(err.message || "Operation failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedFather) return;

    setIsSubmitting(true);
    try {
      await deleteFather(selectedFather.id);
      toast.success("Father deleted successfully!");
      await loadData();
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    } finally {
      setIsSubmitting(false);
      setIsDeleteDialogOpen(false);
    }
  };

  const getStatusBadge = (active: boolean) => {
    return active ? (
      <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
        <CheckCircle className="h-3 w-3 mr-1" /> Active
      </Badge>
    ) : (
      <Badge variant="destructive">
        <XCircle className="h-3 w-3 mr-1" /> Inactive
      </Badge>
    );
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold">{t("Fathers")}</h1>
            <p className="text-muted-foreground">{t("Manage spiritual fathers and their information")}</p>
          </div>
          <div className="flex gap-2">
            <input
              ref={bulkInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleBulkUpload}
            />
            <Button variant="outline" size="lg" onClick={() => bulkInputRef.current?.click()} disabled={bulkUploading}>
              <Upload className="h-5 w-5 mr-2" /> {bulkUploading ? t("Uploading...") : t("Bulk Upload")}
            </Button>
            <Button onClick={handleAdd} size="lg">
              <Plus className="h-5 w-5 mr-2" /> {t("Add Father")}
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("Search by name, phone, or church...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={rankFilter} onValueChange={setRankFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <Filter className="h-3.5 w-3.5 mr-1 text-muted-foreground" />
              <SelectValue placeholder={t("Filter by rank")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t("All Ranks")}</SelectItem>
              {CLERICAL_RANKS.map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={monasticismFilter} onValueChange={setMonasticismFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder={t("Filter by type")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t("All Types")}</SelectItem>
              {MONASTICISM_TYPES.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => applyFilters(rankFilter, monasticismFilter)} disabled={loading}>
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
            data={filteredFathers}
            pagination={{
              page,
              totalPages,
              totalElements,
              pageSize: PAGE_SIZE,
              loading,
              onPageChange: (p) => applyFilters(rankFilter, monasticismFilter, p),
            }}
          />
        )}

        {/* View Father Dialog */}
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl">
                <UserCog className="h-6 w-6 text-primary" />
                {t("Father Details")}
              </DialogTitle>
            </DialogHeader>
            
            {selectedFather && (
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
                          src={getFatherPhotoUrl(selectedFather)}
                          alt={selectedFather.fullName}
                          size="h-32 w-32"
                          shape="square"
                        />
                        {!getFatherPhotoUrl(selectedFather) && (
                          <span className="text-xs text-muted-foreground">{t("No photo")}</span>
                        )}
                      </div>
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <Label className="text-muted-foreground">{t("Full Name")}</Label>
                        <p className="font-semibold text-lg">{withPrefix(selectedFather)}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">{t("ID")}</Label>
                        <p className="font-semibold">{selectedFather.id}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">{t("Phone Number")}</Label>
                        <p className="font-semibold">{selectedFather.phoneNumber || "-"}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">{t("Church")}</Label>
                        <p className="font-semibold flex items-center gap-1">
                          <Church className="h-4 w-4 text-muted-foreground" />
                          {selectedFather.churchName || "-"}
                        </p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">{t("Diocese")}</Label>
                        <p className="font-semibold flex items-center gap-1">
                          <Landmark className="h-4 w-4 text-muted-foreground" />
                          {selectedFather.dioceseName || "-"}
                        </p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">{t("Status")}</Label>
                        <div className="mt-1">{getStatusBadge(selectedFather.active)}</div>
                      </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Church & Rank Information */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Award className="h-5 w-5 text-primary" />
                      {t("Church & Rank Information")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-muted-foreground">{t("Clerical Rank")}</Label>
                        <p className="font-semibold">
                          {selectedFather.clericalRankLabel || selectedFather.clericalRank || "-"}
                        </p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">{t("Monasticism Type")}</Label>
                        <p className="font-semibold">{selectedFather.monasticismType || "-"}</p>
                      </div>
                      {selectedFather.monasticName && (
                        <div>
                          <Label className="text-muted-foreground">{t("Monastic Name")}</Label>
                          <p className="font-semibold">{selectedFather.monasticName}</p>
                        </div>
                      )}
                      {selectedFather.ordination && (
                        <div>
                          <Label className="text-muted-foreground">{t("Ordination")}</Label>
                          <p className="font-semibold">
                            {[
                              selectedFather.ordination.ordinationDate
                                ? formatDate(selectedFather.ordination.ordinationDate)
                                : "",
                              selectedFather.ordination.bishopName,
                              selectedFather.ordination.ordinationPlace,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "-"}
                          </p>
                        </div>
                      )}
                      {(selectedFather.placeOfBirth || selectedFather.nationality) && (
                        <div>
                          <Label className="text-muted-foreground">{t("Place of Birth")} / {t("Nationality")}</Label>
                          <p className="font-semibold">
                            {[selectedFather.placeOfBirth, selectedFather.nationality].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Spiritual Information Card */}
                {selectedFather.spiritualInfo && selectedFather.spiritualInfo.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Briefcase className="h-5 w-5 text-primary" />
                        {t("Spiritual Information")}
                      </CardTitle>
                      <CardDescription>
                        {t("Spiritual journey and ministry details")}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div>
                        <div className="space-y-4">
                          {selectedFather.spiritualInfo.map((info, idx) => (
                            <div key={idx} className="border rounded-lg p-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                  <Label className="text-muted-foreground">{t("Kinet Place")}</Label>
                                  <p className="font-semibold">{info.kinetPlace || "-"}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">{t("Kinet Date")}</Label>
                                  <p className="font-semibold">{info.kinetDate ? formatDate(info.kinetDate) : "-"}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">{t("Current Church Start Date")}</Label>
                                  <p className="font-semibold">{info.currentChurchStartDate ? formatDate(info.currentChurchStartDate) : "-"}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">{t("Role")}</Label>
                                  <p className="font-semibold">{info.role || "-"}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">{t("Start Date")}</Label>
                                  <p className="font-semibold">{info.startDate ? formatDate(info.startDate) : "-"}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">{t("End Date")}</Label>
                                  <p className="font-semibold">{info.endDate ? formatDate(info.endDate) : "-"}</p>
                                </div>
                              </div>
                              {/* full width under the details, so the children table has room */}
                              <FatherChildrenPanel
                                fatherId={selectedFather.id}
                                numberOfChildren={info.numberOfChildren || 0}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Service History Card */}
                {selectedFather.serviceHistory && selectedFather.serviceHistory.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Clock className="h-5 w-5 text-primary" />
                        {t("Service History")}
                      </CardTitle>
                      <CardDescription>
                        {t("Historical service records at different churches")}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="max-h-[250px]">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>{t("Church Name")}</TableHead>
                              <TableHead>{t("Start Date")}</TableHead>
                              <TableHead>{t("End Date")}</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedFather.serviceHistory.map((service, idx) => (
                              <TableRow key={idx}>
                                <TableCell className="font-medium">{service.churchName || "-"}</TableCell>
                                <TableCell>{service.startDate ? formatDate(service.startDate) : "-"}</TableCell>
                                <TableCell>{service.endDate ? formatDate(service.endDate) : "-"}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                )}

                {/* Education Card */}
                {selectedFather.educationList && selectedFather.educationList.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <GraduationCap className="h-5 w-5 text-primary" />
                        {t("Education")}
                      </CardTitle>
                      <CardDescription>
                        {t("Educational background and qualifications")}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="max-h-[250px]">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>{t("Institution")}</TableHead>
                              <TableHead>{t("Field of Study")}</TableHead>
                              <TableHead>{t("Start Date")}</TableHead>
                              <TableHead>{t("End Date")}</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedFather.educationList.map((edu, idx) => (
                              <TableRow key={idx}>
                                <TableCell className="font-medium">{edu.institutionName || "-"}</TableCell>
                                <TableCell>{edu.fieldOfStudy || "-"}</TableCell>
                                <TableCell>{edu.startDate ? formatDate(edu.startDate) : "-"}</TableCell>
                                <TableCell>{edu.endDate ? formatDate(edu.endDate) : "-"}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                )}

                {/* Transfer History Card */}
                {selectedFather.transferHistory && selectedFather.transferHistory.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <ArrowRightLeft className="h-5 w-5 text-primary" />
                        {t("Transfer History")}
                      </CardTitle>
                      <CardDescription>
                        {t("Church transfer records")}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="max-h-[250px]">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>{t("From Church")}</TableHead>
                              <TableHead>{t("To Church")}</TableHead>
                              <TableHead>{t("Transfer Date")}</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedFather.transferHistory.map((transfer, idx) => (
                              <TableRow key={idx}>
                                <TableCell className="font-medium">{transfer.fromChurchName || "-"}</TableCell>
                                <TableCell>{transfer.toChurchName || "-"}</TableCell>
                                <TableCell>
                                  {transfer.transferDate ? new Date(transfer.transferDate).toLocaleString() : "-"}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                )}

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <UserCog className="h-5 w-5 text-primary" />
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
                          setTransferChurchId("");
                          setIsTransferDialogOpen(true);
                        }}
                      >
                        <ArrowRightLeft className="h-4 w-4 mr-2" />
                        {t("Transfer to Church")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-amber-600 hover:text-amber-700"
                        onClick={() => {
                          setIsViewDialogOpen(false);
                          setIsDeactivateDialogOpen(true);
                        }}
                      >
                        <Power className="h-4 w-4 mr-2" />
                        {t("Deactivate")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700"
                        onClick={() => {
                          setIsViewDialogOpen(false);
                          setIsDeleteDialogOpen(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        {t("Delete")}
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

        {/* Add Father Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">{editingFatherId ? t("Edit Father") : t("Register New Father")}</DialogTitle>
            </DialogHeader>
            
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="basic">Basic Info</TabsTrigger>
                <TabsTrigger value="spiritual">Spiritual Info</TabsTrigger>
                <TabsTrigger value="service">Service History</TabsTrigger>
                <TabsTrigger value="education">Education</TabsTrigger>
              </TabsList>
              
              <TabsContent value="basic" className="space-y-4 py-4">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-full bg-muted overflow-hidden flex items-center justify-center shrink-0">
                    {profilePhotoPreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={profilePhotoPreview} alt="Preview" className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <Label>{t("Profile Photo")}</Label>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleProfilePhotoChange(e.target.files?.[0] || null)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("Prefix")}</Label>
                    <Select
                      value={formState.namePrefixId || "none"}
                      onValueChange={(v) => setFormState({ ...formState, namePrefixId: v === "none" ? "" : v })}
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
                      onChange={(e) => setFormState({ ...formState, firstName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Middle Name")}</Label>
                    <Input
                      value={formState.middleName}
                      onChange={(e) => setFormState({ ...formState, middleName: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("Last Name")} *</Label>
                    <Input
                      value={formState.lastName}
                      onChange={(e) => setFormState({ ...formState, lastName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Christian Name")}</Label>
                    <Input
                      value={formState.christianName || ""}
                      onChange={(e) => setFormState({ ...formState, christianName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Mother's Name")}</Label>
                    <Input
                      value={formState.motherName || ""}
                      onChange={(e) => setFormState({ ...formState, motherName: e.target.value })}
                    />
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <PhoneInput
                    className="space-y-1.5 [&>label]:mb-0"
                    label={t("Phone Number")}
                    value={formState.phoneNumber}
                    onChange={(v) => setFormState({ ...formState, phoneNumber: v })}
                  />
                  <div className="space-y-1.5">
                    <Label>{t("Registration Documents")}</Label>
                    <Input
                      type="file"
                      multiple
                      onChange={(e) => setRegistrationDocuments(Array.from(e.target.files || []))}
                    />
                    {registrationDocuments.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {registrationDocuments.length} {t("file(s) selected")}
                      </p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("Church")} *</Label>
                    <SearchableSelect
                      value={formState.churchId}
                      onChange={(v) => setFormState({ ...formState, churchId: v })}
                      options={churches.map((church) => ({ value: church.id, label: church.name }))}
                      placeholder={t("Select church")}
                      searchPlaceholder={t("Search churches...")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Diocese")}</Label>
                    <SearchableSelect
                      value={formState.dioceseId}
                      onChange={(v) => setFormState({ ...formState, dioceseId: v })}
                      options={dioceses.map((d) => ({ value: d.id, label: d.name }))}
                      placeholder={t("Select diocese")}
                      searchPlaceholder={t("Search dioceses...")}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("Clerical Rank")}</Label>
                    <Select
                      value={formState.clericalRank}
                      onValueChange={(v) => setFormState({ ...formState, clericalRank: v })}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CLERICAL_RANKS.map((r) => (
                          <SelectItem key={r} value={r}>
                            {r}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Monasticism Type")}</Label>
                    <Select
                      value={formState.monasticismType}
                      onValueChange={(v) => setFormState({ ...formState, monasticismType: v })}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MONASTICISM_TYPES.map((m) => (
                          <SelectItem key={m} value={m}>
                            {m}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("Ordination Date")}</Label>
                    <DateInput value={formState.ordinationDate} onChange={(e) => setFormState({ ...formState, ordinationDate: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Ordaining Bishop")}</Label>
                    <Input value={formState.bishopName} onChange={(e) => setFormState({ ...formState, bishopName: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("Ordination Place")}</Label>
                    <Input value={formState.ordinationPlace} onChange={(e) => setFormState({ ...formState, ordinationPlace: e.target.value })} />
                  </div>
                </div>
                {formState.monasticismType === "MONK" && (
                  <div>
                    <Label>{t("Monastic Name")}</Label>
                    <Input
                      value={formState.monasticName}
                      onChange={(e) => setFormState({ ...formState, monasticName: e.target.value })}
                      placeholder={t("e.g. Abba X")}
                    />
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="spiritual" className="space-y-4 py-4">
                {formState.spiritualInfo.map((info, index) => (
                  <div key={index} className="border p-4 rounded-lg space-y-3">
                    <div className="flex justify-between items-center">
                      <Label className="font-semibold">Spiritual Info #{index + 1}</Label>
                      {index > 0 && (
                        <Button variant="ghost" size="sm" onClick={() => removeSpiritualInfo(index)}>
                          Remove
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Kinet Place</Label>
                        <Input
                          value={info.kinetPlace}
                          onChange={(e) => updateSpiritualInfo(index, "kinetPlace", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Kinet Date</Label>
                        <DateInput
                          value={info.kinetDate}
                          onChange={(e) => updateSpiritualInfo(index, "kinetDate", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Current Church Start Date</Label>
                        <DateInput
                          value={info.currentChurchStartDate}
                          onChange={(e) => updateSpiritualInfo(index, "currentChurchStartDate", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Role</Label>
                        <Input
                          value={info.role}
                          onChange={(e) => updateSpiritualInfo(index, "role", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Start Date</Label>
                        <DateInput
                          value={info.startDate}
                          onChange={(e) => updateSpiritualInfo(index, "startDate", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>End Date</Label>
                        <DateInput
                          value={info.endDate}
                          onChange={(e) => updateSpiritualInfo(index, "endDate", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Number of Children</Label>
                        <Input
                          type="number"
                          value={info.numberOfChildren}
                          onChange={(e) => updateSpiritualInfo(index, "numberOfChildren", parseInt(e.target.value))}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={addSpiritualInfo} className="w-full">
                  + Add Spiritual Info
                </Button>
              </TabsContent>
              
              <TabsContent value="service" className="space-y-4 py-4">
                {formState.serviceHistory.map((service, index) => (
                  <div key={index} className="border p-4 rounded-lg space-y-3">
                    <div className="flex justify-between items-center">
                      <Label className="font-semibold">Service #{index + 1}</Label>
                      {index > 0 && (
                        <Button variant="ghost" size="sm" onClick={() => removeServiceHistory(index)}>
                          Remove
                        </Button>
                      )}
                    </div>
                    <div>
                      <Label>Church Name</Label>
                      <Input
                        value={service.churchName}
                        onChange={(e) => updateServiceHistory(index, "churchName", e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Start Date</Label>
                        <DateInput
                          value={service.startDate}
                          onChange={(e) => updateServiceHistory(index, "startDate", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>End Date</Label>
                        <DateInput
                          value={service.endDate}
                          onChange={(e) => updateServiceHistory(index, "endDate", e.target.value)}
                        />
                      </div>
                    </div>
                    <div>
                      <Label>Supporting Document</Label>
                      <Input
                        type="file"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setRegistrationDocuments((prev) => [...prev, file]);
                        }}
                      />
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={addServiceHistory} className="w-full">
                  + Add Service History
                </Button>
              </TabsContent>
              
              <TabsContent value="education" className="space-y-4 py-4">
                {formState.educationList.map((edu, index) => (
                  <div key={index} className="border p-4 rounded-lg space-y-3">
                    <div className="flex justify-between items-center">
                      <Label className="font-semibold">Education #{index + 1}</Label>
                      {index > 0 && (
                        <Button variant="ghost" size="sm" onClick={() => removeEducation(index)}>
                          Remove
                        </Button>
                      )}
                    </div>
                    <div>
                      <Label>Institution Name</Label>
                      <Input
                        value={edu.institutionName}
                        onChange={(e) => updateEducation(index, "institutionName", e.target.value)}
                      />
                    </div>
                    <div>
                      <Label>Field of Study</Label>
                      <Input
                        value={edu.fieldOfStudy}
                        onChange={(e) => updateEducation(index, "fieldOfStudy", e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Start Date</Label>
                        <DateInput
                          value={edu.startDate}
                          onChange={(e) => updateEducation(index, "startDate", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>End Date</Label>
                        <DateInput
                          value={edu.endDate}
                          onChange={(e) => updateEducation(index, "endDate", e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={addEducation} className="w-full">
                  + Add Education
                </Button>
              </TabsContent>
            </Tabs>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSubmitting}>
                {t("Cancel")}
              </Button>
              {(() => {
                const steps = ["basic", "spiritual", "service", "education"];
                const idx = steps.indexOf(activeTab);
                const isLast = idx === steps.length - 1;
                if (!isLast) {
                  return (
                    <Button
                      type="button"
                      onClick={() => setActiveTab(steps[Math.min(idx + 1, steps.length - 1)])}
                    >
                      {t("Next")}
                    </Button>
                  );
                }
                return (
                  <Button onClick={handleSubmit} disabled={isSubmitting}>
                    {isSubmitting ? t("Saving...") : editingFatherId ? t("Save Changes") : t("Register")}
                  </Button>
                );
              })()}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Transfer Dialog */}
        <Dialog open={isTransferDialogOpen} onOpenChange={setIsTransferDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("Transfer Father")}</DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground text-sm">
              {t("Move")} <strong>{selectedFather?.fullName}</strong> {t("to a new church.")}
            </p>
            <div>
              <Label>{t("New Church")} *</Label>
              <SearchableSelect
                value={transferChurchId}
                onChange={setTransferChurchId}
                options={churches.map((church) => ({ value: church.id, label: church.name }))}
                placeholder={t("Select destination church")}
                searchPlaceholder={t("Search churches...")}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsTransferDialogOpen(false)}>
                {t("Cancel")}
              </Button>
              <Button onClick={handleTransfer} disabled={isSubmitting}>
                {isSubmitting ? t("Transferring...") : t("Transfer")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Deactivate Dialog */}
        <Dialog open={isDeactivateDialogOpen} onOpenChange={setIsDeactivateDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("Deactivate Father?")}</DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground">
              {t("Are you sure you want to deactivate")} <strong>{selectedFather?.fullName}</strong>?
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeactivateDialogOpen(false)}>
                {t("Cancel")}
              </Button>
              <Button variant="destructive" onClick={handleDeactivate} disabled={isSubmitting}>
                {isSubmitting ? t("Deactivating...") : t("Deactivate")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("Delete Father?")}</DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground">
              {t("Are you sure you want to delete")} <strong>{selectedFather?.fullName}</strong>?
              {t("This action cannot be undone.")}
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
      </div>
    </DashboardLayout>
  );
}