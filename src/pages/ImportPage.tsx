import React, { useState } from 'react';
import { ArrowRight, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { PageHeader } from '../components/PageHeader.tsx';
import { PlanGateBanner } from '../components/PlanGateBanner.tsx';
import { StatusTag } from '../components/StatusTag.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import {
  CONTRACT_TYPES,
  CRITICALITIES,
  EQUIPMENT_STATUSES,
} from '../lib/cmms.ts';
import { Link } from '../lib/router.tsx';
import type { Equipment } from '../types/cmms.ts';

const STATUS_ALIASES: Record<string, string> = {
  working: 'Active',
  'in use': 'Active',
  'in service': 'Active',
  active: 'Active',
  functional: 'Active',
  ok: 'Active',
  'under repair': 'Under Repair',
  repair: 'Under Repair',
  'in repair': 'Under Repair',
  faulty: 'Under Repair',
  breakdown: 'Under Repair',
  idle: 'Idle',
  unused: 'Idle',
  condemned: 'Condemned',
  obsolete: 'Condemned',
  scrapped: 'Condemned',
};

const CRIT_ALIASES: Record<string, string> = {
  'life support': 'Life Support',
  lifesupport: 'Life Support',
  critical: 'Life Support',
  'high risk': 'High Risk',
  high: 'High Risk',
  'medium risk': 'Medium Risk',
  medium: 'Medium Risk',
  'low risk': 'Low Risk',
  low: 'Low Risk',
};

const CONTRACT_ALIASES: Record<string, string> = {
  amc: 'AMC',
  cmc: 'CMC',
  warranty: 'Warranty',
  'under warranty': 'Warranty',
  none: 'None',
  'out of warranty': 'None',
};

function normalizeDate(raw: string): string {
  const s = raw.trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const yr = dmy[3].length === 2 ? 2000 + Number(dmy[3]) : Number(dmy[3]);
    const dt = new Date(Date.UTC(yr, month - 1, day));
    if (!Number.isNaN(dt.getTime())) return dt.toISOString().slice(0, 10);
  }
  const dt = new Date(s);
  return Number.isNaN(dt.getTime()) ? '' : dt.toISOString().slice(0, 10);
}

function normalizeEnum(raw: string, allowed: readonly string[], aliases: Record<string, string>, fallback: string): string {
  const clean = raw.trim();
  if (!clean) return fallback;
  const exact = allowed.find((v) => v.toLowerCase() === clean.toLowerCase());
  if (exact) return exact;
  return aliases[clean.toLowerCase()] || fallback;
}

function parseCsvLines(text: string): Array<Record<string, string>> {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitRow = (line: string) => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  return lines.slice(1).map((line) => {
    const cells = splitRow(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cells[idx] ?? '';
    });
    return obj;
  });
}

const SAMPLE_CSV = `asset_tag,name,equipment_type,manufacturer,model,serial_number,cdsco_reg_no,department,location,criticality,status,contract_type,next_pm_date,next_cal_date
SMX-PUMP-0915,Syringe Infusion Pump,Syringe Pump,B. Braun,Perfusor Space,BB-PS-91502,CDSCO/MD/2025/00915,ICU,ICU Bed 08,High Risk,working,warranty,15/02/2027,20/04/2027
SMX-MON-0916,Bedside Patient Monitor,Multiparameter Monitor,Philips,IntelliVue MX450,PH-MX450-112,CDSCO/MD/2024/00916,NICU,NICU Bay B-1,critical,active,amc,2027-01-25,2027-03-10`;

