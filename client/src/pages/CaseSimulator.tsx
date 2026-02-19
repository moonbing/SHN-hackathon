import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { useCase, useSubmitDecision } from "@/hooks/use-cases";
import { CaseHistory } from "@/components/CaseHistory";
import { DecisionForm } from "@/components/DecisionForm";
import { FeedbackCard } from "@/components/FeedbackCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight, CheckCircle } from "lucide-react";

export default function CaseSimulator() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const caseId = parseInt(id || "0");
  
  const { data, isLoading, error } = useCase(caseId);
  const submitDecision = useSubmitDecision();
  
  // Local state to track progress
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Sync state with loaded data (find first unsubmitted step)
  useEffect(() => {
    if (data) {
      const submittedCount = data.submissions.length;
      setCurrentStepIndex(submittedCount);
    }
  }, [data]);

  if (isLoading) return <LoadingState />;
  if (error || !data) return <ErrorState />;

  const currentStep = data.steps[currentStepIndex];
  const isFinished = currentStepIndex >= data.steps.length;

  if (isFinished) {
    // Redirect or show completion state immediately if loaded and finished
    return (
      <div className="container max-w-4xl py-12 text-center space-y-6">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
        <h1 className="text-3xl font-bold">Case Completed</h1>
        <p className="text-muted-foreground text-lg">
          You have completed all steps for this patient case.
        </p>
        <Button onClick={() => setLocation(`/case/${caseId}/benchmark`)} size="lg">
          View Benchmark & Analysis
        </Button>
      </div>
    );
  }

  // Check if we have feedback for the *current* step view
  // (This happens if we just submitted but haven't clicked 'Next' yet)
  const currentSubmission = data.submissions.find(
    s => s.stepNumber === currentStep.stepNumber
  );
  const currentEvaluation = data.evaluations.find(
    e => e.submissionId === currentSubmission?.id
  );
  
  const hasFeedback = !!currentEvaluation;

  const handleNextStep = () => {
    if (currentStepIndex < data.steps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
    } else {
      setLocation(`/case/${caseId}/benchmark`);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-4rem)]">
      {/* Left Panel: History */}
      <div className="lg:col-span-4 border-r overflow-hidden h-full">
        <CaseHistory steps={data.steps} currentStepIndex={currentStepIndex} />
      </div>

      {/* Right Panel: Active Step */}
      <div className="lg:col-span-8 overflow-y-auto p-6 bg-slate-50/50">
        <div className="max-w-3xl mx-auto space-y-8">
          
          {/* Step Header */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-slate-900">{currentStep.title}</h1>
              <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                Step {currentStep.stepNumber} of {data.steps.length}
              </span>
            </div>
            <div className="prose prose-slate max-w-none bg-white p-6 rounded-xl border shadow-sm">
              <p className="text-lg leading-relaxed text-slate-700">{currentStep.content}</p>
            </div>
          </div>

          {/* Interaction Area */}
          <div className="space-y-6 pb-20">
            {!hasFeedback ? (
              <DecisionForm
                caseId={caseId}
                stepNumber={currentStep.stepNumber}
                onSubmit={submitDecision.mutate}
                isLoading={submitDecision.isPending}
              />
            ) : (
              <div className="space-y-6 animate-in-fade">
                <FeedbackCard 
                  evaluation={currentEvaluation} 
                  submission={currentSubmission!} 
                />
                
                <div className="flex justify-end pt-4">
                  <Button onClick={handleNextStep} size="lg" className="px-8 shadow-lg shadow-primary/20">
                    Next Step <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="container py-10 space-y-8">
      <Skeleton className="h-12 w-1/3" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Skeleton className="h-[500px] w-full" />
        <Skeleton className="h-[500px] w-full lg:col-span-2" />
      </div>
    </div>
  );
}

function ErrorState() {
  return (
    <div className="flex items-center justify-center h-[50vh]">
      <div className="text-center space-y-4">
        <h2 className="text-xl font-bold">Failed to load case</h2>
        <Button variant="outline" onClick={() => window.location.reload()}>Retry</Button>
      </div>
    </div>
  );
}
