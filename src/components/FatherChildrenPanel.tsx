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
      className={`mt-4 rounded-lg border p-4 transition-colors ${
        open ? "border-amber-300 bg-amber-50/70 dark:bg-amber-950/20" : "border-border bg-muted/30"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <Label className="text-muted-foreground">{t("Number of Children")}</Label>
          <p className="text-lg font-semibold">{numberOfChildren || 0}</p>
          {loaded && total !== numberOfChildren && (
            <span className="text-xs text-muted-foreground">
              ({total} {t("registered in the system")})
            </span>
          )}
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
            <div className="overflow-x-auto rounded-md border border-amber-200 bg-background">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr className="border-b">
                    <th className="px-3 py-2 font-medium">{t("Name")}</th>
                    <th className="whitespace-nowrap px-3 py-2 font-medium">{t("Sebeka ID")}</th>
                    <th className="px-3 py-2 font-medium">{t("Gender")}</th>
                    <th className="whitespace-nowrap px-3 py-2 font-medium">{t("Date of Birth")}</th>
                    <th className="px-3 py-2 font-medium">{t("Status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {children.map((c) => (
                    <tr key={c.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="px-3 py-2.5 font-medium">{childName(c)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs">{c.sebekaMemberId || "-"}</td>
                      <td className="px-3 py-2.5">{genderLabel(c.gender)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">{c.dateOfBirth ? formatDate(c.dateOfBirth) : "-"}</td>
                      <td className="px-3 py-2.5">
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
                  className="w-full border-t px-3 py-2 text-left text-sm text-primary hover:bg-muted/30"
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
