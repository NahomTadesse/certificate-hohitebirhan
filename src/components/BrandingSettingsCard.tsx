"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ImageIcon, Loader2, Palette, RotateCcw, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BrandingImage, BrandingSettings, fetchBranding, updateBranding } from "@/services/brandingService";
import { API_BASE, DEFAULT_ASSETS } from "@/config/branding";
import { apiErrorMessage } from "@/utils/passwordRules";

const MAX_BYTES = 1024 * 1024;
const ACCEPT = ".png,.jpg,.jpeg,.webp,.gif,.ico,image/png,image/jpeg,image/webp,image/gif,image/x-icon,image/vnd.microsoft.icon";

const IMAGES: { key: BrandingImage; label: string; hint: string; fallback: string; field: keyof BrandingSettings }[] = [
  { key: "logo", label: "Logo", hint: "Header, login page and ID cards. Square PNG, at least 256×256.", fallback: DEFAULT_ASSETS.logo, field: "logoUrl" },
  { key: "favicon", label: "Browser tab icon", hint: "ICO or PNG, 32×32 or 64×64.", fallback: DEFAULT_ASSETS.favicon, field: "faviconUrl" },
  { key: "appleIcon", label: "Phone home-screen icon", hint: "PNG, 180×180.", fallback: DEFAULT_ASSETS["apple-icon"], field: "appleIconUrl" },
];

/** Settings → Branding (admins): app name, logo and browser icons, saved in the backend. */
export default function BrandingSettingsCard() {
  const { t } = useTranslation();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<BrandingSettings>({});
  const [text, setText] = useState({ appName: "", shortName: "", description: "" });
  const [files, setFiles] = useState<Partial<Record<BrandingImage, File | null>>>({});
  const [previews, setPreviews] = useState<Partial<Record<BrandingImage, string>>>({});
  const [reset, setReset] = useState<BrandingImage[]>([]);
  const inputs = useRef<Partial<Record<BrandingImage, HTMLInputElement | null>>>({});

  const load = () =>
    fetchBranding()
      .then((b) => {
        setSaved(b);
        setText({ appName: b.appName || "", shortName: b.shortName || "", description: b.description || "" });
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  // free preview URLs
  useEffect(() => () => Object.values(previews).forEach((u) => u && URL.revokeObjectURL(u)), [previews]);

  const pick = (key: BrandingImage, file?: File) => {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      toast.error(t("Images must be 1 MB or smaller."));
      return;
    }
    if (/svg/i.test(file.type) || /\.svg$/i.test(file.name)) {
      toast.error(t("SVG files are not allowed. Use PNG, JPG, WebP, GIF or ICO."));
      return;
    }
    setFiles((f) => ({ ...f, [key]: file }));
    setPreviews((p) => ({ ...p, [key]: URL.createObjectURL(file) }));
    setReset((r) => r.filter((x) => x !== key));
  };

  const resetToDefault = (key: BrandingImage) => {
    setFiles((f) => ({ ...f, [key]: null }));
    setPreviews((p) => ({ ...p, [key]: undefined }));
    setReset((r) => (r.includes(key) ? r : [...r, key]));
    if (inputs.current[key]) inputs.current[key]!.value = "";
  };

  const currentSrc = (img: (typeof IMAGES)[number]) => {
    if (previews[img.key]) return previews[img.key]!;
    if (reset.includes(img.key)) return img.fallback;
    const url = saved[img.field] as string | null | undefined;
    return url ? `${API_BASE}${url}` : img.fallback;
  };

  const changed =
    text.appName !== (saved.appName || "") ||
    text.shortName !== (saved.shortName || "") ||
    text.description !== (saved.description || "") ||
    Object.values(files).some(Boolean) ||
    reset.length > 0;

  const save = async () => {
    setSaving(true);
    try {
      const res = await updateBranding({ ...text, files, reset });
      if (res && res.success === false) throw new Error(res.message);
      toast.success(t("Branding saved. It may take a moment to show everywhere."));
      setFiles({});
      setPreviews({});
      setReset([]);
      await load();
      router.refresh(); // re-render the header / tab title with the new branding
    } catch (e) {
      toast.error(apiErrorMessage(e) || t("Could not save the branding"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Palette className="h-4 w-4 text-primary" /> {t("Branding")}
        </CardTitle>
        <CardDescription>
          {t("Name and logo shown on every page, the login screen, the browser tab and ID cards. Admins only.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {loading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> {t("Loading...")}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="brand-name">{t("App name")}</Label>
                <Input
                  id="brand-name"
                  maxLength={120}
                  placeholder="Hohite Birhan Certificates"
                  value={text.appName}
                  onChange={(e) => setText({ ...text, appName: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="brand-short">{t("Short name")}</Label>
                <Input
                  id="brand-short"
                  maxLength={60}
                  placeholder={t("Used in the browser tab")}
                  value={text.shortName}
                  onChange={(e) => setText({ ...text, shortName: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="brand-desc">{t("Description")}</Label>
              <Input
                id="brand-desc"
                maxLength={500}
                placeholder={t("Shown by search engines and link previews")}
                value={text.description}
                onChange={(e) => setText({ ...text, description: e.target.value })}
              />
            </div>
            <p className="text-xs text-muted-foreground">{t("Leave a field empty to use the default.")}</p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {IMAGES.map((img) => (
                <div key={img.key} className="space-y-2 rounded-lg border p-3">
                  <Label>{t(img.label)}</Label>
                  <div className="flex h-24 items-center justify-center rounded-md bg-muted/50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={currentSrc(img)}
                      alt=""
                      className={img.key === "favicon" ? "h-12 w-12 object-contain" : "max-h-20 max-w-full object-contain"}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">{t(img.hint)}</p>
                  <input
                    ref={(el) => {
                      inputs.current[img.key] = el;
                    }}
                    type="file"
                    accept={ACCEPT}
                    className="hidden"
                    onChange={(e) => pick(img.key, e.target.files?.[0])}
                  />
                  <div className="flex gap-2">
                    <Button type="button" size="sm" variant="outline" className="flex-1" onClick={() => inputs.current[img.key]?.click()}>
                      <Upload className="mr-1.5 h-3.5 w-3.5" /> {t("Upload")}
                    </Button>
                    {(saved[img.field] || files[img.key]) && !reset.includes(img.key) && (
                      <Button type="button" size="sm" variant="ghost" title={t("Use default")} onClick={() => resetToDefault(img.key)}>
                        <RotateCcw className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                  {files[img.key] && (
                    <p className="flex items-center gap-1 truncate text-xs text-emerald-700">
                      <ImageIcon className="h-3 w-3 shrink-0" /> {files[img.key]!.name}
                    </p>
                  )}
                  {reset.includes(img.key) && <p className="text-xs text-amber-700">{t("Will use the default")}</p>}
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <Button onClick={save} disabled={!changed || saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t("Save branding")}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
