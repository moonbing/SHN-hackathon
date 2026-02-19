import { Evaluation, Submission } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AlertCircle, CheckCircle2, TrendingUp, HelpCircle } from "lucide-react";
import { motion } from "framer-motion";

interface FeedbackCardProps {
  evaluation: Evaluation;
  submission: Submission;
}

export function FeedbackCard({ evaluation, submission }: FeedbackCardProps) {
  // Expert reasoning type safety
  const expertReasoning = evaluation.expertReasoning as any;
  const expertRec = evaluation.expertRecommendation as any;
  const missing = evaluation.missingConsiderations as string[] || [];
  
  // Color coding based on score
  const getScoreColor = (score: number) => {
    if (score >= 80) return "bg-green-500";
    if (score >= 50) return "bg-yellow-500";
    return "bg-red-500";
  };

  const getScoreText = (score: number) => {
    if (score >= 80) return "Excellent Clinical Judgment";
    if (score >= 50) return "Good, with some gaps";
    return "Significant improvement needed";
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="border-l-4 border-l-primary shadow-md overflow-hidden">
        <CardHeader className="bg-slate-50 border-b pb-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-primary" />
                Expert Feedback
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Comparing your decision to guideline-based recommendations.
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-slate-800">
                {evaluation.similarityScore}<span className="text-lg text-muted-foreground">/100</span>
              </div>
              <Badge variant="outline" className="mt-1">
                {getScoreText(evaluation.similarityScore)}
              </Badge>
            </div>
          </div>
          <Progress 
            value={evaluation.similarityScore} 
            className="h-2 mt-4" 
            indicatorClassName={getScoreColor(evaluation.similarityScore)}
          />
        </CardHeader>
        
        <CardContent className="pt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Recommendation Comparison */}
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Your Choice</h4>
                <div className="p-3 bg-slate-100 rounded-lg border text-slate-800 font-medium">
                  {submission.medicationClass} 
                  {submission.specificDrug && <span className="font-normal text-slate-600"> ({submission.specificDrug})</span>}
                </div>
              </div>
              
              <div>
                <h4 className="text-sm font-semibold text-primary uppercase tracking-wider mb-2">Expert Recommendation</h4>
                <div className="p-3 bg-primary/10 rounded-lg border border-primary/20 text-primary-foreground font-medium flex items-center justify-between">
                  <span>
                    {expertRec.class}
                    {expertRec.drug && <span className="font-normal opacity-80"> ({expertRec.drug})</span>}
                  </span>
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Analysis */}
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Clinical Reasoning</h4>
              
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <TrendingUp className="w-5 h-5 text-blue-500 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-800">Guideline Drivers:</span>
                    <p className="text-sm text-slate-600 mt-1">
                      {expertReasoning.guideline_drivers?.join(", ") || "N/A"}
                    </p>
                  </div>
                </div>

                {missing.length > 0 && (
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-500 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-800">Missed Considerations:</span>
                      <ul className="text-sm text-slate-600 mt-1 list-disc list-inside">
                        {missing.map((item: string, idx: number) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
                
                <div className="flex items-start gap-3">
                  <HelpCircle className="w-5 h-5 text-slate-400 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-800">Trade-offs:</span>
                    <p className="text-sm text-slate-600 mt-1">
                      {expertReasoning.tradeoffs?.join(". ") || "None noted."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
