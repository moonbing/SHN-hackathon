import { Step } from "@shared/schema";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText } from "lucide-react";

interface CaseHistoryProps {
  steps: Step[];
  currentStepIndex: number;
}

export function CaseHistory({ steps, currentStepIndex }: CaseHistoryProps) {
  // We only show steps that have been revealed (index <= currentStepIndex)
  const revealedSteps = steps.filter((_, idx) => idx <= currentStepIndex);

  return (
    <div className="h-full flex flex-col bg-slate-50 border-r">
      <div className="p-4 border-b bg-white">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          Patient History
        </h2>
      </div>
      <ScrollArea className="flex-1 p-4">
        <Accordion type="single" collapsible className="w-full space-y-2" defaultValue={`step-${currentStepIndex}`}>
          {revealedSteps.map((step, idx) => (
            <AccordionItem 
              key={step.id} 
              value={`step-${idx}`}
              className="bg-white border rounded-lg shadow-sm px-2"
            >
              <AccordionTrigger className="hover:no-underline py-3">
                <div className="flex flex-col items-start text-left">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Step {step.stepNumber}
                  </span>
                  <span className="font-medium text-slate-800">{step.title}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="text-slate-600 leading-relaxed pb-4">
                {step.content}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </ScrollArea>
    </div>
  );
}
