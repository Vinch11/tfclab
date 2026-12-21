/**
 * Configuration Page - Gestion des thèmes et préférences utilisateur
 */

import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings, Palette, Check, LayoutDashboard, Trophy, BookOpen, Link2, CheckCircle2, RefreshCw, AlertCircle, Download, Image, Upload, RotateCcw } from "lucide-react";
import { useTheme, THEME_ORDER, Theme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";
import { AdvancedLayoutEditor } from "./AdvancedLayoutEditor";
import { ReportSectionOrderEditor } from "./ReportSectionOrderEditor";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { useAppLogo } from "@/hooks/useAppLogo";
import { useGettingStartedVisibility } from "./GettingStartedChecklist";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { NolioLinkAthletesDialog } from "./NolioLinkAthletesDialog";
import { NolioImportPeriodDialog, type NolioImportPeriod } from "./NolioImportPeriodDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type LinkedAthlete = { id: string; name: string; nolio_id: number };

export function ConfigurationPage() {
  const { theme, setTheme, themeConfig } = useTheme();
  const { preferences, setPreference } = useUserPreferences();
  const gettingStartedVisibility = useGettingStartedVisibility();
  const { user, session } = useAuth();
  const { logoUrl, isCustom: hasCustomLogo, setLogo } = useAppLogo();
  const [logoUploading, setLogoUploading] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const MAX_LOGO_SIZE_BYTES = 1_000_000; // 1 Mo — stocké en base64 dans la ligne profil

  const handleLogoFileChange = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast({ title: "Format non supporté", description: "Choisissez un fichier image (PNG, JPG, SVG...).", variant: "destructive" });
      return;
    }
    if (file.size > MAX_LOGO_SIZE_BYTES) {
      toast({ title: "Fichier trop volumineux", description: "Le logo doit faire moins de 1 Mo.", variant: "destructive" });
      return;
    }
    setLogoUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await setLogo(reader.result as string);
        toast({ title: "Logo mis à jour", description: "Le nouveau logo s'affiche désormais dans l'application et vos rapports exportés." });
      } catch (err) {
        console.error("Failed to save custom logo", err);
        const detail = (err as { message?: string })?.message;
        toast({
          title: "Erreur",
          description: detail ? `Impossible d'enregistrer le logo : ${detail}` : "Impossible d'enregistrer le logo.",
          variant: "destructive",
        });
      } finally {
        setLogoUploading(false);
      }
    };
    reader.onerror = () => {
      setLogoUploading(false);
      toast({ title: "Erreur", description: "Impossible de lire le fichier.", variant: "destructive" });
    };
    reader.readAsDataURL(file);
  };

  const handleLogoReset = async () => {
    setLogoUploading(true);
    try {
      await setLogo(null);
      toast({ title: "Logo par défaut restauré" });
    } catch (err) {
      console.error("Failed to reset logo", err);
      const detail = (err as { message?: string })?.message;
      toast({
        title: "Erreur",
        description: detail ? `Impossible de réinitialiser le logo : ${detail}` : "Impossible de réinitialiser le logo.",
        variant: "destructive",
      });
    } finally {
      setLogoUploading(false);
    }
  };

  const [nolioConnected, setNolioConnected] = useState(false);
  const [nolioLoading, setNolioLoading] = useState(false);
  const [nolioJustConnected, setNolioJustConnected] = useState(false);
  const [nolioSyncing, setNolioSyncing] = useState(false);
  const [nolioSyncError, setNolioSyncError] = useState<string | null>(null);
  const [nolioSyncSuccess, setNolioSyncSuccess] = useState<{ count: number; linkedTotal: number; message: string } | null>(null);
  const [nolioLastSyncAt, setNolioLastSyncAt] = useState<string | null>(null);
  const [nolioLinkOpen, setNolioLinkOpen] = useState(false);

  const [nolioMetricsLoading, setNolioMetricsLoading] = useState(false);
  const [nolioMetricsError, setNolioMetricsError] = useState<string | null>(null);
  const [nolioMetricsSuccess, setNolioMetricsSuccess] = useState<{ created: number; updated: number; message: string } | null>(null);

  const [nolioRecordsLoading, setNolioRecordsLoading] = useState(false);
  const [nolioRecordsResult, setNolioRecordsResult] = useState<{
    message: string;
    isError: boolean;
    summary?: Array<{ athlete: string; imported: number; errors?: string[] }>;
  } | null>(null);
  const [nolioRecordsPeriodOpen, setNolioRecordsPeriodOpen] = useState(false);

  

  const [linkedAthletes, setLinkedAthletes] = useState<LinkedAthlete[]>([]);
  const [syncTarget, setSyncTarget] = useState<string>("all");
  const [metricsTarget, setMetricsTarget] = useState<string>("all");

  // Détecte ?nolio=connected dans l'URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("nolio") === "connected") {
      setNolioJustConnected(true);
      toast({ title: "Nolio connecté avec succès", description: "Votre compte Nolio est maintenant lié." });
      // Nettoie l'URL
      params.delete("nolio");
      const newSearch = params.toString();
      const newUrl = window.location.pathname + (newSearch ? `?${newSearch}` : "") + window.location.hash;
      window.history.replaceState({}, "", newUrl);
    }
  }, []);

  // Vérifie si un token Nolio valide existe
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("nolio_tokens")
        .select("expires_at")
        .eq("user_id", user.id)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        console.error("Failed to load nolio token status", error);
        return;
      }
      setNolioConnected(!!data);
    })();
    return () => { cancelled = true; };
  }, [user, nolioJustConnected]);

  // Charge la date de dernière synchro réussie
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("nolio_sync_log")
        .select("synced_at")
        .eq("user_id", user.id)
        .eq("status", "success")
        .order("synced_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        console.error("Failed to load last sync", error);
        return;
      }
      setNolioLastSyncAt(data?.synced_at ?? null);
    })();
    return () => { cancelled = true; };
  }, [user, nolioSyncSuccess, nolioMetricsSuccess]);

  // Charge la liste des athlètes liés à Nolio (nolio_id non null)
  useEffect(() => {
    if (!user || !nolioConnected) { setLinkedAthletes([]); return; }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("athletes")
        .select("id, name, nolio_id")
        .eq("coach_id", user.id)
        .not("nolio_id", "is", null)
        .order("name", { ascending: true });
      if (cancelled) return;
      if (error) { console.error("Failed to load linked athletes", error); return; }
      setLinkedAthletes(((data ?? []) as Array<{ id: string; name: string; nolio_id: number }>).map(a => ({
        id: a.id, name: a.name, nolio_id: Number(a.nolio_id),
      })));
    })();
    return () => { cancelled = true; };
  }, [user, nolioConnected, nolioSyncSuccess, nolioMetricsSuccess]);

  const handleConnectNolio = async () => {
    if (!session?.access_token) {
      toast({ title: "Connexion requise", description: "Veuillez vous connecter pour lier Nolio.", variant: "destructive" });
      return;
    }
    setNolioLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("nolio-oauth/start", {
        method: "GET",
      });
      if (error) throw error;
      const url = (data as { url?: string })?.url;
      if (!url) throw new Error("URL OAuth manquante");
      window.location.href = url;
    } catch (e) {
      console.error("Nolio connect failed", e);
      toast({ title: "Erreur Nolio", description: (e as Error).message ?? "Impossible de démarrer l'authentification.", variant: "destructive" });
      setNolioLoading(false);
    }
  };

  const handleDisconnectNolio = async () => {
    if (!user) return;
    setNolioLoading(true);
    const { error } = await supabase.from("nolio_tokens").delete().eq("user_id", user.id);
    setNolioLoading(false);
    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
      return;
    }
    setNolioConnected(false);
    toast({ title: "Nolio déconnecté" });
  };
  const handleSyncNolio = async () => {
    if (!session?.access_token) return;
    setNolioSyncing(true);
    setNolioSyncError(null);
    setNolioSyncSuccess(null);
    try {
      const target = linkedAthletes.find(a => a.id === syncTarget);
      const body = target ? { athlete_id: target.id, nolio_id: target.nolio_id } : {};
      const { data, error } = await supabase.functions.invoke("nolio-sync", { method: "POST", body });
      if (error) throw error;
      const count = (data as { athletes_count?: number })?.athletes_count ?? 0;
      const linkedTotal = (data as { linked_total?: number })?.linked_total ?? 0;
      const message =
        (data as { message?: string })?.message ??
        (target
          ? `${target.name} — ${count} mis à jour`
          : `Synchronisation réussie — ${linkedTotal} athlètes liés à Nolio, ${count} mis à jour`);
      const ok = (data as { ok?: boolean })?.ok ?? true;
      if (!ok) {
        const errs = (data as { errors?: string[] })?.errors?.join(" | ") ?? "Erreur inconnue";
        throw new Error(errs);
      }
      setNolioSyncSuccess({ count, linkedTotal, message });
      toast({ title: "Synchronisation réussie", description: message });
    } catch (e) {
      const msg = (e as Error).message ?? "Échec de la synchronisation";
      console.error("Nolio sync failed", e);
      setNolioSyncError(msg);
      toast({ title: "Erreur de synchronisation", description: msg, variant: "destructive" });
    } finally {
      setNolioSyncing(false);
    }
  };

  const handleImportNolioMetrics = async () => {
    if (!session?.access_token) return;
    setNolioMetricsLoading(true);
    setNolioMetricsError(null);
    setNolioMetricsSuccess(null);
    try {
      const target = linkedAthletes.find(a => a.id === metricsTarget);
      const body = target ? { athlete_id: target.id, nolio_id: target.nolio_id } : {};
      const { data, error } = await supabase.functions.invoke("nolio-metrics", { method: "POST", body });
      if (error) throw error;
      const ok = (data as { ok?: boolean })?.ok ?? true;
      if (!ok) {
        const errs = (data as { warnings?: string[] })?.warnings?.join(" | ") ?? "Erreur inconnue";
        throw new Error(errs);
      }
      const created = (data as { created?: number })?.created ?? 0;
      const updated = (data as { updated?: number })?.updated ?? 0;
      const totalChanged = created + updated;
      const prefix = target ? `${target.name} — ` : "";
      if (totalChanged > 0) {
        // Le bilan actif est complété (FC repos, FC max, poids vides) ; un bilan n'est créé que s'il n'en existe aucun.
        const parts = [updated > 0 ? `${updated} bilan${updated > 1 ? "s" : ""} complété${updated > 1 ? "s" : ""}` : "", created > 0 ? `${created} bilan${created > 1 ? "s" : ""} créé${created > 1 ? "s" : ""}` : ""].filter(Boolean);
        const message = `${prefix}${parts.join(", ")}`;
        setNolioMetricsSuccess({ created, updated, message });
        toast({ title: "Métriques importées", description: message });
      } else {
        const message = `${prefix}Aucune nouvelle métrique détectée`;
        setNolioMetricsSuccess({ created: 0, updated: 0, message });
        toast({ title: "Métriques à jour", description: message });
      }
    } catch (e) {
      const msg = (e as Error).message ?? "Échec de l'import des métriques";
      console.error("Nolio metrics import failed", e);
      setNolioMetricsError(msg);
      toast({ title: "Erreur d'import", description: msg, variant: "destructive" });
    } finally {
      setNolioMetricsLoading(false);
    }
  };

  const handleImportNolioRecords = async (period: NolioImportPeriod) => {
    if (!session?.access_token) {
      setNolioRecordsResult({ message: "Pas de session active", isError: true });
      return;
    }
    if (!period.athleteIds || period.athleteIds.length === 0) {
      setNolioRecordsResult({ message: "Aucun athlète sélectionné", isError: true });
      return;
    }
    setNolioRecordsLoading(true);
    setNolioRecordsResult(null);

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
    const url = `${supabaseUrl}/functions/v1/nolio-records`;
    console.log("[nolio-records] calling", url, period);

    try {
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string,
        },
        body: JSON.stringify({
          date_from: period.dateFrom,
          date_to: period.dateTo,
          athlete_ids: period.athleteIds,
          force_overwrite: period.forceOverwrite === true,
        }),
      });
      const rawBody = await resp.text();
      console.log("[nolio-records] status", resp.status, "body", rawBody);

      if (!resp.ok) {
        setNolioRecordsResult({ message: `HTTP ${resp.status}: ${rawBody.slice(0, 200)}`, isError: true });
        toast({ title: "Erreur d'import", description: `HTTP ${resp.status}`, variant: "destructive" });
        return;
      }
      let parsed: any = null;
      try { parsed = JSON.parse(rawBody); } catch { /* ignore */ }
      const total = parsed?.total_records ?? 0;
      const processed = parsed?.athletes_processed ?? 0;
      const summary = Array.isArray(parsed?.summary) ? parsed.summary : undefined;
      const fmtFr = (s: string) => new Date(s).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "2-digit" });
      const message = `${total} record${total > 1 ? "s" : ""} importé${total > 1 ? "s" : ""} pour ${processed} athlète${processed > 1 ? "s" : ""} sur la période du ${fmtFr(period.dateFrom)} au ${fmtFr(period.dateTo)}`;
      setNolioRecordsResult({ message, isError: false, summary });
      toast({ title: "Records Nolio importés", description: message });
      setNolioRecordsPeriodOpen(false);
    } catch (e) {
      const msg = (e as Error).message ?? "Échec de l'import des records";
      console.error("[nolio-records] fetch failed (pré-edge function)", e);

      setNolioRecordsResult({ message: `Échec réseau : ${msg}`, isError: true });
      toast({ title: "Erreur d'import", description: msg, variant: "destructive" });
    } finally {
      setNolioRecordsLoading(false);
    }
  };



  const formatLastSync = (iso: string | null) => {
    if (!iso) return null;
    try {
      return new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
    } catch {
      return iso;
    }
  };


  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Settings className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <CardTitle className="text-xl">Configuration</CardTitle>
              <CardDescription>
                Personnalisez l'apparence et les préférences de l'application
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Section Thèmes */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-primary" />
            <CardTitle className="text-lg">Thèmes</CardTitle>
          </div>
          <CardDescription>
            Choisissez le thème visuel qui vous convient le mieux
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {THEME_ORDER.map((themeKey) => {
              const config = themeConfig[themeKey];
              const isActive = theme === themeKey;
              
              return (
                <button
                  key={themeKey}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setTheme(themeKey)}
                  className={cn(
                    "relative p-4 rounded-xl border-2 text-left transition-all duration-300",
                    "hover:shadow-lg hover:scale-[1.02]",
                    isActive
                      ? "border-primary bg-primary/5 shadow-md"
                      : "border-border bg-card hover:border-primary/50"
                  )}
                >
                  {/* Badge actif */}
                  {isActive && (
                    <div className="absolute top-2 right-2">
                      <Badge className="bg-primary text-primary-foreground gap-1">
                        <Check className="w-3 h-3" />
                        Actif
                      </Badge>
                    </div>
                  )}

                  {/* Preview du thème */}
                  <ThemePreview themeKey={themeKey} />

                  {/* Infos du thème */}
                  <div className="mt-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-2xl">{config.icon}</span>
                      <h3 className="font-semibold text-lg">{config.label}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {config.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Section Logo de l'application */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Image className="w-5 h-5 text-primary" />
            <CardTitle className="text-lg">Logo de l'application</CardTitle>
          </div>
          <CardDescription>
            Remplacez le logo affiché dans l'application et sur vos rapports exportés
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-lg border bg-card flex items-center justify-center overflow-hidden shrink-0">
              <img src={logoUrl} alt="Logo actuel" className="w-full h-full object-contain" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">
                {hasCustomLogo ? "Logo personnalisé actif" : "Logo par défaut TFCLab"}
              </p>
              <p className="text-xs text-muted-foreground">
                PNG ou JPG recommandé, 1 Mo maximum
              </p>
            </div>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleLogoFileChange(f);
                e.target.value = "";
              }}
            />
            <Button
              variant="outline"
              size="sm"
              disabled={logoUploading}
              onClick={() => logoInputRef.current?.click()}
              className="gap-2 shrink-0"
            >
              <Upload className="w-4 h-4" />
              Changer
            </Button>
            {hasCustomLogo && (
              <Button
                variant="ghost"
                size="sm"
                disabled={logoUploading}
                onClick={handleLogoReset}
                className="gap-2 shrink-0 text-muted-foreground"
              >
                <RotateCcw className="w-4 h-4" />
                Réinitialiser
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Section Layout Preferences - Éditeur Avancé */}
      <AdvancedLayoutEditor />

      {/* Section Ordre des Sections du Rapport */}
      <ReportSectionOrderEditor />

      {/* Section Intégration Nolio */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-primary" />
            <CardTitle className="text-lg">Intégration Nolio</CardTitle>
          </div>
          <CardDescription>
            Connectez votre compte Nolio pour synchroniser vos entraînements.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {nolioJustConnected && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-success/10 border border-success/30 text-success">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-sm font-medium">Nolio connecté avec succès</span>
            </div>
          )}

          {nolioConnected ? (
            <>
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <Label className="font-medium text-base">✅ Nolio connecté</Label>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      Votre compte Nolio est lié à TFC Lab.
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDisconnectNolio}
                  disabled={nolioLoading}
                >
                  Déconnecter
                </Button>
              </div>

              {/* Bouton synchronisation */}
              <div className="flex flex-col gap-3 p-4 rounded-xl bg-muted/30 border sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <RefreshCw className={cn("w-5 h-5 text-primary", nolioSyncing && "animate-spin")} />
                  </div>
                  <div>
                    <Label className="font-medium text-base">Synchroniser les données Nolio</Label>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {nolioLastSyncAt
                        ? `Dernière synchro : ${formatLastSync(nolioLastSyncAt)}`
                        : "Aucune synchronisation effectuée pour le moment."}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={syncTarget} onValueChange={setSyncTarget}>
                    <SelectTrigger className="w-[240px]">
                      <SelectValue placeholder="Choisir une cible" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous les athlètes liés à Nolio</SelectItem>
                      {linkedAthletes.map(a => (
                        <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={handleSyncNolio} disabled={nolioSyncing}>
                    {nolioSyncing ? "Synchronisation..." : "Synchroniser"}
                  </Button>
                </div>
              </div>


              {/* Liaison manuelle des athlètes Nolio */}
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Link2 className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <Label className="font-medium text-base">Lier les athlètes Nolio</Label>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      Associez manuellement chaque athlète TFCLab à son compte Nolio.
                    </p>
                  </div>
                </div>
                <Button variant="outline" onClick={() => setNolioLinkOpen(true)}>
                  Lier les athlètes Nolio
                </Button>
              </div>

              {/* Importer les métriques Nolio */}
              <div className="flex flex-col gap-3 p-4 rounded-xl bg-muted/30 border sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Download className={cn("w-5 h-5 text-primary", nolioMetricsLoading && "animate-bounce")} />
                  </div>
                  <div>
                    <Label className="font-medium text-base">Importer les métriques Nolio</Label>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      Complète le bilan actif de chaque athlète lié : FC repos (médiane 7 jours), FC max et poids s’ils manquent. La VO₂max de la montre est gardée pour information, sans entrer dans les calculs.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={metricsTarget} onValueChange={setMetricsTarget}>
                    <SelectTrigger className="w-[240px]">
                      <SelectValue placeholder="Choisir une cible" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous les athlètes liés à Nolio</SelectItem>
                      {linkedAthletes.map(a => (
                        <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={handleImportNolioMetrics} disabled={nolioMetricsLoading}>
                    {nolioMetricsLoading ? "Import en cours..." : "Importer"}
                  </Button>
                </div>
              </div>

              {/* Importer les records Nolio */}
              <div className="flex flex-col gap-3 p-4 rounded-xl bg-muted/30 border sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Trophy className={cn("w-5 h-5 text-primary", nolioRecordsLoading && "animate-pulse")} />
                  </div>
                  <div>
                    <Label className="font-medium text-base">Importer les records Nolio</Label>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      Récupère les records puissance (vélo), allure (run) et natation depuis Nolio.
                    </p>
                  </div>
                </div>
                <Button onClick={() => setNolioRecordsPeriodOpen(true)} disabled={nolioRecordsLoading}>
                  {nolioRecordsLoading ? "Import en cours..." : "Importer les records"}
                </Button>
              </div>
              <NolioImportPeriodDialog
                open={nolioRecordsPeriodOpen}
                onOpenChange={setNolioRecordsPeriodOpen}
                onConfirm={handleImportNolioRecords}
                loading={nolioRecordsLoading}
                selectableAthletes={linkedAthletes.map((a) => ({ id: a.id, name: a.name }))}
              />

              {nolioRecordsResult && (
                <div className={cn(
                  "p-3 rounded-lg border space-y-2",
                  nolioRecordsResult.isError
                    ? "bg-destructive/10 border-destructive/30 text-destructive"
                    : "bg-success/10 border-success/30 text-success"
                )}>
                  <div className="flex items-center gap-2">
                    {nolioRecordsResult.isError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                    <span className="text-sm font-medium">{nolioRecordsResult.message}</span>
                  </div>
                  {nolioRecordsResult.summary && nolioRecordsResult.summary.length > 0 && (
                    <ul className="text-xs space-y-0.5 pl-6 list-disc">
                      {nolioRecordsResult.summary.map((s, i) => (
                        <li key={`${s.athlete}-${i}`}>
                          <strong>{s.athlete}</strong> — {s.imported} record{s.imported > 1 ? "s" : ""}
                          {s.errors && s.errors.length > 0 && (
                            <span className="opacity-80"> · {s.errors.join(" | ")}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}





              {nolioSyncSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-success/10 border border-success/30 text-success">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="text-sm font-medium">
                    {nolioSyncSuccess.message}
                  </span>
                </div>
              )}
              {nolioSyncError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">{nolioSyncError}</span>
                </div>
              )}
              {nolioMetricsSuccess && (
                <div className={cn(
                  "flex items-center gap-2 p-3 rounded-lg border",
                  nolioMetricsSuccess.created + nolioMetricsSuccess.updated > 0
                    ? "bg-success/10 border-success/30 text-success"
                    : "bg-primary/10 border-primary/30 text-primary"
                )}>
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="text-sm font-medium">{nolioMetricsSuccess.message}</span>
                </div>
              )}
              {nolioMetricsError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">{nolioMetricsError}</span>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Link2 className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <Label className="font-medium text-base">Connecter Nolio</Label>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Autorisez TFC Lab à accéder à votre compte Nolio via OAuth2.
                  </p>
                </div>
              </div>
              <Button onClick={handleConnectNolio} disabled={nolioLoading}>
                {nolioLoading ? "Connexion..." : "Connecter Nolio"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <NolioLinkAthletesDialog open={nolioLinkOpen} onOpenChange={setNolioLinkOpen} />


      {/* Section Préférences d'affichage */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-primary" />
            <CardTitle className="text-lg">Préférences d'affichage</CardTitle>
          </div>
          <CardDescription>
            Personnalisez le comportement par défaut des composants
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Potentiel Physiologique compact mode */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border hover:border-primary/30 transition-colors">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Trophy className="w-5 h-5 text-primary" />
              </div>
              <div>
                <Label className="font-medium text-base">Potentiel Physiologique — Mode compact</Label>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Affiche une version résumée sur le Dashboard avec possibilité d'étendre les détails
                </p>
              </div>
            </div>
            <Switch
              checked={preferences.potentielPhysiologiqueCompactMode ?? true}
              onCheckedChange={(checked) => setPreference('potentielPhysiologiqueCompactMode', checked)}
              className="ml-4"
            />
          </div>

          <Separator />

          {/* Staff mode info */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/20 border">
            <div>
              <Label className="font-medium">Mode Coach (Staff)</Label>
              <p className="text-sm text-muted-foreground">
                Affiche les informations détaillées pour les coachs
              </p>
            </div>
            <Badge variant="outline">Via Dashboard</Badge>
          </div>

          <Separator />

          {/* Getting Started Guide */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border hover:border-primary/30 transition-colors">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-5 h-5 text-primary" />
              </div>
              <div>
                <Label className="font-medium text-base">Guide "Bien démarrer"</Label>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {gettingStartedVisibility.isHidden 
                    ? "Le guide d'aide au démarrage est actuellement masqué"
                    : "Le guide d'aide au démarrage est visible sur le dashboard"}
                </p>
              </div>
            </div>
            <Button
              variant={gettingStartedVisibility.isHidden ? "default" : "outline"}
              size="sm"
              onClick={gettingStartedVisibility.isHidden ? gettingStartedVisibility.show : gettingStartedVisibility.hide}
              className="ml-4"
            >
              {gettingStartedVisibility.isHidden ? "Afficher" : "Masquer"}
            </Button>
          </div>

          <div className="text-xs text-muted-foreground text-center py-2">
            TWO FOR COACHING LAB™ — Version TFCL-V2.0
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/** Preview visuel miniature du thème */
function ThemePreview({ themeKey }: { themeKey: Theme }) {
  const previewStyles: Record<Theme, { bg: string; card: string; primary: string; accent: string }> = {
    bevel: {
      bg: "bg-[hsl(40,20%,97%)]",
      card: "bg-white",
      primary: "bg-[hsl(146,55%,42%)]",
      accent: "bg-[hsl(245,62%,62%)]",
    },
    dark: {
      bg: "bg-[hsl(222,47%,8%)]",
      card: "bg-[hsl(222,47%,11%)]",
      primary: "bg-[hsl(180,80%,55%)]",
      accent: "bg-[hsl(25,95%,55%)]",
    },
    light: {
      bg: "bg-[hsl(220,25%,96%)]",
      card: "bg-white",
      primary: "bg-[hsl(220,65%,35%)]",
      accent: "bg-[hsl(45,90%,48%)]",
    },
    cockpit: {
      bg: "bg-[#101722]",
      card: "bg-[#1c2737]",
      primary: "bg-[#8abbff]",
      accent: "bg-[#67d7c6]",
    },
    emerald: {
      bg: "bg-[hsl(225,30%,7%)]",
      card: "bg-[hsl(225,25%,10%)]",
      primary: "bg-[hsl(175,55%,48%)]",
      accent: "bg-[hsl(28,70%,52%)]",
    },
  };

  if (themeKey === "cockpit") {
    return (
      <div aria-hidden="true" className="flex h-24 gap-1 rounded-lg bg-gradient-to-br from-[#385775] via-[#172b41] to-[#0b131f] p-1.5">
        <div className="flex w-4 shrink-0 flex-col items-center gap-1.5 rounded-md border border-[#a6c8ea]/30 bg-[#182230]/70 py-2">
          <div className="size-2 rounded-sm bg-[#bdd8fa]" />
          <div className="size-1.5 rounded-sm bg-[#71849e]" />
          <div className="size-1.5 rounded-sm bg-[#71849e]" />
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-12 grid-rows-[.7fr_1.6fr_.6fr] gap-1">
          {[0,1,2,3].map(i => <div key={i} className="col-span-3 flex flex-col justify-center gap-1 rounded-sm border border-[#b9d9f9]/35 bg-gradient-to-br from-[#8ab3df]/30 to-[#17202b]/50 px-1">
            <div className="h-1 w-2/3 rounded-full bg-[#a9c5e1]" />
            <div className="h-0.5 w-full rounded-full bg-[#4d6e8d]" />
          </div>)}
          <div className="col-span-5 flex items-center justify-center rounded-md border border-[#b9d9f9]/30 bg-gradient-to-br from-[#6994bd]/30 to-[#16212c]/50">
            <svg viewBox="0 0 56 40" className="h-full max-w-full" fill="none">
              <path d="M28 3 L49 14 L41 33 L15 33 L7 14 Z M28 10 L42 17 L36 28 L20 28 L14 17 Z M28 17 L35 20 L31 24 L25 24 L21 20 Z" stroke="#506379" strokeWidth=".7" />
              <path d="M28 8 L42 17 L37 29 L19 26 L13 16 Z" fill="#8abbff" fillOpacity=".15" stroke="#a9ccfa" strokeWidth="1.2" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="col-span-4 flex flex-col justify-center gap-1 rounded-md border border-[#c9def6]/25 bg-[#3d3c3b]/45 p-1.5">
            <span className="h-1 w-full rounded-sm bg-[#d8aa7b]" /><span className="h-1 w-2/3 rounded-sm bg-[#bb936a]" /><span className="h-1 w-1/3 rounded-sm bg-[#97816f]" />
          </div>
          <div className="col-span-3 flex items-center justify-center rounded-md border border-[#b9d9f9]/35 bg-gradient-to-br from-[#759ed0]/35 to-[#1a2532]/50">
            <svg viewBox="0 0 32 32" className="size-7" fill="none">
              <circle cx="16" cy="16" r="14" stroke="#526982" strokeWidth=".5" strokeDasharray="1 2" />
              <circle cx="16" cy="16" r="11" stroke="#35445a" strokeWidth="3" />
              <circle cx="16" cy="16" r="11" stroke="#9bcafa" strokeWidth="3" strokeDasharray="50 70" strokeLinecap="round" transform="rotate(-90 16 16)" />
            </svg>
          </div>
          <div className="col-span-5 rounded-sm border border-[#b9d9f9]/30 bg-gradient-to-br from-[#7aa8d8]/35 to-[#1c2a3a]/55" />
          <div className="col-span-4 flex justify-center gap-1 rounded-sm border border-[#b9d9f9]/25 bg-[#325362]/50 pt-0.5"><span className="h-2 w-1 bg-[#90b8ce]" /><span className="h-1.5 w-1 bg-[#638da5]" /><span className="h-2 w-1 bg-[#7ba9bb]" /></div>
          <div className="col-span-3 rounded-sm border border-[#b9d9f9]/25 bg-[#253443]/55" />
        </div>
      </div>
    );
  }

  const styles = previewStyles[themeKey];

  return (
    <div className={cn("rounded-lg p-3 h-24", styles.bg)}>
      <div className={cn("rounded-md p-2 h-full flex gap-2", styles.card)}>
        <div className={cn("w-3 rounded-sm", styles.primary)} />
        <div className="flex-1 space-y-1.5">
          <div className={cn("h-2 w-12 rounded-full", styles.primary)} />
          <div className="flex gap-1">
            <div className={cn("h-6 w-8 rounded", styles.accent, "opacity-60")} />
            <div className={cn("h-6 w-8 rounded", styles.primary, "opacity-40")} />
          </div>
          <div className="h-1.5 w-16 rounded-full bg-gray-400/30" />
        </div>
      </div>
    </div>
  );
}
