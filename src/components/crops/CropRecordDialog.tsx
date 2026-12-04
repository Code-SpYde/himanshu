import { useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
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
import {
  attributesToCustomFields,
  CROP_SEASONS,
  customFieldsToAttributes,
  EMPTY_CROP_FORM,
  QUALITY_GRADES,
  STORAGE_STATUSES,
  validateCropBasics,
  type CropFormValues,
  type CropRecord,
  type CustomFieldEntry,
} from "@/lib/crops";

type CropRecordDialogProps = {
  open: boolean;
  record: CropRecord | null;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: CropFormValues) => Promise<void>;
};

export function CropRecordDialog({ open, record, busy, onOpenChange, onSubmit }: CropRecordDialogProps) {
  const [form, setForm] = useState<CropFormValues>(EMPTY_CROP_FORM);
  const [customFields, setCustomFields] = useState<CustomFieldEntry[]>([]);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(record ? {
      crop_name: record.crop_name,
      variety: record.variety ?? "",
      season: record.season as CropFormValues["season"],
      sowing_date: record.sowing_date ?? "",
      harvest_date: record.harvest_date ?? "",
      quantity_quintals: record.quantity_quintals,
      quality_grade: record.quality_grade as CropFormValues["quality_grade"],
      storage_status: record.storage_status as CropFormValues["storage_status"],
      expected_price_per_quintal: record.expected_price_per_quintal,
      custom_attributes: record.custom_attributes,
    } : EMPTY_CROP_FORM);
    setCustomFields(record ? attributesToCustomFields(record.custom_attributes) : []);
    setFormError("");
  }, [open, record]);

  function updateForm<K extends keyof CropFormValues>(key: K, value: CropFormValues[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateCustomField(index: number, patch: Partial<CustomFieldEntry>) {
    setCustomFields((current) => current.map((field, fieldIndex) => fieldIndex === index ? { ...field, ...patch } : field));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const basicError = validateCropBasics(form.crop_name, form.quantity_quintals);
    if (basicError) {
      setFormError(basicError);
      return;
    }

    const keys = customFields.map((field) => field.key.trim().toLowerCase()).filter(Boolean);
    if (new Set(keys).size !== keys.length) {
      setFormError("Each custom field needs a unique name.");
      return;
    }

    setFormError("");
    void onSubmit({ ...form, custom_attributes: customFieldsToAttributes(customFields) });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto p-0">
        <form onSubmit={handleSubmit}>
          <DialogHeader className="border-b border-border px-6 py-5 pr-14 text-left">
            <p className="text-sm font-semibold text-saffron">Crop inventory</p>
            <DialogTitle className="text-2xl">{record ? "Edit crop record" : "Add crop record"}</DialogTitle>
            <DialogDescription>Harvest, storage, and crop-batch details</DialogDescription>
          </DialogHeader>

          <div className="space-y-7 px-6 py-6">
            <section aria-label="Crop details" className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="crop-name">Crop name <span aria-hidden="true" className="text-destructive">*</span></Label>
                <Input id="crop-name" value={form.crop_name} onChange={(event) => updateForm("crop_name", event.target.value)} required autoFocus />
              </div>
              <div className="space-y-2">
                <Label htmlFor="crop-variety">Variety</Label>
                <Input id="crop-variety" value={form.variety} onChange={(event) => updateForm("variety", event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="crop-season">Season</Label>
                <Select value={form.season} onValueChange={(value) => updateForm("season", value as CropFormValues["season"])}>
                  <SelectTrigger id="crop-season"><SelectValue /></SelectTrigger>
                  <SelectContent>{CROP_SEASONS.map((season) => <SelectItem key={season} value={season}>{season}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="crop-quantity">Quantity (quintals) <span aria-hidden="true" className="text-destructive">*</span></Label>
                <Input id="crop-quantity" type="number" min="0.01" step="0.01" value={form.quantity_quintals || ""} onChange={(event) => updateForm("quantity_quintals", Number(event.target.value) || 0)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="crop-price">Expected price per quintal (₹)</Label>
                <Input id="crop-price" type="number" min="0" step="1" value={form.expected_price_per_quintal ?? ""} onChange={(event) => updateForm("expected_price_per_quintal", event.target.value ? Number(event.target.value) : null)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="crop-sowing">Sowing date</Label>
                <Input id="crop-sowing" type="date" value={form.sowing_date} onChange={(event) => updateForm("sowing_date", event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="crop-harvest">Harvest date</Label>
                <Input id="crop-harvest" type="date" value={form.harvest_date} onChange={(event) => updateForm("harvest_date", event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="crop-quality">Quality grade</Label>
                <Select value={form.quality_grade} onValueChange={(value) => updateForm("quality_grade", value as CropFormValues["quality_grade"])}>
                  <SelectTrigger id="crop-quality"><SelectValue /></SelectTrigger>
                  <SelectContent>{QUALITY_GRADES.map((grade) => <SelectItem key={grade} value={grade}>{grade}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="crop-storage">Storage status</Label>
                <Select value={form.storage_status} onValueChange={(value) => updateForm("storage_status", value as CropFormValues["storage_status"])}>
                  <SelectTrigger id="crop-storage"><SelectValue /></SelectTrigger>
                  <SelectContent>{STORAGE_STATUSES.map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </section>

            <section className="border-t border-border pt-6" aria-labelledby="custom-fields-title">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 id="custom-fields-title" className="font-semibold text-foreground">Custom fields</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Add batch-specific details</p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={() => setCustomFields((current) => [...current, { key: "", value: "", kind: "text" }])}>
                  <Plus aria-hidden="true" /> Add custom field
                </Button>
              </div>

              {customFields.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {customFields.map((field, index) => (
                    <div key={`${field.key}-${index}`} className="grid gap-3 rounded-sm border border-border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_10rem_2.5rem] sm:items-end">
                      <div className="space-y-2">
                        <Label htmlFor={`custom-name-${index}`}>Field name</Label>
                        <Input id={`custom-name-${index}`} value={field.key} onChange={(event) => updateCustomField(index, { key: event.target.value })} placeholder="e.g. Moisture %" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`custom-value-${index}`}>Value</Label>
                        {field.kind === "boolean" ? (
                          <Select value={field.value} onValueChange={(value) => updateCustomField(index, { value })}>
                            <SelectTrigger id={`custom-value-${index}`}><SelectValue placeholder="Choose" /></SelectTrigger>
                            <SelectContent><SelectItem value="true">Yes</SelectItem><SelectItem value="false">No</SelectItem></SelectContent>
                          </Select>
                        ) : (
                          <Input id={`custom-value-${index}`} type={field.kind === "number" ? "number" : "text"} step={field.kind === "number" ? "any" : undefined} value={field.value} onChange={(event) => updateCustomField(index, { value: event.target.value })} placeholder="Enter value" />
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`custom-kind-${index}`}>Value type</Label>
                        <Select value={field.kind} onValueChange={(value) => updateCustomField(index, { kind: value as CustomFieldEntry["kind"], value: value === "boolean" ? "true" : field.value })}>
                          <SelectTrigger id={`custom-kind-${index}`}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="text">Text</SelectItem>
                            <SelectItem value="number">Number</SelectItem>
                            <SelectItem value="boolean">Yes / No</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button type="button" variant="ghost" size="icon" className="justify-self-end text-muted-foreground hover:text-destructive" aria-label={`Remove ${field.key || "custom field"}`} onClick={() => setCustomFields((current) => current.filter((_, fieldIndex) => fieldIndex !== index))}>
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : null}
            </section>

            {formError ? <p role="alert" className="text-sm font-medium text-destructive">{formError}</p> : null}
          </div>

          <DialogFooter className="border-t border-border px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : record ? "Save changes" : "Save crop record"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}