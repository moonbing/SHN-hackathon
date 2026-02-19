import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Loader2, ArrowRight } from "lucide-react";
import { InsertSubmission } from "@shared/schema";

const submissionSchema = z.object({
  medicationClass: z.string().min(1, "Please select a medication class"),
  specificDrug: z.string().optional(),
  justification: z.string().min(20, "Please provide a more detailed justification (at least 20 chars)"),
});

type FormData = z.infer<typeof submissionSchema>;

interface DecisionFormProps {
  caseId: number;
  stepNumber: number;
  onSubmit: (data: InsertSubmission) => void;
  isLoading: boolean;
}

export function DecisionForm({ caseId, stepNumber, onSubmit, isLoading }: DecisionFormProps) {
  const form = useForm<FormData>({
    resolver: zodResolver(submissionSchema),
    defaultValues: {
      medicationClass: "",
      specificDrug: "",
      justification: "",
    },
  });

  const handleSubmit = (data: FormData) => {
    onSubmit({
      caseId,
      stepNumber,
      medicationClass: data.medicationClass,
      specificDrug: data.specificDrug,
      justification: data.justification,
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 bg-white p-6 rounded-xl border shadow-sm">
        <h3 className="text-lg font-semibold text-slate-800">Make Your Recommendation</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="medicationClass"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Medication Class</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select class" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Metformin">Metformin</SelectItem>
                    <SelectItem value="SGLT2i">SGLT2i</SelectItem>
                    <SelectItem value="GLP-1 RA">GLP-1 RA</SelectItem>
                    <SelectItem value="DPP-4i">DPP-4i</SelectItem>
                    <SelectItem value="Sulfonylurea">Sulfonylurea (SU)</SelectItem>
                    <SelectItem value="TZD">Thiazolidinedione (TZD)</SelectItem>
                    <SelectItem value="Insulin Basal">Insulin (Basal)</SelectItem>
                    <SelectItem value="Insulin Bolus">Insulin (Bolus)</SelectItem>
                    <SelectItem value="Insulin Premix">Insulin (Premix)</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="specificDrug"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Specific Drug (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Empagliflozin" {...field} />
                </FormControl>
                <FormDescription>
                  Specify the agent if relevant to the mechanism.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="justification"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Clinical Justification</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Why is this the best choice for this patient? Consider comorbidities, cost, and guidelines."
                  className="min-h-[120px] resize-none"
                  {...field} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end">
          <Button 
            type="submit" 
            disabled={isLoading}
            className="w-full md:w-auto px-8"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                Submit Decision
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
