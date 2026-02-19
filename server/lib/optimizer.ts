import { type PatientProfile } from "@shared/schema";
import { MEDICATION_CLASSES, type MedicationClass } from "./medications";

export interface OptimizationResult {
  rankings: {
    medication: MedicationClass;
    score: number;
    breakdown: {
      cv: number;
      hf: number;
      renal: number;
      weight: number;
      hypo: number;
      cost: number;
    };
    eligible: boolean;
    ineligibilityReason?: string;
  }[];
  guidelineDrivers: string[];
}

// Weights for scoring (0-10 scale relative importance)
const WEIGHTS = {
  ASCVD: 10,
  HF: 10,
  CKD: 10,
  WEIGHT_LOSS: 5,
  HYPO_AVOIDANCE: 8, // High priority if patient has risk
  COST: 7,
};

export function optimizeMedications(profile: PatientProfile): OptimizationResult {
  const drivers: string[] = [];

  // Identify drivers
  if (profile.ascvd) drivers.push("ASCVD Present -> Prioritize GLP-1 RA or SGLT2i");
  if (profile.heartFailure) drivers.push("Heart Failure Present -> Prioritize SGLT2i");
  if (profile.ckd) drivers.push("CKD Present -> Prioritize SGLT2i or GLP-1 RA");
  if (profile.hypoRisk) drivers.push("High Hypoglycemia Risk -> Avoid SU/Insulin if possible");
  if (profile.costConstraint === 'high') drivers.push("High Cost Constraint -> Prioritize Generic/Low Cost");
  if (profile.bmi > 30) drivers.push("Obesity (BMI > 30) -> Prioritize Weight Loss agents");

  const rankings = MEDICATION_CLASSES.map(med => {
    let score = 0;
    const breakdown = { cv: 0, hf: 0, renal: 0, weight: 0, hypo: 0, cost: 0 };
    let eligible = true;
    let ineligibilityReason: string | undefined;

    // 1. Eligibility Check
    if (med.egfrLimit !== null && profile.egfr < med.egfrLimit) {
      eligible = false;
      ineligibilityReason = `eGFR < ${med.egfrLimit}`;
    }
    
    // Contraindications (Simplified)
    if (med.id === 'tzd' && profile.heartFailure) {
      eligible = false;
      ineligibilityReason = "Contraindicated in Heart Failure";
    }

    if (!eligible) {
      return { medication: med, score: -999, breakdown, eligible, ineligibilityReason };
    }

    // 2. Scoring

    // Cardiorenal
    if (profile.ascvd && med.benefits.ascvd) {
      score += WEIGHTS.ASCVD;
      breakdown.cv = WEIGHTS.ASCVD;
    }
    if (profile.heartFailure && med.benefits.hf) {
      score += WEIGHTS.HF;
      breakdown.hf = WEIGHTS.HF;
    }
    if (profile.ckd && med.benefits.ckd) {
      score += WEIGHTS.CKD;
      breakdown.renal = WEIGHTS.CKD;
    }

    // Weight
    if (profile.bmi >= 25) { // Overweight/Obese
      if (med.weight === 'loss') {
        score += WEIGHTS.WEIGHT_LOSS;
        breakdown.weight = WEIGHTS.WEIGHT_LOSS;
      } else if (med.weight === 'gain') {
        score -= WEIGHTS.WEIGHT_LOSS; // Penalize gain
        breakdown.weight = -WEIGHTS.WEIGHT_LOSS;
      }
    }

    // Hypoglycemia
    if (profile.hypoRisk) {
      if (med.hypoRisk === 'high') {
        score -= WEIGHTS.HYPO_AVOIDANCE;
        breakdown.hypo = -WEIGHTS.HYPO_AVOIDANCE;
      } else {
        score += 2; // Slight bonus for safe agents
        breakdown.hypo = 2;
      }
    }

    // Cost
    if (profile.costConstraint === 'high') {
        if (med.cost === 3) {
            score -= WEIGHTS.COST;
            breakdown.cost = -WEIGHTS.COST;
        } else if (med.cost === 1) {
            score += WEIGHTS.COST;
            breakdown.cost = WEIGHTS.COST;
        }
    } else if (profile.costConstraint === 'medium') {
        if (med.cost === 3) {
            score -= (WEIGHTS.COST / 2);
            breakdown.cost = -(WEIGHTS.COST / 2);
        }
    }

    // Efficacy Base Score (Simplified)
    // Insulin/GLP-1 get base points for potency if A1C is very high, but let's stick to simulator rules
    if (profile.a1c > 9 && (med.id === 'insulin_basal' || med.id === 'glp1ra' || med.id === 'su')) {
        score += 5; // Potency bonus
    }

    return {
      medication: med,
      score,
      breakdown,
      eligible
    };
  }).sort((a, b) => b.score - a.score);

  return { rankings, guidelineDrivers: drivers };
}
