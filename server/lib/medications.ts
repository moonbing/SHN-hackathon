
export interface MedicationClass {
  id: string;
  name: string;
  benefits: {
    ascvd: boolean;
    hf: boolean;
    ckd: boolean;
  };
  weight: 'loss' | 'neutral' | 'gain';
  hypoRisk: 'low' | 'moderate' | 'high';
  cost: 1 | 2 | 3; // 1=low, 2=medium, 3=high
  egfrLimit: number | null; // null means no limit or very low
  notes: string;
}

export const MEDICATION_CLASSES: MedicationClass[] = [
  {
    id: 'metformin',
    name: 'Metformin',
    benefits: { ascvd: false, hf: false, ckd: false },
    weight: 'neutral', // or slight loss
    hypoRisk: 'low',
    cost: 1,
    egfrLimit: 30,
    notes: 'First-line therapy; GI side effects; B12 deficiency risk.',
  },
  {
    id: 'sglt2i',
    name: 'SGLT2 Inhibitor',
    benefits: { ascvd: true, hf: true, ckd: true },
    weight: 'loss',
    hypoRisk: 'low',
    cost: 2, // Generic now available in some places, but generally tier 2/3
    egfrLimit: 20, // Varies by agent, but ~20 is current consensus for initiation/continuation for renal benefit
    notes: 'Cardiorenal protection; Genital mycotic infections; DKA risk (rare).',
  },
  {
    id: 'glp1ra',
    name: 'GLP-1 Receptor Agonist',
    benefits: { ascvd: true, hf: false, ckd: true }, // HF neutral usually, but beneficial for outcomes driven by atherosclerosis
    weight: 'loss',
    hypoRisk: 'low',
    cost: 3,
    egfrLimit: 15, // Can be used in severe CKD (e.g. dulaglutide), caution with others
    notes: 'High efficacy; Weight loss; GI side effects; Injection (mostly).',
  },
  {
    id: 'dpp4i',
    name: 'DPP-4 Inhibitor',
    benefits: { ascvd: false, hf: false, ckd: false },
    weight: 'neutral',
    hypoRisk: 'low',
    cost: 2, // Generics emerging
    egfrLimit: null, // Dose adjust for renal
    notes: 'Well tolerated; Neutral effect; Heart failure risk with saxagliptin.',
  },
  {
    id: 'tzd',
    name: 'Thiazolidinedione (TZD)',
    benefits: { ascvd: true, hf: false, ckd: false }, // Pioglitazone potential ASCVD benefit
    weight: 'gain',
    hypoRisk: 'low',
    cost: 1,
    egfrLimit: null,
    notes: 'Fluid retention (HF risk); Bone fracture risk; Weight gain.',
  },
  {
    id: 'su',
    name: 'Sulfonylurea',
    benefits: { ascvd: false, hf: false, ckd: false },
    weight: 'gain',
    hypoRisk: 'high',
    cost: 1,
    egfrLimit: null, // Caution in CKD due to accumulation/hypo risk
    notes: 'High potency; Hypoglycemia risk; Weight gain; Low cost.',
  },
  {
    id: 'insulin_basal',
    name: 'Insulin (Basal)',
    benefits: { ascvd: false, hf: false, ckd: false },
    weight: 'gain',
    hypoRisk: 'high',
    cost: 2, // Varies widely
    egfrLimit: null,
    notes: 'Highest efficacy; Injection; Hypoglycemia; Weight gain.',
  },
];
