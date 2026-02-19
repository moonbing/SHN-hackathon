import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { 
  InsertCase, 
  InsertSubmission, 
  Case, 
  Step, 
  Submission, 
  Evaluation, 
  PatientProfile,
  MutationResponse
} from "@shared/schema";

export function useGenerateCase() {
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (patientProfile: PatientProfile) => {
      // Use strict schema validation from shared/routes
      const input = api.cases.generate.input.parse({ patientProfile });
      
      const res = await fetch(api.cases.generate.path, {
        method: api.cases.generate.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error('Failed to generate case');
      }

      return api.cases.generate.responses[201].parse(await res.json());
    },
    onError: (error) => {
      toast({
        title: "Error Generating Case",
        description: error.message,
        variant: "destructive"
      });
    }
  });
}

export function useCase(id: number) {
  return useQuery({
    queryKey: [api.cases.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.cases.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      
      if (res.status === 404) return null;
      if (!res.ok) throw new Error('Failed to fetch case');
      
      return api.cases.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

export function useSubmitDecision() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertSubmission) => {
      // Validate with Zod schema from routes
      const input = api.submissions.submit.input.parse(data);

      const res = await fetch(api.submissions.submit.path, {
        method: api.submissions.submit.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        credentials: "include",
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Failed to submit decision');
      }

      return api.submissions.submit.responses[201].parse(await res.json());
    },
    onSuccess: (data) => {
      // Invalidate relevant queries to refresh UI
      queryClient.invalidateQueries({ queryKey: [api.cases.get.path, data.submission.caseId] });
      toast({
        title: "Decision Submitted",
        description: "Expert feedback is now available.",
      });
    },
    onError: (error) => {
      toast({
        title: "Submission Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });
}

export function useMutateCase() {
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (caseId: number) => {
      const url = buildUrl(api.cases.mutate.path, { id: caseId });
      
      const res = await fetch(url, {
        method: api.cases.mutate.method,
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error('Failed to create mutation case');
      }

      return api.cases.mutate.responses[201].parse(await res.json());
    },
    onError: (error) => {
      toast({
        title: "Mutation Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });
}

export function useBenchmark(id: number) {
  return useQuery({
    queryKey: [api.optimizer.getBenchmark.path, id],
    queryFn: async () => {
      const url = buildUrl(api.optimizer.getBenchmark.path, { id });
      const res = await fetch(url, { credentials: "include" });
      
      if (!res.ok) throw new Error('Failed to fetch benchmark data');
      
      return api.optimizer.getBenchmark.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}
