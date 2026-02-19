import { db } from "./db";
import { 
  cases, steps, submissions, evaluations,
  type Case, type InsertCase,
  type Step, type InsertStep,
  type Submission, type InsertSubmission,
  type Evaluation, type InsertEvaluation,
  type ExpertRecommendation, type ExpertReasoning
} from "@shared/schema";
import { eq, and } from "drizzle-orm";

export interface IStorage {
  // Cases
  createCase(c: InsertCase): Promise<Case>;
  getCase(id: number): Promise<Case | undefined>;
  getCaseByExternalId(caseId: string): Promise<Case | undefined>;
  
  // Steps
  createStep(step: InsertStep): Promise<Step>;
  getStepsByCaseId(caseId: number): Promise<Step[]>;
  getStep(caseId: number, stepNumber: number): Promise<Step | undefined>;

  // Submissions
  createSubmission(sub: InsertSubmission): Promise<Submission>;
  getSubmissionsByCaseId(caseId: number): Promise<Submission[]>;
  getSubmission(caseId: number, stepNumber: number): Promise<Submission | undefined>;

  // Evaluations
  createEvaluation(evalData: InsertEvaluation): Promise<Evaluation>;
  getEvaluation(submissionId: number): Promise<Evaluation | undefined>;
  getEvaluationsByCaseId(caseId: number): Promise<Evaluation[]>;
}

export class DatabaseStorage implements IStorage {
  async createCase(c: InsertCase): Promise<Case> {
    const [newCase] = await db.insert(cases).values(c).returning();
    return newCase;
  }

  async getCase(id: number): Promise<Case | undefined> {
    const [c] = await db.select().from(cases).where(eq(cases.id, id));
    return c;
  }

  async getCaseByExternalId(caseId: string): Promise<Case | undefined> {
    const [c] = await db.select().from(cases).where(eq(cases.caseId, caseId));
    return c;
  }

  async createStep(step: InsertStep): Promise<Step> {
    const [newStep] = await db.insert(steps).values(step).returning();
    return newStep;
  }

  async getStepsByCaseId(caseId: number): Promise<Step[]> {
    return db.select().from(steps).where(eq(steps.caseId, caseId)).orderBy(steps.stepNumber);
  }

  async getStep(caseId: number, stepNumber: number): Promise<Step | undefined> {
    const [step] = await db
      .select()
      .from(steps)
      .where(and(eq(steps.caseId, caseId), eq(steps.stepNumber, stepNumber)));
    return step;
  }

  async createSubmission(sub: InsertSubmission): Promise<Submission> {
    const [newSub] = await db.insert(submissions).values(sub).returning();
    return newSub;
  }

  async getSubmissionsByCaseId(caseId: number): Promise<Submission[]> {
    return db.select().from(submissions).where(eq(submissions.caseId, caseId)).orderBy(submissions.stepNumber);
  }

  async getSubmission(caseId: number, stepNumber: number): Promise<Submission | undefined> {
    const [sub] = await db
      .select()
      .from(submissions)
      .where(and(eq(submissions.caseId, caseId), eq(submissions.stepNumber, stepNumber)));
    return sub;
  }

  async createEvaluation(evalData: InsertEvaluation): Promise<Evaluation> {
    const [newEval] = await db.insert(evaluations).values(evalData).returning();
    return newEval;
  }

  async getEvaluation(submissionId: number): Promise<Evaluation | undefined> {
    const [evalData] = await db.select().from(evaluations).where(eq(evaluations.submissionId, submissionId));
    return evalData;
  }

  async getEvaluationsByCaseId(caseId: number): Promise<Evaluation[]> {
    // This requires a join or two queries. Two queries is simpler for now.
    // Get all submissions for case, then get evaluations for those submissions.
    const subs = await this.getSubmissionsByCaseId(caseId);
    if (subs.length === 0) return [];
    
    // In a real app we'd do a proper join or "IN" query.
    // Drizzle's `inArray` can work here.
    const subIds = subs.map(s => s.id);
    // @ts-ignore - 'inArray' import needed if we want to do it that way, but let's just iterate for MVP or use simple loop
    // Actually, let's keep it simple:
    const evals: Evaluation[] = [];
    for (const sub of subs) {
       const e = await this.getEvaluation(sub.id);
       if (e) evals.push(e);
    }
    return evals;
  }
}

export const storage = new DatabaseStorage();
