import { z } from 'zod';
import { 
  insertCaseSchema, 
  insertSubmissionSchema, 
  cases, 
  steps, 
  submissions, 
  evaluations 
} from './schema';

// === SHARED ERROR SCHEMAS ===
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

// === API CONTRACT ===
export const api = {
  cases: {
    generate: {
      method: 'POST' as const,
      path: '/api/cases/generate' as const,
      input: z.object({
        patientProfile: z.object({
          age: z.coerce.number(),
          sex: z.string(),
          bmi: z.coerce.number(),
          a1c: z.coerce.number(),
          egfr: z.coerce.number(),
          ascvd: z.boolean(),
          heartFailure: z.boolean(),
          ckd: z.boolean(),
          hypoRisk: z.boolean(),
          costConstraint: z.enum(['low', 'medium', 'high']),
          currentMeds: z.boolean(),
        })
      }),
      responses: {
        201: z.object({
          caseId: z.number(),
          steps: z.array(z.custom<typeof steps.$inferSelect>()),
          initialStep: z.custom<typeof steps.$inferSelect>()
        }),
        400: errorSchemas.validation,
        500: errorSchemas.internal,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/cases/:id' as const,
      responses: {
        200: z.object({
          case: z.custom<typeof cases.$inferSelect>(),
          steps: z.array(z.custom<typeof steps.$inferSelect>()),
          submissions: z.array(z.custom<typeof submissions.$inferSelect>()),
          evaluations: z.array(z.custom<typeof evaluations.$inferSelect>()),
        }),
        404: errorSchemas.notFound,
      },
    },
    mutate: {
      method: 'POST' as const,
      path: '/api/cases/:id/mutate' as const,
      responses: {
        201: z.object({
          originalCaseId: z.number(),
          newCaseId: z.number(),
          mutationDescription: z.string(),
        }),
        404: errorSchemas.notFound,
        500: errorSchemas.internal,
      },
    }
  },
  submissions: {
    submit: {
      method: 'POST' as const,
      path: '/api/submissions' as const,
      input: z.object({
        caseId: z.number(),
        stepNumber: z.number(),
        medicationClass: z.string(),
        specificDrug: z.string().optional(),
        justification: z.string().min(20, "Justification must be at least 20 characters"),
      }),
      responses: {
        201: z.object({
          submission: z.custom<typeof submissions.$inferSelect>(),
          evaluation: z.custom<typeof evaluations.$inferSelect>(),
        }),
        400: errorSchemas.validation,
        500: errorSchemas.internal,
      },
    }
  },
  optimizer: {
    getBenchmark: {
      method: 'GET' as const,
      path: '/api/cases/:id/benchmark' as const,
      responses: {
        200: z.object({
          rankings: z.array(z.object({
            class: z.string(),
            score: z.number(),
            breakdown: z.object({
                cv: z.number(),
                hf: z.number(),
                renal: z.number(),
                weight: z.number(),
                hypo: z.number(),
                cost: z.number(),
            }),
            notes: z.string().optional(),
            eligible: z.boolean()
          })),
          guidelineDrivers: z.array(z.string()),
        }),
        404: errorSchemas.notFound,
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
