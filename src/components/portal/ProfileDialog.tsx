import { useEffect, useState, type FormEvent } from "react";
import type { Tables } from "@/integrations/types";
import { DISTRICT_SUGGESTIONS, INDIAN_STATES_AND_UTS } from "@/lib/locations";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type FarmerProfile = Tables<"profiles">;

export type ProfileFormValues = Pick<FarmerProfile,
  "full_name" | "state" | "district" | "block_or_tehsil" | "village" | "primary_mandi" | "land_size_acres"
>;

type ProfileDialogProps = {
  open: boolean;
  profile: FarmerProfile;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: ProfileFormValues) => Promise<void>;
};

export function ProfileDialog({ open, profile, busy, onOpenChange, onSave }: ProfileDialogProps) {
  const [form, setForm] = useState<ProfileFormValues>({
    full_name: profile.full_name,
    state: profile.state,
    district: profile.district,
    block_or_tehsil: profile.block_or_tehsil,
    village: profile.village,
    primary_mandi: profile.primary_mandi,
    land_size_acres: profile.land_size_acres,
  });

  useEffect(() => {
    if (!open) return;
    setForm({
      full_name: profile.full_name,
      state: profile.state,
      district: profile.district,
      block_or_tehsil: profile.block_or_tehsil,
      village: profile.village,
      primary_mandi: profile.primary_mandi,
      land_size_acres: profile.land_size_acres,
    });
  }, [open, profile]);

  function update<K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSave(form);
  }

  const districtSuggestions = DISTRICT_SUGGESTIONS[form.state] ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          <DialogHeader className="pr-8 text-left">
            <p className="text-sm font-semibold text-saffron">Farmer profile</p>
            <DialogTitle className="text-2xl">Farm details</DialogTitle>
            <DialogDescription>Contact and location information</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="profile-name">Full name</Label>
              <Input id="profile-name" value={form.full_name} onChange={(event) => update("full_name", event.target.value)} required />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="profile-mobile">Mobile number</Label>
              <Input id="profile-mobile" value={profile.mobile_number} readOnly aria-describedby="profile-mobile-note" />
              <p id="profile-mobile-note" className="text-xs text-muted-foreground">Mobile number is used to sign in.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-state">State</Label>
              <Select value={form.state} onValueChange={(value) => update("state", value)}>
                <SelectTrigger id="profile-state"><SelectValue placeholder="Choose state" /></SelectTrigger>
                <SelectContent>{INDIAN_STATES_AND_UTS.map((state) => <SelectItem key={state} value={state}>{state}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-district">District</Label>
              <Input id="profile-district" list="profile-district-options" value={form.district} onChange={(event) => update("district", event.target.value)} required />
              <datalist id="profile-district-options">{districtSuggestions.map((district) => <option key={district} value={district} />)}</datalist>
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-block">Block / Tehsil</Label>
              <Input id="profile-block" value={form.block_or_tehsil ?? ""} onChange={(event) => update("block_or_tehsil", event.target.value || null)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-village">Village</Label>
              <Input id="profile-village" value={form.village ?? ""} onChange={(event) => update("village", event.target.value || null)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-mandi">Primary mandi</Label>
              <Input id="profile-mandi" value={form.primary_mandi ?? ""} onChange={(event) => update("primary_mandi", event.target.value || null)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-land">Landholding (acres)</Label>
              <Input id="profile-land" type="number" min="0" step="0.01" value={form.land_size_acres} onChange={(event) => update("land_size_acres", Number(event.target.value) || 0)} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save profile"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
