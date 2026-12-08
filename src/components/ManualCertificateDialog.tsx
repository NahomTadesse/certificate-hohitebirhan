"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CertificateViewDialog } from "@/components/CertificateView";
import ManualCertificateForm, { MANUAL_TYPE_LABELS } from "@/components/ManualCertificateForm";
import { CertificateType } from "@/services/certificateService";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Initial certificate type */
  defaultType: CertificateType;
  /** Types the user may choose from. One entry = type is fixed. */
  allowedTypes?: CertificateType[];
  /** Pre-fill the origin church name (e.g. currently selected church) */
  defaultChurchName?: string;
  /** Called with the API response after a successful save */
  onCreated?: (response: unknown) => void;
}

/**
 * Manual (guest) certificate in a dialog. Same form as the "Guest" tab of Generate Certificate,
 * so a guest certificate looks and saves the same wherever it is created.
 */
export default function ManualCertificateDialog({
  open,
  onClose,
  defaultType,
  allowedTypes,
  defaultChurchName,
  onCreated,
}: Props) {
  const { t } = useTranslation();
  const types = allowedTypes && allowedTypes.length > 0 ? allowedTypes : [defaultType];
  // the generated certificate, shown like a normal one right after saving
  const [generated, setGenerated] = useState<{ type: CertificateType; data: Record<string, unknown> } | null>(null);

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-2xl">
              {t("Manual")} {types.length === 1 ? t(MANUAL_TYPE_LABELS[types[0]]) : t("Certificate")}
            </DialogTitle>
            <DialogDescription>{t("For someone who is not registered as a member (guest).")}</DialogDescription>
          </DialogHeader>

          <div className="max-h-[70vh] overflow-y-auto py-2 pr-1">
            {open && (
              <ManualCertificateForm
                types={types}
                defaultType={defaultType}
                defaultChurchName={defaultChurchName}
                secondaryAction={
                  <Button variant="ghost" onClick={onClose}>
                    {t("Cancel")}
                  </Button>
                }
                onIssued={({ type, record, response }) => {
                  setGenerated({ type, data: record });
                  onCreated?.(response);
                  onClose();
                }}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {generated && (
        <CertificateViewDialog open onClose={() => setGenerated(null)} type={generated.type} data={generated.data} />
      )}
    </>
  );
}