export function ImportPage() {
  const { bulkCreateAssets, subscription } = useCmms();
  const [previewRows, setPreviewRows] = useState<Array<Partial<Equipment> & { notes_norm?: string }>>([]);
  const [importing, setImporting] = useState(false);
  const [importedCount, setImportedCount] = useState<number | null>(null);
  const [error, setError] = useState('');

  const processCsvText = (text: string) => {
    setError('');
    setImportedCount(null);
    const rawRows = parseCsvLines(text);
    if (!rawRows.length) {
      setError('No data rows detected. Ensure the first line contains CSV column headers.');
      setPreviewRows([]);
      return;
    }
    const normalized = rawRows
      .filter((r) => r.asset_tag || r.name)
      .map((r) => {
        const fixes: string[] = [];
        const status = normalizeEnum(r.status || '', EQUIPMENT_STATUSES, STATUS_ALIASES, 'Active');
        if (r.status && status !== r.status) fixes.push(`status: "${r.status}" → ${status}`);

        const criticality = normalizeEnum(
          r.criticality || '',
          CRITICALITIES,
          CRIT_ALIASES,
          'Medium Risk',
        );
        if (r.criticality && criticality !== r.criticality) {
          fixes.push(`criticality: "${r.criticality}" → ${criticality}`);
        }

        const contract_type = normalizeEnum(
          r.contract_type || '',
          CONTRACT_TYPES,
          CONTRACT_ALIASES,
          'None',
        );
        if (r.contract_type && contract_type !== r.contract_type) {
          fixes.push(`cover: "${r.contract_type}" → ${contract_type}`);
        }

        const next_pm_date = normalizeDate(r.next_pm_date || '');
        const next_cal_date = normalizeDate(r.next_cal_date || '');

        return {
          asset_tag: r.asset_tag || '',
          name: r.name || '',
          equipment_type: r.equipment_type || 'Multiparameter Monitor',
          manufacturer: r.manufacturer || '',
          model: r.model || '',
          serial_number: r.serial_number || '',
          cdsco_reg_no: r.cdsco_reg_no || '',
          department: r.department || 'ICU',
          location: r.location || '',
          criticality,
          status,
          contract_type,
          next_pm_date,
          next_cal_date,
          notes_norm: fixes.join(' · ') || 'Valid format',
        };
      });

    setPreviewRows(normalized);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => processCsvText(String(reader.result || ''));
    reader.readAsText(file);
  };

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sunmedx-sample-registry.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCommit = async () => {
    const valid = previewRows.filter((r) => r.asset_tag && r.name);
    if (!valid.length) return;
    setImporting(true);
    setError('');
    try {
      const count = await bulkCreateAssets(valid);
      setImportedCount(count);
      setPreviewRows([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk import failed.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Bulk onboarding"
        title="Registry import"
        description="Upload a hospital equipment spreadsheet (CSV). Non-standard status labels, criticality names, and DD/MM/YYYY dates are normalized before saving."
        actions={
          <button
            type="button"
            onClick={downloadSample}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Sample CSV
          </button>
        }
      />

      {!subscription.hasProFeatures ? (
        <PlanGateBanner
          feature="Bulk CSV Registry Import"
          reason="Upgrade to the Professional or Enterprise plan to import spreadsheets in bulk."
        />
      ) : (
      <section className="rounded-sm border border-[#E2E8F0] bg-white p-6">
        <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-6 py-10 text-center">
          <FileSpreadsheet className="h-8 w-8 text-[#0369A1]" strokeWidth={1.5} />
          <h2 className="mt-3 font-heading text-[15px] font-semibold text-[#0F172A]">
            Select a CSV equipment sheet
          </h2>
          <p className="mt-1 max-w-md text-[13px] text-slate-500">
            Columns: asset_tag, name, equipment_type, manufacturer, model, serial_number,
            cdsco_reg_no, department, criticality, status, contract_type, next_pm_date,
            next_cal_date.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm bg-[#0369A1] px-4 text-[13px] font-medium text-white hover:bg-[#075985]">
              <Upload className="h-3.5 w-3.5" />
              Choose CSV file
              <input type="file" accept=".csv,text/csv" onChange={handleFile} className="hidden" />
            </label>
            <button
              type="button"
              onClick={() => processCsvText(SAMPLE_CSV)}
              className="inline-flex h-9 items-center rounded-sm border border-[#CBD5E1] bg-white px-4 text-[13px] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              Load sample sheet
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
            {error}
          </div>
        )}

        {importedCount !== null && (
          <div className="mt-4 flex items-center justify-between rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800">
            <span>Imported {importedCount} equipment records into the Asset Master.</span>
            <Link
              to="/assets"
              className="inline-flex items-center gap-1 font-medium text-emerald-900 underline"
            >
              View Asset Master
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </section>
      )}

      {previewRows.length > 0 && (
        <section className="overflow-hidden rounded-sm border border-[#E2E8F0] bg-white">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-4 py-3">
            <div>
              <span className="label-micro text-[#0F172A]">
                Normalization preview ({previewRows.length} rows)
              </span>
            </div>
            <button
              type="button"
              onClick={handleCommit}
              disabled={importing}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#0369A1] px-4 text-[13px] font-medium text-white hover:bg-[#075985] disabled:opacity-60"
            >
              {importing ? 'Importing…' : `Import ${previewRows.length} assets`}
            </button>
          </header>

          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[880px] text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  <th className="px-4 py-2.5 font-mono text-[10px] uppercase text-slate-500">
                    Asset tag
                  </th>
                  <th className="px-4 py-2.5 font-mono text-[10px] uppercase text-slate-500">
                    Name &amp; Model
                  </th>
                  <th className="px-4 py-2.5 font-mono text-[10px] uppercase text-slate-500">
                    Department
                  </th>
                  <th className="px-4 py-2.5 font-mono text-[10px] uppercase text-slate-500">
                    Criticality
                  </th>
                  <th className="px-4 py-2.5 font-mono text-[10px] uppercase text-slate-500">
                    Status
                  </th>
                  <th className="px-4 py-2.5 font-mono text-[10px] uppercase text-slate-500">
                    Normalization
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {previewRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono text-[12px] font-medium text-[#0F172A]">
                      {row.asset_tag}
                    </td>
                    <td className="px-4 py-3 text-[12.5px]">
                      <div className="font-medium text-[#0F172A]">{row.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {[row.manufacturer, row.model].filter(Boolean).join(' · ')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[12.5px]">{row.department}</td>
                    <td className="px-4 py-3">
                      <StatusTag value={row.criticality} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusTag value={row.status} />
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                      {row.notes_norm}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
