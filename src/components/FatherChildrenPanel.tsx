"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Child, fetchChildrenByFatherPage } from "@/services/childrenService";
import { formatDate } from "@/utils/ethiopianDate";

interface FatherChildrenPanelProps {
  fatherId: string;
  /** Number shown in "Number of Children" (from the spiritual info record). */
  numberOfChildren: number;
  /** Rows shown before "+ N more · View all". */
  previewSize?: number;
}

/**
 * "Number of Children" with a Show/Hide children button. Opening it lists the
 * children assigned to this father (GET /api/children/father/{fatherId}, newest first).
 */
export default function FatherChildrenPanel({
  fatherId,
  numberOfChildren,
  previewSize = 3,
}: FatherChildrenPanelProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [children, setChildren] = useState<Child[]>([]);
  const [total, setTotal] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async (size: number) => {
    setLoading(true);
    setError(null);
    try {
      const page = await fetchChildrenByFatherPage(fatherId, 0, size);
      setChildren(page.content || []);
      setTotal(page.totalElements ?? page.content?.length ?? 0);
      setLoaded(true);
    } catch {
      setError(t("Could not load children."));
    } finally {
      setLoading(false);
    }
  };

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && !loaded) load(previewSize);
  };

  const viewAll = () => {
    setShowAll(true);
    load(Math.max(total, previewSize));
  };

  const childName = (c: Child) =>
    [
      c.namePrefixLabel,
      c.fullName || [c.firstName, c.middleName, c.lastName].filter(Boolean).join(" "),
    ]
      .filter(Boolean)
      .join(" ");

  const genderLabel = (g?: string) =>
    g === "MALE" ? t("Male") : g === "FEMALE" ? t("Female") : "-";

  const remaining = total - children.length;

  return (
    <div
      className={`md:col-span-2 rounded-lg border p-3 transition-colors ${
        open ? "border-amber-300 bg-amber-50 dark:bg-amber-950/20" : "border-transparent -m-3"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <Label className="text-muted-foreground">{t("Number of Children")}</Label>
          <p className="font-semibold">{numberOfChildren || 0}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={toggle}
          aria-expanded={open}
          className="gap-1 bg-background"
        >
          {open ? t("Hide children") : t("Show children")}
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
      </div>

      {open && (
        <div className="mt-3">
          {loading && <p className="py-2 text-sm text-muted-foreground">{t("Loading...")}</p>}
          {!loading && error && <p className="py-2 text-sm text-destructive">{error}</p>}
          {!loading && !error && children.length === 0 && (
            <p className="py-2 text-sm text-muted-foreground">{t("No children assigned to this father.")}</p>
          )}

          {!loading && !error && children.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground">
                  <tr className="border-b border-amber-200">
                    <th className="py-2 pr-3 font-normal">{t("Name")}</th>
                    <th className="py-2 pr-3 font-normal">{t("Sebeka ID")}</th>
                    <th className="py-2 pr-3 font-normal">{t("Gender")}</th>
                    <th className="py-2 pr-3 font-normal">{t("Date of Birth")}</th>
                    <th className="py-2 font-normal">{t("Status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {children.map((c) => (
                    <tr key={c.id} className="border-b border-amber-100 last:border-0">
                      <td className="py-2 pr-3">{childName(c)}</td>
                      <td className="py-2 pr-3">{c.sebekaMemberId || "-"}</td>
                      <td className="py-2 pr-3">{genderLabel(c.gender)}</td>
                      <td className="py-2 pr-3">{c.dateOfBirth ? formatDate(c.dateOfBirth) : "-"}</td>
                      <td className="py-2">
                        <Badge
                          variant="outline"
                          className={
                            c.active === false
                              ? "border-red-200 bg-red-50 text-red-700"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700"
                          }
                        >
                          {c.active === false ? t("Inactive") : t("Active")}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!showAll && remaining > 0 && (
                <button
                  type="button"
                  onClick={viewAll}
                  className="mt-2 text-sm text-muted-foreground hover:text-foreground hover:underline"
                >
                  + {remaining} {t("more")} · {t("View all")}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
