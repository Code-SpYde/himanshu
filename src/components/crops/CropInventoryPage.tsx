import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Boxes,
  CircleHelp,
  LoaderCircle,
  MapPin,
  Pencil,
  Plus,
  Search,
  Sprout,
  Trash2,
  Wheat,
} from "lucide-react";
import { AccountGate } from "@/components/auth/AccountGate";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CropDetailDialog } from "@/components/crops/CropDetailDialog";
import { CropRecordDialog } from "@/components/crops/CropRecordDialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProfileDialog, type FarmerProfile, type ProfileFormValues } from "@/components/portal/ProfileDialog";
import { PortalFooter, PortalHeader, type FontScale } from "@/components/portal/PortalHeader";
import {
  CROP_SEASONS,
  DEMO_CROPS,
  formatCropDate,
  formatIndianNumber,
  formatIndianRupees,
  getInventorySummary,
  mapCropRow,
  STORAGE_STATUSES,
  type CropFormValues,
  type CropRecord,
  type CropSeason,
  type StorageStatus,
} from "@/lib/crops";
import { supabase } from "@/integrations/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const DEMO_PROFILE: FarmerProfile = {
  id: "demo-farmer",
  full_name: "Aniket Kumar",
  mobile_number: "Sample account",
  state: "Madhya Pradesh",
  district: "Bhopal",
  block_or_tehsil: "",
  village: "",
  primary_mandi: "Bhopal Krishi Upaj Mandi",
  land_size_acres: 4.5,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
};

type InventoryNotice = { kind: "success" | "error"; text: string } | null;

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function cropPayload(values: CropFormValues) {
  return {
    crop_name: values.crop_name.trim(),
    variety: values.variety.trim() || null,
    season: values.season,
    sowing_date: values.sowing_date || null,
    harvest_date: values.harvest_date || null,
    quantity_quintals: values.quantity_quintals,
    quality_grade: values.quality_grade,
    storage_status: values.storage_status,
    expected_price_per_quintal: values.expected_price_per_quintal,
    custom_attributes: values.custom_attributes,
  };
}

function createDemoRecord(values: CropFormValues, existing: CropRecord | null): CropRecord {
  const now = new Date().toISOString();
  return {
    id: existing?.id ?? `demo-${crypto.randomUUID()}`,
    farmer_id: "demo-farmer",
    ...cropPayload(values),
    created_at: existing?.created_at ?? now,
    updated_at: now,
  };
}

function stateAbbreviation(state: string): string {
  if (state === "Madhya Pradesh") return "MP";
  if (state === "Uttar Pradesh") return "UP";
  if (state === "Himachal Pradesh") return "HP";
  if (state === "Andhra Pradesh") return "AP";
  return state;
}

function farmerLocation(profile: FarmerProfile | null): string {
  if (!profile) return "Farmer profile";
  const district = profile.district.trim();
  const state = profile.state.trim();
  if (district && state) return `${district}, ${stateAbbreviation(state)}`;
  return district || state || "Add your location";
}

function CopyableStatus({ notice }: { notice: InventoryNotice }) {
  if (!notice) return null;

  return (
    <div
      role={notice.kind === "error" ? "alert" : "status"}
      className={`mb-6 flex items-start gap-3 border-l-4 px-4 py-3 text-sm ${
        notice.kind === "error"
          ? "border-destructive bg-destructive/5 text-foreground"
          : "border-success bg-success/5 text-foreground"
      }`}
    >
      {notice.kind === "error" ? (
        <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
      ) : (
        <Sprout aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
      )}
      <span>{notice.text}</span>
    </div>
  );
}

function CropRowActions({
  record,
  onEdit,
  onDelete,
}: {
  record: CropRecord;
  onEdit: (record: CropRecord) => void;
  onDelete: (record: CropRecord) => void;
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Edit ${record.crop_name}`}
        title={`Edit ${record.crop_name}`}
        onClick={() => onEdit(record)}
      >
        <Pencil aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Delete ${record.crop_name}`}
        title={`Delete ${record.crop_name}`}
        className="text-muted-foreground hover:text-destructive"
        onClick={() => onDelete(record)}
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </div>
  );
}

