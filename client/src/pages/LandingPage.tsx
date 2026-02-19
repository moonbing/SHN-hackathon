import { useGenerateCase } from "@/hooks/use-cases";
import { PatientForm } from "@/components/PatientForm";
import { useLocation } from "wouter";
import { LayoutDashboard, Activity } from "lucide-react";

export default function LandingPage() {
  const [, setLocation] = useLocation();
  const generateCase = useGenerateCase();

  const handleGenerate = async (data: any) => {
    try {
      const result = await generateCase.mutateAsync(data);
      setLocation(`/case/${result.caseId}`);
    } catch (error) {
      // Error handled in hook toast
      console.error(error);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <div className="text-center mb-10 max-w-2xl">
        <div className="inline-flex items-center justify-center p-3 bg-white rounded-2xl shadow-sm mb-6">
          <Activity className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight">
          Adaptive Clinical Case Simulator
        </h1>
        <p className="text-lg text-slate-600 leading-relaxed">
          Master Type 2 Diabetes pharmacotherapy through AI-generated, guideline-based scenarios. 
          Test your decision-making against optimal strategies.
        </p>
      </div>

      <PatientForm 
        onSubmit={handleGenerate} 
        isLoading={generateCase.isPending} 
      />
      
      <div className="mt-12 text-center text-sm text-muted-foreground flex items-center gap-2">
        <LayoutDashboard className="w-4 h-4" />
        <span>Powered by Clinical Guidelines (ADA / EASD / Diabetes Canada)</span>
      </div>
    </div>
  );
}
