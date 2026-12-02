export interface BlogPost {
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  published_at: string;
  read_minutes: number;
  author: string;
  author_role: string;
  body: string[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'nabh-hco-6th-edition-equipment-history-cards',
    category: 'NABH Compliance',
    title: 'What NABH HCO 6th Edition assessors actually look for on an equipment history card',
    excerpt:
      'Why static spreadsheets fail during physical ward rounds, and the exact five evidence threads an assessor verifies at the bedside.',
    published_at: '2026-09-14',
    read_minutes: 5,
    author: 'Dr. Arvind Kulkarni',
    author_role: 'Principal Clinical Engineer',
    body: [
      'During an NABH HCO physical assessment, an assessor rarely begins in the biomedical office. They walk straight into the ICU or OT, pick an active infusion pump or ventilator off the bed rail, and read the asset tag aloud.',
      'Within three minutes, that single device needs to tell a complete story: commissioning date and CDSCO class, preventive maintenance performed on frequency, valid NABL calibration traceability, IS/IEC 60601-1 electrical leakage readings, and every corrective repair since installation.',
      'When those five threads sit across separate binders or disconnected Excel tabs, engineers spend the week before assessment reconstructing history manually. When every breakdown, PM sheet, and safety check writes directly to one history card, the audit evidence assembles itself as a by-product of daily work.',
    ],
  },
  {
    slug: 'electrical-safety-60601-1-quarantine-discipline',
    category: 'Patient Safety',
    title: 'IS/IEC 60601-1 after every repair: closing the loop between workbench and ward',
    excerpt:
      'Returning a repaired defibrillator or patient monitor without recording earth resistance and patient leakage leaves clinical risk invisible.',
    published_at: '2026-10-03',
    read_minutes: 4,
    author: 'Meenakshi Iyer',
    author_role: 'Head of Biomedical QA',
    body: [
      'A device that survives a power-supply swap or chassis repair can pass a functional boot screen while carrying elevated enclosure leakage or a loose protective earth bond.',
      'Capturing protective earth resistance (<= 0.2 ohm) and patient leakage currents under IS/IEC 60601-1 as part of the repair verification loop turns electrical safety from a once-a-year campaign into a real clinical gate.',
      'Whenever a unit exceeds acceptance limits, placing it automatically into quarantine status prevents accidental ward deployment until the fault is cleared and re-tested.',
    ],
  },
  {
    slug: 'mtbf-and-department-downtime-decisions',
    category: 'Fleet Operations',
    title: 'Turning breakdown logs into capital replacement cases using MTBF and downtime',
    excerpt:
      'How ICU and dialysis downtime hours justify timely condemnation and CMC renegotiation before failure affects patient flow.',
    published_at: '2026-10-22',
    read_minutes: 4,
    author: 'Rohan Deshmukh',
    author_role: 'Biomedical Operations Lead',
    body: [
      'Most biomedical teams feel when an aging syringe pump fleet or dialysis unit is consuming disproportionate hours, yet hospital purchase committees ask for numbers before approving replacements.',
      'Recording fault-open timestamps alongside return-to-service hours turns every corrective work order into clean MTBF and availability math across departments.',
      'Instead of subjective requests, clinical engineering teams walk into annual capex meetings with exact trailing 90-day uptime and downtime hours per device model.',
    ],
  },
];