export function CropInventoryPage() {
  const queryClient = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState("");
  const [demoMode, setDemoMode] = useState(false);
  const [demoCrops, setDemoCrops] = useState<CropRecord[]>([]);
  const [demoProfile, setDemoProfile] = useState(DEMO_PROFILE);
  const [fontScale, setFontScale] = useState<FontScale>("normal");
  const [highContrast, setHighContrast] = useState(false);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<CropRecord | null>(null);
  const [detailRecord, setDetailRecord] = useState<CropRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CropRecord | null>(null);
  const [notice, setNotice] = useState<InventoryNotice>(null);
  const [search, setSearch] = useState("");
  const [seasonFilter, setSeasonFilter] = useState<CropSeason | "all">("all");
  const [storageFilter, setStorageFilter] = useState<StorageStatus | "all">("all");

  useEffect(() => {
    let active = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "SIGNED_OUT") {
        setUserId(null);
        setDemoMode(false);
        void queryClient.removeQueries({ queryKey: ["farmer-portal"] });
      } else if (session?.user) {
        setUserId(session.user.id);
        setAuthError("");
      }
      setAuthReady(true);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAuthError(error.message);
      setUserId(data.session?.user.id ?? null);
      setAuthReady(true);
    }).catch((error: unknown) => {
      if (!active) return;
      setAuthError(errorText(error));
      setAuthReady(true);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [queryClient]);

  const portalQuery = useQuery({
    queryKey: ["farmer-portal", userId],
    enabled: userId !== null,
    queryFn: async () => {
      if (!userId) throw new Error("Sign in to load your farmer records.");
      const [profileResult, cropResult] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
        supabase.from("crop_records").select("*").order("created_at", { ascending: false }),
      ]);

      if (profileResult.error) throw profileResult.error;
      if (cropResult.error) throw cropResult.error;
      if (!profileResult.data) throw new Error("Your farmer profile could not be found. Please contact the portal team.");

      return {
        profile: profileResult.data,
        crops: cropResult.data.map(mapCropRow),
      };
    },
  });

  const saveCropMutation = useMutation({
    mutationFn: async ({ recordId, values }: { recordId: string | null; values: CropFormValues }) => {
      if (!userId) throw new Error("Sign in again before saving this crop record.");
      const payload = cropPayload(values);
      if (recordId) {
        const { data, error } = await supabase
          .from("crop_records")
          .update({ ...payload, updated_at: new Date().toISOString() })
          .eq("id", recordId)
          .eq("farmer_id", userId)
          .select("*")
          .single();
        if (error) throw error;
        return mapCropRow(data);
      }

      const { data, error } = await supabase
        .from("crop_records")
        .insert({ ...payload, farmer_id: userId })
        .select("*")
        .single();
      if (error) throw error;
      return mapCropRow(data);
    },
    onSuccess: async () => {
      if (userId) await queryClient.invalidateQueries({ queryKey: ["farmer-portal", userId] });
    },
  });

  const deleteCropMutation = useMutation({
    mutationFn: async (recordId: string) => {
      if (!userId) throw new Error("Sign in again before deleting this crop record.");
      const { error } = await supabase
        .from("crop_records")
        .delete()
        .eq("id", recordId)
        .eq("farmer_id", userId);
      if (error) throw error;
    },
    onSuccess: async () => {
      if (userId) await queryClient.invalidateQueries({ queryKey: ["farmer-portal", userId] });
    },
  });

  const saveProfileMutation = useMutation({
    mutationFn: async (values: ProfileFormValues) => {
      if (!userId) throw new Error("Sign in again before saving your profile.");
      const { data, error } = await supabase
        .from("profiles")
        .update({ ...values, updated_at: new Date().toISOString() })
        .eq("id", userId)
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      if (userId) await queryClient.invalidateQueries({ queryKey: ["farmer-portal", userId] });
    },
  });

  const currentProfile = demoMode ? demoProfile : portalQuery.data?.profile ?? null;
  const crops = demoMode ? demoCrops : portalQuery.data?.crops ?? [];
  const summary = useMemo(() => getInventorySummary(crops), [crops]);
  const filteredCrops = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return crops.filter((crop) => {
      const matchesSearch = `${crop.crop_name} ${crop.variety ?? ""}`.toLocaleLowerCase().includes(normalizedSearch);
      const matchesSeason = seasonFilter === "all" || crop.season === seasonFilter;
      const matchesStorage = storageFilter === "all" || crop.storage_status === storageFilter;
      return matchesSearch && matchesSeason && matchesStorage;
    });
  }, [crops, search, seasonFilter, storageFilter]);

  function startDemo() {
    setDemoCrops(DEMO_CROPS.map((crop) => ({ ...crop, custom_attributes: { ...crop.custom_attributes } })));
    setDemoProfile(DEMO_PROFILE);
    setDemoMode(true);
    setNotice({ kind: "success", text: "Sample records are open. Changes in this sample are not saved to your account." });
  }

  function refreshSignedInState() {
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) setAuthError(error.message);
      setUserId(data.session?.user.id ?? null);
      setAuthReady(true);
    }).catch((error: unknown) => {
      setAuthError(errorText(error));
      setAuthReady(true);
    });
  }

  async function signOut() {
    if (demoMode) {
      setDemoMode(false);
      setDemoCrops([]);
      setNotice(null);
      return;
    }
    if (!userId) return;

    setNotice(null);
    try {
      await queryClient.cancelQueries({ queryKey: ["farmer-portal", userId] });
      queryClient.removeQueries({ queryKey: ["farmer-portal", userId] });
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      setNotice({ kind: "error", text: errorText(error) });
    }
  }

  async function saveCrop(values: CropFormValues) {
    setNotice(null);
    if (demoMode) {
      const next = createDemoRecord(values, editingRecord);
      setDemoCrops((current) => editingRecord
        ? current.map((crop) => crop.id === editingRecord.id ? next : crop)
        : [next, ...current]);
      setCropDialogOpen(false);
      setEditingRecord(null);
      setNotice({ kind: "success", text: editingRecord ? "Sample crop record updated." : "Sample crop record added." });
      return;
    }

    try {
      await saveCropMutation.mutateAsync({ recordId: editingRecord?.id ?? null, values });
      setCropDialogOpen(false);
      setEditingRecord(null);
      setNotice({ kind: "success", text: editingRecord ? "Crop record updated." : "Crop record saved." });
    } catch (error) {
      setNotice({ kind: "error", text: errorText(error) });
    }
  }

  async function deleteCrop() {
    if (!deleteTarget) return;
    setNotice(null);
    if (demoMode) {
      setDemoCrops((current) => current.filter((crop) => crop.id !== deleteTarget.id));
      setNotice({ kind: "success", text: "Sample crop record removed." });
      setDeleteTarget(null);
      return;
    }

    try {
      await deleteCropMutation.mutateAsync(deleteTarget.id);
      setNotice({ kind: "success", text: "Crop record deleted." });
      setDeleteTarget(null);
    } catch (error) {
      setNotice({ kind: "error", text: errorText(error) });
    }
  }

  async function saveProfile(values: ProfileFormValues) {
    setNotice(null);
    if (demoMode) {
      setDemoProfile((current) => ({ ...current, ...values, updated_at: new Date().toISOString() }));
      setProfileDialogOpen(false);
      setNotice({ kind: "success", text: "Sample farmer profile updated." });
      return;
    }

    try {
      await saveProfileMutation.mutateAsync(values);
      setProfileDialogOpen(false);
      setNotice({ kind: "success", text: "Farmer profile saved." });
    } catch (error) {
      setNotice({ kind: "error", text: errorText(error) });
    }
  }

  const canEditProfile = demoMode || userId !== null;
  const needsData = userId !== null && !demoMode;

  return (
    <div
      className={`min-h-screen ${highContrast ? "portal-high-contrast" : ""}`}
      data-font-scale={fontScale}
    >
      <PortalHeader
        farmerName={currentProfile?.full_name || (userId ? "Farmer profile" : "Farmer account")}
        farmerLocation={currentProfile ? farmerLocation(currentProfile) : userId ? "Loading profile" : "Sign in to view records"}
        isDemo={demoMode}
        isSignedIn={userId !== null && !demoMode}
        fontScale={fontScale}
        highContrast={highContrast}
        onFontScaleChange={setFontScale}
        onContrastChange={setHighContrast}
        onEditProfile={() => setProfileDialogOpen(true)}
        onSignOut={() => void signOut()}
      />

      {authError ? (
        <div className="mx-auto mt-5 max-w-7xl px-4 md:px-8">
          <CopyableStatus notice={{ kind: "error", text: authError }} />
        </div>
      ) : null}

      {!authReady ? (
        <main id="main-content" className="mx-auto flex min-h-72 max-w-7xl items-center justify-center gap-3 px-4 text-muted-foreground md:px-8" aria-busy="true">
          <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
          <span>Checking your account…</span>
        </main>
      ) : !demoMode && !userId ? (
        <AccountGate onDemo={startDemo} onSignedIn={refreshSignedInState} />
      ) : needsData && portalQuery.isPending ? (
        <main id="main-content" className="mx-auto flex min-h-72 max-w-7xl items-center justify-center gap-3 px-4 text-muted-foreground md:px-8" aria-busy="true">
          <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
          <span>Loading your crop records…</span>
        </main>
      ) : needsData && (portalQuery.error || !currentProfile) ? (
        <main id="main-content" className="mx-auto max-w-7xl px-4 py-16 md:px-8">
          <div className="max-w-xl border-l-4 border-destructive bg-muted/40 p-6">
            <AlertCircle aria-hidden="true" className="size-5 text-destructive" />
            <h1 className="mt-3 text-xl font-semibold text-foreground">Your records could not be loaded</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {portalQuery.error ? errorText(portalQuery.error) : "Your farmer profile could not be found."}
            </p>
            <Button className="mt-5" type="button" variant="outline" onClick={() => void portalQuery.refetch()}>
              Try again
            </Button>
          </div>
        </main>
      ) : currentProfile ? (
        <main id="main-content" className="mx-auto max-w-7xl px-4 py-7 md:px-8 md:py-10">
          <CopyableStatus notice={notice} />

          <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-2">
              <li>Home</li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-foreground">My Crops</li>
            </ol>
          </nav>

          <div className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-6">
            <div>
              <p className="text-sm font-semibold text-saffron">Farmer inventory</p>
              <h1 className="mt-1 text-3xl font-semibold text-primary">My Crops</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                Harvest, quality, storage, and batch details for your farm.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden="true" className="size-4" />{farmerLocation(currentProfile)}</span>
                <span>{formatIndianNumber(currentProfile.land_size_acres, 2)} acres recorded</span>
                {currentProfile.primary_mandi ? <span>{currentProfile.primary_mandi}</span> : null}
              </div>
            </div>
            <Button type="button" onClick={() => { setEditingRecord(null); setCropDialogOpen(true); }}>
              <Plus aria-hidden="true" /> Add crop record
            </Button>
          </div>

          <section aria-label="Crop inventory summary" className="mt-6 grid border-y border-border sm:grid-cols-2 sm:divide-x sm:divide-border xl:grid-cols-4">
            <div className="py-4 sm:px-5 sm:first:pl-0">
              <p className="text-sm text-muted-foreground">Crop records</p>
              <p className="mt-1 text-2xl font-semibold text-foreground">{formatIndianNumber(summary.count)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Batches in your inventory</p>
            </div>
            <div className="border-t border-border py-4 sm:border-t-0 sm:px-5">
              <p className="text-sm text-muted-foreground">Total quantity</p>
              <p className="mt-1 text-2xl font-semibold text-foreground">{formatIndianNumber(summary.totalQuantity, 2)} <span className="text-base font-medium">qtl</span></p>
              <p className="mt-1 text-xs text-muted-foreground">Across all recorded crops</p>
            </div>
            <div className="border-t border-border py-4 sm:border-t-0 sm:px-5">
              <p className="text-sm text-muted-foreground">Listed for sale</p>
              <p className="mt-1 text-2xl font-semibold text-foreground">{formatIndianNumber(summary.listedQuantity, 2)} <span className="text-base font-medium">qtl</span></p>
              <p className="mt-1 text-xs text-muted-foreground">Marked as listed in storage status</p>
            </div>
            <div className="border-t border-border py-4 sm:border-t-0 sm:px-5 sm:last:pr-0">
              <p className="text-sm text-muted-foreground">Estimated value</p>
              <p className="mt-1 text-2xl font-semibold text-success">{formatIndianRupees(summary.estimatedValue)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Using your expected prices</p>
            </div>
          </section>

          <section aria-labelledby="crop-records-heading" className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Wheat aria-hidden="true" className="size-5 text-primary" />
                  <h2 id="crop-records-heading" className="text-xl font-semibold text-foreground">Crop records</h2>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Showing {formatIndianNumber(filteredCrops.length)} of {formatIndianNumber(crops.length)} records
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => setProfileDialogOpen(true)}>
                Edit farmer profile
              </Button>
            </div>

            <div className="mt-5 flex flex-wrap items-end gap-3 border-y border-border py-4">
              <div className="min-w-[14rem] flex-1 space-y-2">
                <Label htmlFor="crop-search">Search crops</Label>
                <div className="relative">
                  <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="crop-search" className="pl-9" placeholder="Crop name or variety" value={search} onChange={(event) => setSearch(event.target.value)} />
                </div>
              </div>
              <div className="w-full space-y-2 sm:w-44">
                <Label htmlFor="season-filter">Season</Label>
                <Select value={seasonFilter} onValueChange={(value) => setSeasonFilter(value as CropSeason | "all")}>
                  <SelectTrigger id="season-filter"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All seasons</SelectItem>
                    {CROP_SEASONS.map((season) => <SelectItem key={season} value={season}>{season}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full space-y-2 sm:w-52">
                <Label htmlFor="storage-filter">Storage status</Label>
                <Select value={storageFilter} onValueChange={(value) => setStorageFilter(value as StorageStatus | "all")}>
                  <SelectTrigger id="storage-filter"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    {STORAGE_STATUSES.map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {(search || seasonFilter !== "all" || storageFilter !== "all") ? (
                <Button type="button" variant="ghost" onClick={() => { setSearch(""); setSeasonFilter("all"); setStorageFilter("all"); }}>
                  Clear filters
                </Button>
              ) : null}
            </div>

            {filteredCrops.length > 0 ? (
              <>
                <div className="mt-2 hidden overflow-x-auto sm:block">
                  <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                        <th scope="col" className="px-3 py-3 font-semibold">Crop and variety</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Season</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Quantity</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Storage</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Expected price</th>
                        <th scope="col" className="px-3 py-3 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredCrops.map((crop) => (
                        <tr key={crop.id} className="transition-colors hover:bg-muted/40">
                          <td className="px-3 py-4">
                            <Button type="button" variant="ghost" className="h-auto justify-start p-0 text-left font-semibold text-foreground hover:text-primary" onClick={() => setDetailRecord(crop)}>
                              {crop.crop_name}
                            </Button>
                            <span className="mt-1 block text-xs text-muted-foreground">{crop.variety || "Variety not recorded"}</span>
                          </td>
                          <td className="px-3 py-4">{crop.season}</td>
                          <td className="px-3 py-4 font-medium">{formatIndianNumber(crop.quantity_quintals, 2)} qtl</td>
                          <td className="px-3 py-4">{crop.storage_status}</td>
                          <td className="px-3 py-4">{crop.expected_price_per_quintal == null ? "—" : `${formatIndianRupees(crop.expected_price_per_quintal)} / qtl`}</td>
                          <td className="px-3 py-2"><CropRowActions record={crop} onEdit={(record) => { setEditingRecord(record); setCropDialogOpen(true); }} onDelete={setDeleteTarget} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <ul className="mt-2 divide-y divide-border border-y border-border sm:hidden">
                  {filteredCrops.map((crop) => (
                    <li key={crop.id} className="py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Button type="button" variant="ghost" className="h-auto justify-start p-0 text-left font-semibold text-foreground" onClick={() => setDetailRecord(crop)}>
                            {crop.crop_name}
                          </Button>
                          <p className="mt-1 text-sm text-muted-foreground">{crop.variety || "Variety not recorded"}</p>
                        </div>
                        <CropRowActions record={crop} onEdit={(record) => { setEditingRecord(record); setCropDialogOpen(true); }} onDelete={setDeleteTarget} />
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                        <p><span className="text-muted-foreground">Season: </span>{crop.season}</p>
                        <p><span className="text-muted-foreground">Quantity: </span>{formatIndianNumber(crop.quantity_quintals, 2)} qtl</p>
                        <p className="col-span-2"><span className="text-muted-foreground">Storage: </span>{crop.storage_status}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="border-b border-border py-12 text-center">
                {crops.length === 0 ? (
                  <>
                    <Boxes aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
                    <h3 className="mt-3 text-lg font-semibold text-foreground">No crop records yet</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Add your first harvest or crop batch to start your inventory.</p>
                    <Button className="mt-5" type="button" onClick={() => { setEditingRecord(null); setCropDialogOpen(true); }}><Plus aria-hidden="true" /> Add crop record</Button>
                  </>
                ) : (
                  <>
                    <CircleHelp aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
                    <h3 className="mt-3 text-lg font-semibold text-foreground">No matching crops</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Try changing your search or filters.</p>
                  </>
                )}
              </div>
            )}
          </section>

          {demoMode ? (
            <p className="mt-6 border-l-2 border-saffron pl-3 text-sm text-muted-foreground">
              Sample inventory: changes here stay in this browser session and are not saved to a farmer account.
            </p>
          ) : null}
        </main>
      ) : null}

      <PortalFooter />

      <ProfileDialog
        open={profileDialogOpen && canEditProfile}
        profile={currentProfile ?? DEMO_PROFILE}
        busy={saveProfileMutation.isPending}
        onOpenChange={setProfileDialogOpen}
        onSave={saveProfile}
      />
      <CropRecordDialog
        open={cropDialogOpen && (demoMode || userId !== null)}
        record={editingRecord}
        busy={saveCropMutation.isPending}
        onOpenChange={(open) => { setCropDialogOpen(open); if (!open) setEditingRecord(null); }}
        onSubmit={saveCrop}
      />
      <CropDetailDialog
        record={detailRecord}
        onOpenChange={(open) => { if (!open) setDetailRecord(null); }}
        onEdit={(record) => { setDetailRecord(null); setEditingRecord(record); setCropDialogOpen(true); }}
      />
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open && !deleteCropMutation.isPending) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete crop record?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget ? `“${deleteTarget.crop_name}” and its custom fields will be permanently removed.` : "This crop record will be permanently removed."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteCropMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteCropMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => { event.preventDefault(); void deleteCrop(); }}
            >
              {deleteCropMutation.isPending ? "Deleting…" : "Delete record"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
