import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const cases = pgTable("cases", {
  id: serial("id").primaryKey(),
  caseId: text("case_id").notNull(), // External or UUID
  title: text("title").notNull(),
  patientProfile: jsonb("patient_profile").notNull(), // { age, sex, bmi, a1c, etc. }
  hiddenTruth: jsonb("hidden_truth").notNull(), // { key_guideline_drivers, intended_learning_objectives }
  isMutation: boolean("is_mutation").default(false),
  originalCaseId: integer("original_case_id"), // Linked parent case
  createdAt: timestamp("created_at").defaultNow(),
});

export const steps = pgTable("steps", {
  id: serial("id").primaryKey(),
  caseId: integer("case_id").notNull(),
  stepNumber: integer("step_number").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  patientVisual: text("patient_visual"), // New field
  createdAt: timestamp("created_at").defaultNow(),
});

export const submissions = pgTable("submissions", {
  id: serial("id").primaryKey(),
  caseId: integer("case_id").notNull(),
  stepNumber: integer("step_number").notNull(),
  medicationClass: text("medication_class").notNull(),
  specificDrug: text("specific_drug"),
  justification: text("justification").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const evaluations = pgTable("evaluations", {
  id: serial("id").primaryKey(),
  submissionId: integer("submission_id").notNull(),
  expertRecommendation: jsonb("expert_recommendation").notNull(), // { class, drug }
  expertReasoning: jsonb("expert_reasoning").notNull(), // { guideline_drivers, patient_specific_factors, ... }
  similarityScore: integer("similarity_score").notNull(),
  missingConsiderations: jsonb("missing_considerations").$type<string[]>(),
  incorrectReasoning: jsonb("incorrect_reasoning").$type<string[]>(),
  mindChangers: jsonb("mind_changers").$type<string[]>(),
  createdAt: timestamp("created_at").defaultNow(),
});

// === SCHEMAS ===

export const insertCaseSchema = createInsertSchema(cases).omit({ id: true, createdAt: true });
export const insertStepSchema = createInsertSchema(steps).omit({ id: true, createdAt: true });
export const insertSubmissionSchema = createInsertSchema(submissions).omit({ id: true, createdAt: true });
export const insertEvaluationSchema = createInsertSchema(evaluations).omit({ id: true, createdAt: true });

// === EXPLICIT TYPES ===

export type Case = typeof cases.$inferSelect;
export type Step = typeof steps.$inferSelect;
export type Submission = typeof submissions.$inferSelect;
export type Evaluation = typeof evaluations.$inferSelect;

export type InsertCase = z.infer<typeof insertCaseSchema>;
export type InsertStep = z.infer<typeof insertStepSchema>;
export type InsertSubmission = z.infer<typeof insertSubmissionSchema>;
export type InsertEvaluation = z.infer<typeof insertEvaluationSchema>;

// Complex JSON Types
export interface PatientProfile {
  age: number;
  sex: string;
  bmi: number;
  a1c: number;
  egfr: number;
  ascvd: boolean;
  heartFailure: boolean;
  ckd: boolean;
  hypoRisk: boolean;
  costConstraint: 'low' | 'medium' | 'high';
  currentMeds: boolean; // metformin yes/no
}

export interface HiddenTruth {
  key_guideline_drivers: string[];
  intended_learning_objectives: string[];
}

export interface ExpertRecommendation {
  class: string;
  drug: string | null;
}

export interface ExpertReasoning {
  guideline_drivers: string[];
  patient_specific_factors: string[];
  contraindications_or_cautions: string[];
  tradeoffs: string[];
}

export interface MutationResponse {
  mutation_description: string;
  updated_steps: {
    step: number;
    title: string;
    content: string;
  }[];
}

// Request Types
export interface GenerateCaseRequest {
  patientProfile: PatientProfile;
}

export interface EvaluateStepRequest {
  caseId: number;
  stepNumber: number;
  medicationClass: string;
  specificDrug?: string;
  justification: string;
}

export interface MutateCaseRequest {
  caseId: number;
}
