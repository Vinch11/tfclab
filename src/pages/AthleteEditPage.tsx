import { declaredObjective, NO_OBJECTIVE_LABEL, NO_OBJECTIVE_OPTION } from "@/lib/declaredObjective";
// =============================================
// ÉCRAN 2 - PROFIL ATHLÈTE (Création/Édition)
// =============================================

import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Save, ArrowRight, User, Calendar, Info, Target, FlaskConical, PersonStanding, Sparkles } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useAthletes } from "@/contexts/AthleteContext";
import { Athlete, ObjectifType, SexeType, AmbitionLevel } from "@/types/athlete";
import { toast } from "sonner";
import { calculateAge, computeAgeAdjustmentIndex, AGE_METHODOLOGY } from "@/lib/ageAdjustment";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { AMBITION_DEFINITIONS, AMBITION_LEVELS_ORDERED, getAmbitionDefinition, getRunningTimeHint } from "@/types/ambitionLevel";
import { useAthleteRaceGoals } from "@/hooks/useAthleteRaceGoals";
import { QuickRaceTimeCard } from "@/components/QuickRaceTimeCard";
import { ProfileChoiceDialog } from "@/components/ProfileChoiceDialog";

export default function AthleteEditPage() {
  const { id } = useParams();
  const { athletes } = useAthletes();
  // Never initialise an edit form with defaults or another athlete while its row is loading.
  if (id !== "new" && !athletes.some(a => a.id === id)) {
    return <AppLayout title="Profil Athlète" showBack><Card><CardContent className="p-6 text-sm text-muted-foreground">Fiche en cours de chargement ou indisponible.</CardContent></Card></AppLayout>;
  }
  return <AthleteEditForm key={id} />;
}

function AthleteEditForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { athletes, addAthlete, updateAthlete, setSelectedAthleteId } = useAthletes();

  const isNew = id === "new";
  const editingAthlete = isNew ? null : athletes.find((a) => a.id === id);

  const [nom, setNom] = useState(editingAthlete?.nom || "");
  const [sexe, setSexe] = useState<SexeType>(editingAthlete?.sexe || "M");
  const [objectif, setObjectif] = useState<ObjectifType | null>(declaredObjective(editingAthlete?.objectif) as ObjectifType | null);
  const [ambition, setAmbition] = useState<AmbitionLevel | null>(editingAthlete ? editingAthlete.declaredAmbition ?? null : null);
  const [dateNaissance, setDateNaissance] = useState(editingAthlete?.dateNaissance || "");
  const [masseGrasse, setMasseGrasse] = useState(
    editingAthlete?.masse_grasse == null ? "" : String(editingAthlete.masse_grasse),
  );

  // F8 — Profil ergogénique
  const [hasRepeatedEfforts, setHasRepeatedEfforts] = useState<boolean>(
    Boolean(editingAthlete?.refs?.hasRepeatedEfforts),
  );
  const [bicarbTested, setBicarbTested] = useState<boolean>(
    Boolean(editingAthlete?.refs?.bicarbTested),
  );
  const [vegetarian, setVegetarian] = useState<boolean>(
    Boolean(editingAthlete?.refs?.vegetarian),
  );
  
  // Objectif principal (les courses se gèrent dans la carte « Courses et objectifs » de la fiche).
  const { updateAthleteGoal } = useAthleteRaceGoals(editingAthlete?.id ?? null);

  // Handle objective change (updates athlete goal + local state)
  const handleObjectifChange = async (newObjectif: ObjectifType | null) => {
    setObjectif(newObjectif);
    if (editingAthlete?.id) {
      await updateAthleteGoal(newObjectif, newObjectif === null ? { skipHistory: true } : undefined);
    }
  };

  // Calcul de l'âge et de l'AAI pour affichage informatif
  const age = calculateAge(dateNaissance);
  const ageIndex = computeAgeAdjustmentIndex(age);
  const ambitionDef = ambition ? getAmbitionDefinition(ambition) : null;

  const [profileChoiceOpen, setProfileChoiceOpen] = useState(false);
  const [profileChoiceAthlete, setProfileChoiceAthlete] = useState<{ id: string; nom: string } | null>(null);

  const handleSave = async (opts?: { skipChoiceDialog?: boolean }) => {
    if (!nom.trim()) {
      toast.error("Le nom est requis");
      return false;
    }

    const fatPctValue = masseGrasse.trim() === "" ? null : Number(masseGrasse);
    const athleteData: Athlete = {
      id: isNew ? crypto.randomUUID() : editingAthlete?.id || crypto.randomUUID(),
      nom: nom.trim(),
      sexe,
      objectif,
      ambition,
      masse_grasse: fatPctValue,
      dateNaissance: dateNaissance || undefined,
      refs: {
        ...(editingAthlete?.refs || {}),
        sexe,
        fatPct: fatPctValue, // ✅ FIX: Clé canonique pour effectiveRefs
        masse_grasse: fatPctValue, // Legacy compat
        // F8 — Profil ergogénique
        hasRepeatedEfforts,
        bicarbTested,
        vegetarian,
      },
      historique: editingAthlete?.historique || [],
    };

    try {
      if (isNew) {
        await addAthlete(athleteData);
        toast.success("Athlète créé");
      } else {
        await updateAthlete(athleteData);
        toast.success("Profil mis à jour");
      }
      setSelectedAthleteId(athleteData.id);
      // Étape finale "Choix du profil" à la création
      if (isNew && !opts?.skipChoiceDialog) {
        setProfileChoiceAthlete({ id: athleteData.id, nom: athleteData.nom });
        setProfileChoiceOpen(true);
      }
      return true;
    } catch (e) {
      console.error("Erreur sauvegarde athlète:", e);
      toast.error("Erreur lors de la sauvegarde");
      return false;
    }
  };

  const handleSaveAndContinue = async () => {
    const ok = await handleSave({ skipChoiceDialog: true });
    if (ok) navigate("/diagnostic");
  };

  const ergoItems: { id: string; label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }[] = [
    {
      id: "repeated-efforts",
      label: "Efforts courts et intenses en course",
      hint: "Sprints, relances, côtes < 2 min, finish rapide. Si oui → créatine + beta-alanine activées.",
      checked: hasRepeatedEfforts,
      onChange: setHasRepeatedEfforts,
    },
    {
      id: "bicarb-tested",
      label: "Bicarbonate déjà testé à l'entraînement",
      hint: "NaHCO₃ pris avant une séance sans troubles digestifs. Si non → non recommandé en course.",
      checked: bicarbTested,
      onChange: setBicarbTested,
    },
    {
      id: "vegetarian",
      label: "Régime végétarien ou vegan",
      hint: "Peu ou pas de viande / poisson. Si oui → gain créatine plus important (+20 %).",
      checked: vegetarian,
      onChange: setVegetarian,
    },
  ];

  return (
    <AppLayout title={isNew ? "Nouvel Athlète" : "Profil Athlète"} showBack>
      <div className="space-y-4 animate-fade-in max-w-3xl mx-auto pb-24">
        {!isNew && editingAthlete?.id === id && (
          <Button asChild variant="outline" className="min-h-11 h-auto w-full justify-start whitespace-normal text-left">
            <Link to="/?vue=bilans&fiche=terrain" onClick={() => setSelectedAthleteId(editingAthlete.id)}>
              <Sparkles className="shrink-0 text-primary" /> Profil de départ Nolio / Garmin <ArrowRight className="ml-auto shrink-0" />
            </Link>
          </Button>
        )}
        <Card>
          <CardHeader className="py-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-primary" />
              Informations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pb-4">
            {/* Ligne 1 — identité */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="nom" className="text-xs">Nom</Label>
                <Input id="nom" placeholder="Nom de l'athlète" value={nom} onChange={(e) => setNom(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Sexe</Label>
                <Select value={sexe} onValueChange={(v) => setSexe(v as SexeType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="M">Homme</SelectItem>
                    <SelectItem value="F">Femme</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Ligne 2 — naissance + masse grasse */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="dateNaissance" className="text-xs flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Date de naissance
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button className="p-0.5 rounded-full hover:bg-muted transition-colors">
                        <Info className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80" align="start">
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm">{AGE_METHODOLOGY.title}</h4>
                        <p className="text-xs text-muted-foreground">{AGE_METHODOLOGY.mainText}</p>
                        <p className="text-xs text-muted-foreground italic">{AGE_METHODOLOGY.staffNote}</p>
                      </div>
                    </PopoverContent>
                  </Popover>
                  {age !== null && (
                    <Badge
                      variant={ageIndex.category === "young" ? "default" : ageIndex.category === "prime" ? "secondary" : "outline"}
                      className="ml-auto text-[10px]"
                    >
                      {age} ans · {ageIndex.label}
                    </Badge>
                  )}
                </div>
                <Input
                  id="dateNaissance"
                  type="date"
                  value={dateNaissance}
                  onChange={(e) => setDateNaissance(e.target.value)}
                  max={new Date().toISOString().split("T")[0]}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="masse" className="text-xs">Masse grasse (%)</Label>
                <Input
                  id="masse"
                  type="number"
                  min="5"
                  max="40"
                  value={masseGrasse}
                  onChange={(e) => setMasseGrasse(e.target.value)}
                />
              </div>
            </div>

            {/* Ambition */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs flex items-center gap-1">
                  <Target className="h-3.5 w-3.5" />
                  Niveau d'ambition
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <button className="p-0.5 rounded-full hover:bg-muted transition-colors">
                      <Info className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-80" align="start">
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Parcours athlète — 5 paliers</h4>
                      <p className="text-xs text-muted-foreground">
                        Ancrés sur les percentiles de catégorie d'âge (AG) :
                      </p>
                      <ul className="text-xs text-muted-foreground space-y-1 list-none">
                        <li>🌱 <b>Découverte</b> — Finisher dans les temps officiels</li>
                        <li>🎯 <b>Confirmé</b> — Top 50% AG</li>
                        <li>🏆 <b>Compétiteur</b> — Top 25% AG, podium local</li>
                        <li>🎟️ <b>Qualifiable</b> — Top 10% AG, slot National/Européen</li>
                        <li>👑 <b>Elite</b> — Top 3% AG, slot Mondial / podium overall</li>
                      </ul>
                      <p className="text-xs text-muted-foreground pt-1 border-t">
                        Les cibles VLamax, VO2max, FTP/kg, TTE et W' sont ajustées en conséquence — un palier plus élevé impose des seuils plus stricts.
                      </p>
                    </div>
                  </PopoverContent>
                </Popover>
                <span className="ml-auto text-[11px] text-muted-foreground truncate max-w-[55%]">
                  {(() => {
                    const hint = objectif && ambition ? getRunningTimeHint(objectif, ambition, sexe === "F" ? "F" : "M") : null;
                    return hint ?? ambitionDef?.description ?? "Non renseignée";
                  })()}
                </span>
              </div>
              <Select value={ambition ?? NO_OBJECTIVE_OPTION} onValueChange={(v) => setAmbition(v === NO_OBJECTIVE_OPTION ? null : v as AmbitionLevel)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_OBJECTIVE_OPTION}>Non renseignée</SelectItem>
                  {AMBITION_LEVELS_ORDERED.map((level) => {
                    const def = AMBITION_DEFINITIONS[level];
                    const timeHint = objectif ? getRunningTimeHint(objectif, level, sexe === "F" ? "F" : "M") : null;
                    return (
                      <SelectItem key={level} value={level}>
                        <span className="flex items-center gap-2">
                          <span>{def.icon}</span>
                          <span>{def.label}</span>
                          <span className="text-xs text-muted-foreground">– {timeHint ?? def.description}</span>
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            {/* Objectif principal. Les courses (ajout, nom, date) se gèrent dans l’onglet Fiche athlète
                du tableau de bord, carte « Courses et objectifs » (décision du coach, 04/12/2026). */}
              <div className="space-y-1.5">
                <Label className="text-xs flex items-center gap-1">
                  <Target className="h-3.5 w-3.5" />
                  Objectif
                </Label>
                <Select value={objectif ?? NO_OBJECTIVE_OPTION} onValueChange={(v) => { const goal = declaredObjective(v) as ObjectifType | null; if (!isNew && editingAthlete?.id) void handleObjectifChange(goal); else setObjectif(goal); }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_OBJECTIVE_OPTION}>{NO_OBJECTIVE_LABEL}</SelectItem>
                    <SelectItem value="IM">Ironman</SelectItem>
                    <SelectItem value="703">70.3</SelectItem>
                    <SelectItem value="Marathon">Marathon</SelectItem>
                    <SelectItem value="Semi">Semi-Marathon</SelectItem>
                    <SelectItem value="10K">10K</SelectItem>
                    <SelectItem value="5K">5K</SelectItem>
                    <SelectItem value="TrailShort">Trail court</SelectItem>
                    <SelectItem value="TrailMountain">Trail montagne</SelectItem>
                    <SelectItem value="TrailUltra">Ultra trail</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            {!isNew && editingAthlete?.id && (
              <p className="text-xs text-muted-foreground">
                Les courses (nom, distance, date) se gèrent dans la fiche athlète :{" "}
                <Link className="font-medium underline" to="/?vue=bilans&courses=1" onClick={() => setSelectedAthleteId(editingAthlete.id)}>Courses et objectifs</Link>.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Saisie rapide chrono — alimente durabilité, économie CAP, calibration MLSS */}
        {!isNew && editingAthlete?.id && (
          <QuickRaceTimeCard athleteId={editingAthlete.id} />
        )}

        {/* F8 — Profil ergogénique — compact */}
        <Card>
          <CardHeader className="py-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <FlaskConical className="h-4 w-4 text-primary" />
              Profil ergogénique
            </CardTitle>
            <CardDescription className="text-xs">
              3 réponses rapides pour personnaliser le stack suppléments. En cas de doute, laissez sur Non.
            </CardDescription>
          </CardHeader>
          <CardContent className="pb-4 pt-0">
            <div className="divide-y rounded-lg border">
              {ergoItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Label htmlFor={item.id} className="text-sm font-normal truncate">
                      {item.label}
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button className="p-0.5 rounded-full hover:bg-muted transition-colors shrink-0">
                          <Info className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent className="w-72" align="start">
                        <p className="text-xs text-muted-foreground">{item.hint}</p>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <Switch id={item.id} checked={item.checked} onCheckedChange={item.onChange} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {!isNew && editingAthlete?.id && (
          <Link to={"/diagnostic/bilan-fonctionnel?athlete=" + editingAthlete.id}
            className="flex min-h-12 items-center gap-3 rounded-2xl border bg-card px-4 text-sm font-medium transition hover:border-primary/40">
            <PersonStanding className="h-5 w-5 shrink-0 text-primary" />
            <span className="flex-1">Bilan fonctionnel <span className="font-normal text-muted-foreground">· mouvements FMS et mesures au repos</span></span>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        )}

        {/* Barre d'actions compacte */}
        <div className="sticky bottom-0 z-10 -mx-2 px-2 py-3 bg-background/85 backdrop-blur border-t flex flex-col sm:flex-row gap-2">
          <Button onClick={() => handleSave()} variant="outline" className="gap-2 flex-1">
            <Save className="h-4 w-4" />
            Sauvegarder
          </Button>
          <Button onClick={handleSaveAndContinue} className="gap-2 flex-1">
            <ArrowRight className="h-4 w-4" />
            Sauvegarder et ajouter données
          </Button>
        </div>
      </div>

      <ProfileChoiceDialog
        open={profileChoiceOpen}
        onOpenChange={setProfileChoiceOpen}
        athleteId={profileChoiceAthlete?.id ?? null}
        athleteName={profileChoiceAthlete?.nom}
      />
    </AppLayout>
  );
}
