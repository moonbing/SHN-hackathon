import { type Express, type Request, type Response } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { openai } from "./replit_integrations/image/client"; // Reuse OpenAI client
import { generateCasePrompt, evaluateStepPrompt, mutateCasePrompt } from "./lib/prompt";
import { optimizeMedications } from "./lib/optimizer";
import { type PatientProfile, type Step } from "@shared/schema";

async function callLLM(prompt: string, model: string = "gpt-5.1") {
  const response = await openai.chat.completions.create({
    model: model,
    messages: [
      { role: "system", content: "You are a specialized medical simulation engine. Output strictly valid JSON." },
      { role: "user", content: prompt }
    ],
    response_format: { type: "json_object" }
  });
  
  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from LLM");
  return JSON.parse(content);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // === GENERATE CASE ===
  app.post(api.cases.generate.path, async (req, res) => {
    try {
      const { patientProfile } = api.cases.generate.input.parse(req.body);
      
      const llmResponse = await callLLM(generateCasePrompt(patientProfile));
      
      // Save Case
      const newCase = await storage.createCase({
        caseId: llmResponse.case_id || crypto.randomUUID(),
        title: "Generated Clinical Case",
        patientProfile: patientProfile,
        hiddenTruth: llmResponse.hidden_truth,
        isMutation: false,
      });

      // Save Steps
      const stepsToSave = llmResponse.steps.map((s: any) => ({
        caseId: newCase.id,
        stepNumber: s.step,
        title: s.title,
        content: s.content,
        patientVisual: s.patient_visual,
      }));

      const savedSteps: Step[] = [];
      for (const s of stepsToSave) {
        savedSteps.push(await storage.createStep(s));
      }

      res.status(201).json({
        caseId: newCase.id,
        steps: savedSteps,
        initialStep: savedSteps.find(s => s.stepNumber === 1)
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Failed to generate case" });
    }
  });

  // === GET CASE ===
  app.get(api.cases.get.path, async (req, res) => {
    try {
      const caseId = parseInt(req.params.id);
      const c = await storage.getCase(caseId);
      if (!c) return res.status(404).json({ message: "Case not found" });

      const steps = await storage.getStepsByCaseId(caseId);
      const submissions = await storage.getSubmissionsByCaseId(caseId);
      const evaluations = await storage.getEvaluationsByCaseId(caseId);

      res.json({
        case: c,
        steps,
        submissions,
        evaluations
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Failed to fetch case" });
    }
  });

  // === SUBMIT DECISION & EVALUATE ===
  app.post(api.submissions.submit.path, async (req, res) => {
    try {
      const input = api.submissions.submit.input.parse(req.body);
      
      // 1. Save Submission
      const submission = await storage.createSubmission({
        caseId: input.caseId,
        stepNumber: input.stepNumber,
        medicationClass: input.medicationClass,
        specificDrug: input.specificDrug,
        justification: input.justification
      });

      // 2. Fetch Context
      const c = await storage.getCase(input.caseId);
      if (!c) throw new Error("Case not found");
      const steps = await storage.getStepsByCaseId(input.caseId);
      const currentStep = steps.find(s => s.stepNumber === input.stepNumber);
      
      // Construct context from revealed steps (1 to current)
      const revealedContext = steps
        .filter(s => s.stepNumber <= input.stepNumber)
        .map(s => `Step ${s.stepNumber}: ${s.title}\n${s.content}`)
        .join("\n\n");

      // 3. Evaluate via LLM
      const evalResponse = await callLLM(evaluateStepPrompt(
        c.patientProfile as PatientProfile,
        input.stepNumber,
        revealedContext,
        { 
          class: input.medicationClass, 
          drug: input.specificDrug || undefined, 
          justification: input.justification 
        }
      ));

      // 4. Save Evaluation
      const evaluation = await storage.createEvaluation({
        submissionId: submission.id,
        expertRecommendation: evalResponse.expert_recommendation,
        expertReasoning: evalResponse.expert_reasoning,
        similarityScore: evalResponse.similarity_score,
        missingConsiderations: evalResponse.missing_considerations,
        incorrectReasoning: evalResponse.incorrect_reasoning,
        mindChangers: evalResponse.mind_changers
      });

      res.status(201).json({ submission, evaluation });

    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Failed to evaluate submission" });
    }
  });

  // === OPTIMIZER BENCHMARK ===
  app.get(api.optimizer.getBenchmark.path, async (req, res) => {
    try {
      const caseId = parseInt(req.params.id);
      const c = await storage.getCase(caseId);
      if (!c) return res.status(404).json({ message: "Case not found" });

      const result = optimizeMedications(c.patientProfile as PatientProfile);

      res.json({
        rankings: result.rankings.map(r => ({
            class: r.medication.name,
            score: r.score,
            breakdown: r.breakdown,
            eligible: r.eligible,
            notes: r.ineligibilityReason
        })),
        guidelineDrivers: result.guidelineDrivers
      });

    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Failed to run optimizer" });
    }
  });

  // === MUTATE CASE ===
  app.post(api.cases.mutate.path, async (req, res) => {
    try {
      const caseId = parseInt(req.params.id);
      const originalCase = await storage.getCase(caseId);
      if (!originalCase) return res.status(404).json({ message: "Case not found" });

      // 1. Generate Mutation
      const mutationResponse = await callLLM(mutateCasePrompt(originalCase.patientProfile as PatientProfile));
      
      const newProfile = {
        ...(originalCase.patientProfile as PatientProfile),
        ...mutationResponse.new_profile_deltas
      };

      // 2. Generate Full New Case based on new profile
      const newCaseResponse = await callLLM(generateCasePrompt(newProfile, true));

      // 3. Save New Case
      const newCase = await storage.createCase({
        caseId: newCaseResponse.case_id || crypto.randomUUID(),
        title: `Mutation: ${mutationResponse.mutation_description}`,
        patientProfile: newProfile,
        hiddenTruth: newCaseResponse.hidden_truth,
        isMutation: true,
        originalCaseId: originalCase.id
      });

      // 4. Save Steps
      const stepsToSave = newCaseResponse.steps.map((s: any) => ({
        caseId: newCase.id,
        stepNumber: s.step,
        title: s.title,
        content: s.content,
      }));

      for (const s of stepsToSave) {
        await storage.createStep(s);
      }

      res.status(201).json({
        originalCaseId: originalCase.id,
        newCaseId: newCase.id,
        mutationDescription: mutationResponse.mutation_description
      });

    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Failed to mutate case" });
    }
  });

  return httpServer;
}
