import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCropDate, formatIndianNumber, formatIndianRupees, type CropRecord } from "@/lib/crops";

type CropDetailDialogProps = {
  record: CropRecord | null;
  onOpenChange: (open: boolean) => void;
  onEdit: (record: CropRecord) => void;
};

export function CropDetailDialog({ record, onOpenChange, onEdit }: CropDetailDialogProps) {
  const rows = record ? [
    ["Crop", record.crop_name],
    ["Variety", record.variety || "—"],
    ["Season", record.season],
    ["Quantity", `${formatIndianNumber(record.quantity_quintals, 2)} qtl`],
    ["Quality grade", record.quality_grade],
    ["Storage status", record.storage_status],
    ["Sowing date", formatCropDate(record.sowing_date)],
    ["Harvest date", formatCropDate(record.harvest_date)],
    ["Expected price", record.expected_price_per_quintal == null ? "—" : `${formatIndianRupees(record.expected_price_per_quintal)} / qtl`],
  ] : [];

  return (
    <Dialog open={record !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        {record ? (
          <>
            <DialogHeader className="pr-10 text-left">
              <p className="text-sm font-semibold text-saffron">Crop record</p>
              <DialogTitle className="text-2xl">{record.crop_name}</DialogTitle>
              <DialogDescription>{record.variety || "Variety not recorded"} · {record.season} season</DialogDescription>
            </DialogHeader>
            <dl className="mt-3 grid gap-x-8 gap-y-4 border-y border-border py-5 sm:grid-cols-2">
              {rows.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs font-medium uppercase text-muted-foreground">{label}</dt>
                  <dd className="mt-1 font-medium text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
            <section aria-labelledby="detail-custom-fields" className="space-y-3">
              <h3 id="detail-custom-fields" className="font-semibold text-foreground">Custom fields</h3>
              {Object.keys(record.custom_attributes).length > 0 ? (
                <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {Object.entries(record.custom_attributes).map(([key, value]) => (
                    <div key={key} className="border-l-2 border-saffron pl-3">
                      <dt className="text-sm text-muted-foreground">{key}</dt>
                      <dd className="mt-1 font-medium text-foreground">{typeof value === "boolean" ? value ? "Yes" : "No" : String(value)}</dd>
                    </div>
                  ))}
                </dl>
              ) : <p className="text-sm text-muted-foreground">No custom fields recorded.</p>}
            </section>
            <div className="flex justify-end border-t border-border pt-4">
              <Button type="button" onClick={() => onEdit(record)}><Pencil aria-hidden="true" /> Edit record</Button>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}