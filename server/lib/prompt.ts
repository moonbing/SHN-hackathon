import { type PatientProfile } from "@shared/schema";

export function generateCasePrompt(profile: PatientProfile, isMutation: boolean = false) {
  return `
    You are an expert endocrinologist and medical educator. 
    Create a realistic, 4-step sequential clinical case for a Type 2 Diabetes patient simulator.
    
    PATIENT PROFILE:
    - Age: ${profile.age}
    - Sex: ${profile.sex}
    - BMI: ${profile.bmi}
    - A1C: ${profile.a1c}%
    - eGFR: ${profile.egfr}
    - ASCVD: ${profile.ascvd ? 'Yes' : 'No'}
    - Heart Failure: ${profile.heartFailure ? 'Yes' : 'No'}
    - CKD: ${profile.ckd ? 'Yes' : 'No'}
    - Hypo Risk: ${profile.hypoRisk ? 'High' : 'Low'}
    - Cost Constraint: ${profile.costConstraint}
    - Current Meds: ${profile.currentMeds ? 'Metformin' : 'None'}

    ${isMutation ? 'NOTE: This is a MUTATION of a previous case. The clinical picture has shifted dramatically based on the parameters above.' : ''}

    GUIDELINES TO FOLLOW (ADA 2026 / Canada 2024 / AACE 2023):
    - Prioritize SGLT2i/GLP-1 RA for ASCVD/HF/CKD regardless of A1C.
    - Consider cost and access.
    - Avoid hypoglycemia in high-risk patients.
    - Support weight loss in obesity.

    OUTPUT FORMAT:
    Return a STRICT JSON object with this structure:
    {
      "case_id": "string_uuid",
      "steps": [
        { "step": 1, "title": "Initial Presentation", "content": "..." },
        { "step": 2, "title": "Lab Results & History", "content": "..." },
        { "step": 3, "title": "Patient Preferences & Social History", "content": "..." },
        { "step": 4, "title": "Complication or New Symptom", "content": "..." }
      ],
      "hidden_truth": {
        "key_guideline_drivers": ["string", "string"],
        "intended_learning_objectives": ["string", "string"]
      }
    }

    STEP REQUIREMENTS:
    - Concise Content: Use bullet points for clinical data (vitals, labs, meds).
    - Patient Visual: Include a "patient_visual" field with a descriptive 1-2 sentence prompt for a visual representation (e.g., "A 55-year-old male sitting in a clinical exam room, appearing slightly overweight but stable").
    - Step 1: Basic HPI, vitals (bulleted).
    - Step 2: Labs (lipid, metabolic), confirming the comorbidities in the profile (bulleted).
    - Step 3: Lifestyle, diet, cost issues, or side effect history (bulleted).
    - Step 4: A twist or urging factor (e.g. foot ulcer, angina, blurry vision) that solidifies the treatment need.
    - MAKE IT REALISTIC. Do not be overly obvious.
    - Ensure the "correct" answer evolves or solidifies as steps progress.

    OUTPUT FORMAT:
    Return a STRICT JSON object with this structure:
    {
      "case_id": "string_uuid",
      "steps": [
        { "step": 1, "title": "Initial Presentation", "content": "Concise bulleted clinical data...", "patient_visual": "Visual description..." },
        ...
      ],
      "hidden_truth": { ... }
    }
  `;
}

export function evaluateStepPrompt(
  profile: PatientProfile, 
  stepNumber: number, 
  caseContext: string, 
  userChoice: { class: string; drug?: string; justification: string }
) {
  return `
    You are an expert clinical evaluator.
    Evaluate the student's pharmacologic decision for Step ${stepNumber} of a T2DM case.

    PATIENT PROFILE:
    ${JSON.stringify(profile)}

    CASE CONTEXT SO FAR:
    ${caseContext}

    STUDENT DECISION:
    - Class: ${userChoice.class}
    - Drug: ${userChoice.drug || "None"}
    - Justification: ${userChoice.justification}

    TASK:
    1. Determine the optimal Expert Recommendation based on ADA 2026/Canada 2024 guidelines.
    2. Score the student's alignment with expert reasoning (0-100).
       - 100: Perfect alignment with guideline drivers (even if drug choice differs slightly but logic holds).
       - 80-90: Good choice, minor gaps in reasoning.
       - 50-70: Suboptimal choice or missed major comorbidity driver (e.g. missed HF indication).
       - <50: Dangerous or completely contraindicated choice (e.g. TZD in HF, or ignore high cost).
    3. Explain WHY.

    OUTPUT FORMAT:
    Return STRICT JSON:
    {
      "expert_recommendation": { "class": "string", "drug": "string|null" },
      "expert_reasoning": {
        "guideline_drivers": ["string"],
        "patient_specific_factors": ["string"],
        "contraindications_or_cautions": ["string"],
        "tradeoffs": ["string"]
      },
      "similarity_score": number,
      "missing_considerations": ["string"],
      "incorrect_reasoning": ["string"],
      "mind_changers": ["string"] 
    }
  `;
}

export function mutateCasePrompt(originalProfile: PatientProfile) {
  return `
    Generate a SINGLE significant clinical mutation for this T2DM patient profile to create a "Transfer Test".
    The mutation must change the optimal treatment pathway.

    ORIGINAL PROFILE:
    ${JSON.stringify(originalProfile)}

    EXAMPLES OF MUTATIONS:
    - eGFR drops from 60 to 25 (Contraindicates Metformin/some SGLT2i, requires dose adj).
    - New diagnosis of Heart Failure (Mandates SGLT2i).
    - Insurance loss / Financial hardship (Mandates generic/low cost).
    - Recurrent severe hypoglycemia (Mandates avoidance of SU/Insulin).
    - Pancreatitis history (Avoid GLP-1/DPP-4).

    OUTPUT FORMAT:
    Return STRICT JSON:
    {
      "mutation_description": "string (e.g. 'Patient develops HFrEF')",
      "new_profile_deltas": { 
         // Only include fields that changed
         "egfr": number,
         "heartFailure": boolean,
         "costConstraint": "string",
         ...
      }
    }
  `;
}
