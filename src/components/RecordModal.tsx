import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export interface FieldDef {
  name: string;
  label: string;
  type?: 'text' | 'select' | 'textarea' | 'date' | 'datetime-local' | 'number';
  options?: ReadonlyArray<string | { value: string; label: string }>;
  required?: boolean;
  placeholder?: string;
  span?: 1 | 2;
}

export function RecordModal({
  open,
  onOpenChange,
  title,
  description,
  fields,
  initial,
  onSubmit,
  submitLabel = 'Save record',
  onFieldChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  fields: FieldDef[];
  initial?: Record<string, unknown>;
  onSubmit: (values: Record<string, unknown>) => Promise<void>;
  submitLabel?: string;
  onFieldChange?: (
    name: string,
    value: string,
    draft: Record<string, unknown>,
  ) => Record<string, unknown>;
}) {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (open) {
      const cleaned: Record<string, unknown> = { ...(initial || {}) };
      delete cleaned.id;
      delete cleaned.created_date;
      setValues(cleaned);
      setErr('');
    }
  }, [open, initial]);

  if (!open) return null;

  const handleChange = (name: string, value: string) => {
    setValues((prev) => {
      const next = { ...prev, [name]: value };
      return onFieldChange ? onFieldChange(name, value, next) : next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErr('');
    try {
      await onSubmit(values);
      onOpenChange(false);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Could not save this record.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'h-10 w-full rounded-sm border border-[#E2E8F0] bg-white px-2.5 text-[14px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#0369A1] focus:outline-none';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-sm border border-[#E2E8F0] bg-white shadow-xl">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
          <div>
            <h2 id="modal-title" className="font-heading text-[16px] font-semibold text-[#0F172A]">
              {title}
            </h2>
            {description && <p className="mt-0.5 text-[12.5px] text-slate-500">{description}</p>}
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-sm text-slate-400 hover:bg-[#F8FAFC] hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 py-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {fields.map((field) => (
                <label
                  key={field.name}
                  className={`block ${field.span === 2 ? 'sm:col-span-2' : ''}`}
                >
                  <span className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.05em] text-slate-500">
                    {field.label}
                    {field.required && <span className="ml-1 text-red-500">*</span>}
                  </span>
                  {field.type === 'select' ? (
                    <select
                      value={String(values[field.name] ?? '')}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      className={inputClass}
                      required={field.required}
                    >
                      <option value="">Select…</option>
                      {(field.options || []).map((opt) => {
                        const val = typeof opt === 'string' ? opt : opt.value;
                        const lbl = typeof opt === 'string' ? opt : opt.label;
                        return (
                          <option key={val} value={val}>
                            {lbl}
                          </option>
                        );
                      })}
                    </select>
                  ) : field.type === 'textarea' ? (
                    <textarea
                      value={String(values[field.name] ?? '')}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      rows={3}
                      placeholder={field.placeholder}
                      required={field.required}
                      className="w-full rounded-sm border border-[#E2E8F0] bg-white px-2.5 py-2 text-[14px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#0369A1] focus:outline-none"
                    />
                  ) : (
                    <input
                      type={field.type || 'text'}
                      step={field.type === 'number' ? 'any' : undefined}
                      value={String(values[field.name] ?? '')}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      placeholder={field.placeholder}
                      required={field.required}
                      className={inputClass}
                    />
                  )}
                </label>
              ))}
            </div>
            {err && <p className="mt-3 text-[12.5px] text-red-600">{err}</p>}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-9 rounded-sm px-3 text-[13px] font-medium text-slate-600 hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-sm bg-[#0369A1] px-4 text-[13px] font-medium text-white hover:bg-[#075985] disabled:opacity-60"
            >
              {saving ? 'Saving…' : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
