"use client";

import { useEffect, useState } from "react";
import { Check, Info, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Field {
  type: "text" | "textarea" | "number" | "select" | "date" | "time" | "datetime-local" | "checkbox" | "switch" | "range";
  name: string;
  label: string;
  required?: boolean;
  placeholder?: string;
  helperText?: string;
  defaultValue?: any;
  options?: { label: string; value: string }[];
  min?: number;
  max?: number;
  step?: number;
}

interface DynamicFormProps {
  title: string;
  description?: string;
  fields: Field[];
  submitLabel?: string;
  onSubmit: (data: Record<string, any>) => void;
  onCancel?: () => void;
  isCompleted?: boolean;
  initialData?: Record<string, any>;
}

export function DynamicForm({
  title,
  description,
  fields,
  submitLabel = "Submit",
  onSubmit,
  onCancel,
  isCompleted = false,
  initialData = {},
}: DynamicFormProps) {
  const [formData, setFormData] = useState<Record<string, any>>(() => {
    const data = { ...initialData };
    fields.forEach((field) => {
      if (data[field.name] === undefined && field.defaultValue !== undefined) {
        data[field.name] = field.defaultValue;
      }
    });
    return data;
  });

  // Keep state in sync with streaming defaultValue until user interaction
  const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set());

  useEffect(() => {
    setFormData((prev) => {
      const next = { ...prev };
      let changed = false;
      fields.forEach((field) => {
        if (!touchedFields.has(field.name) && field.defaultValue !== undefined && next[field.name] !== field.defaultValue) {
          next[field.name] = field.defaultValue;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [fields, touchedFields]);

  const handleChange = (name: string, value: any) => {
    setTouchedFields((prev) => new Set(prev).add(name));
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCompleted) return;

    // Manual validation for required fields
    const missingFields = fields.filter((f) => {
      if (!f.required) return false;
      const val = formData[f.name];
      if (f.type === "checkbox") {
        return !val || (Array.isArray(val) && val.length === 0);
      }
      return val === undefined || val === null || val === "";
    });

    if (missingFields.length > 0) {
      toast.error(`Please complete: ${missingFields.map((f) => f.label).join(", ")}`, {
        icon: <AlertTriangle className="h-4 w-4 text-destructive" />,
      });
      return;
    }

    onSubmit(formData);
  };

  return (
    <div className="w-full max-w-lg mt-4 border rounded-xl bg-card overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="p-6 space-y-4">
        <div className="space-y-1.5 text-center sm:text-left">
          <div className="flex items-center gap-2 text-primary mb-1">
            <div className="p-1.5 bg-primary/10 rounded-lg">
              <Info className="size-5" />
            </div>
            <h3 className="text-sm font-bold font-serif uppercase tracking-widest">{title}</h3>
          </div>
          {description && (
            <p className="text-xs text-muted-foreground leading-relaxed">
              {description}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {fields.map((field) => (
            <div key={field.name} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor={field.name}
                  className="text-xs font-semibold text-foreground/80 pl-0.5"
                >
                  {field.label}
                  {field.required && <span className="text-destructive ml-0.5">*</span>}
                </Label>
                {(field.type === "range") && (
                  <span className="text-[10px] font-mono text-primary bg-primary/5 px-1.5 py-0.5 rounded">
                    {formData[field.name] ?? (field.min ?? 0)}
                  </span>
                )}
              </div>

              {field.type === "textarea" ? (
                <Textarea
                  id={field.name}
                  name={field.name}
                  placeholder={field.placeholder}
                  required={field.required}
                  disabled={isCompleted}
                  className="resize-none min-h-[80px] text-sm bg-sidebar/50 rounded-xl border-muted focus:ring-1 focus:ring-primary/20"
                  value={formData[field.name] || ""}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                />
              ) : field.type === "select" ? (
                <select
                  id={field.name}
                  name={field.name}
                  required={field.required}
                  disabled={isCompleted}
                  className="flex h-10 w-full rounded-xl border border-input bg-sidebar/50 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                  value={formData[field.name] || ""}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                >
                  <option value="" disabled>{field.placeholder || "Select option"}</option>
                  {field.options?.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              ) : field.type === "checkbox" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 pb-1">
                  {field.options?.map((opt) => {
                    const isChecked = Array.isArray(formData[field.name])
                      ? formData[field.name].includes(opt.value)
                      : formData[field.name] === opt.value;

                    return (
                      <div
                        key={opt.value}
                        onClick={() => {
                          if (isCompleted) return;
                          let newValue;
                          if (field.options!.length > 1) {
                            const current = Array.isArray(formData[field.name]) ? formData[field.name] : [];
                            newValue = current.includes(opt.value)
                              ? current.filter((v: string) => v !== opt.value)
                              : [...current, opt.value];
                          } else {
                            newValue = isChecked ? null : opt.value;
                          }
                          handleChange(field.name, newValue);
                        }}
                        className={cn(
                          "flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition-all",
                          isChecked ? "bg-primary/5 border-primary/40 shadow-sm" : "bg-sidebar/30 border-muted hover:border-primary/20",
                          isCompleted && "cursor-not-allowed opacity-70"
                        )}
                      >
                        <div className={cn(
                          "size-4 rounded border flex items-center justify-center transition-colors",
                          isChecked ? "bg-primary border-primary text-primary-foreground" : "bg-transparent border-muted-foreground/30"
                        )}>
                          {isChecked && <Check className="size-3 stroke-3" />}
                        </div>
                        <span className="text-xs font-medium">{opt.label}</span>
                      </div>
                    );
                  })}
                  {!field.options?.length && (
                    <div className="flex items-center space-x-2">
                      <Switch
                        id={field.name}
                        disabled={isCompleted}
                        checked={!!formData[field.name]}
                        onCheckedChange={(checked) => handleChange(field.name, checked)}
                      />
                      <Label htmlFor={field.name} className="text-xs text-muted-foreground font-normal cursor-pointer">
                        {field.placeholder || "Enable"}
                      </Label>
                    </div>
                  )}
                </div>
              ) : field.type === "switch" ? (
                <div className="flex items-center space-x-2 pt-1 pb-1">
                  <Switch
                    id={field.name}
                    disabled={isCompleted}
                    checked={formData[field.name] || false}
                    onCheckedChange={(checked) => handleChange(field.name, checked)}
                  />
                  {field.placeholder && (
                    <Label htmlFor={field.name} className="text-xs text-muted-foreground font-normal cursor-pointer">
                      {field.placeholder}
                    </Label>
                  )}
                </div>
              ) : field.type === "range" ? (
                <input
                  type="range"
                  id={field.name}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  disabled={isCompleted}
                  value={formData[field.name] ?? (field.min ?? 0)}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary disabled:opacity-50"
                />
              ) : (
                <Input
                  id={field.name}
                  name={field.name}
                  type={field.type}
                  placeholder={field.placeholder}
                  required={field.required}
                  disabled={isCompleted}
                  className="h-10 text-sm bg-sidebar/50 rounded-xl border-muted focus:ring-1 focus:ring-primary/20"
                  value={formData[field.name] || ""}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                />
              )}

              {field.helperText && (
                <p className="text-[10px] text-muted-foreground pl-1 italic">
                  {field.helperText}
                </p>
              )}
            </div>
          ))}

          {!isCompleted && (
            <div className="flex gap-2 justify-end w-full mt-2">
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                className="px-4"
              >
                Cancel
              </Button>
              <Button type="submit">
                {submitLabel}
              </Button>

            </div>
          )}

          {isCompleted && (
            <Button disabled variant="secondary" className="w-full gap-2 py-6 opacity-100! bg-secondary/50!">
              <Check className="size-5 text-primary" />
              <span className="text-xs font-bold text-primary uppercase tracking-widest leading-none">
                {initialData?.cancelled ? "Cancelled Successfully" : "Submitted Successfully"}
              </span>
            </Button>
          )}
        </form>
      </div>
    </div>
  );
}
