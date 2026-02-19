import { useParams, useLocation } from "wouter";
import { useBenchmark, useMutateCase } from "@/hooks/use-cases";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, RefreshCw, BarChart2, Lightbulb } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function BenchmarkDashboard() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const caseId = parseInt(id || "0");
  
  const { data, isLoading } = useBenchmark(caseId);
  const mutateCase = useMutateCase();

  const handleMutation = async () => {
    try {
      const result = await mutateCase.mutateAsync(caseId);
      setLocation(`/case/${result.newCaseId}`);
    } catch (error) {
      console.error(error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground">Calculating benchmark analysis...</p>
      </div>
    );
  }

  if (!data) return <div>Error loading benchmark</div>;

  // Prepare chart data (top 5 options)
  const chartData = data.rankings
    .sort((a: any, b: any) => b.score - a.score)
    .slice(0, 5);

  return (
    <div className="container max-w-6xl py-10 space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Performance Benchmark</h1>
          <p className="text-lg text-slate-600">See how the optimizer ranked available therapies.</p>
        </div>
        <Button 
          size="lg" 
          onClick={handleMutation} 
          disabled={mutateCase.isPending}
          className="shadow-lg shadow-primary/20"
        >
          {mutateCase.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          Start Mutation Phase
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart */}
        <Card className="lg:col-span-2 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-primary" />
              Optimizer Rankings
            </CardTitle>
            <CardDescription>
              Scores based on efficacy, safety, cost, and comorbidity impact (0-100).
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 40 }}>
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis dataKey="class" type="category" width={100} tick={{ fill: '#475569', fontSize: 12 }} />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={32}>
                  {chartData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#0d9488' : '#cbd5e1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Drivers Panel */}
        <Card className="shadow-md h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-500" />
              Key Drivers
            </CardTitle>
            <CardDescription>
              Factors influencing the optimal choice
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {data.guidelineDrivers.map((driver: string, idx: number) => (
                <li key={idx} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg text-sm">
                  <span className="flex-shrink-0 w-6 h-6 bg-white rounded-full flex items-center justify-center border text-xs font-bold text-slate-500">
                    {idx + 1}
                  </span>
                  <span className="text-slate-700">{driver}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analysis Tabs */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Detailed Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="top">
            <TabsList>
              <TabsTrigger value="top">Top Recommendations</TabsTrigger>
              <TabsTrigger value="ineligible">Contraindicated</TabsTrigger>
            </TabsList>
            <TabsContent value="top" className="space-y-4 pt-4">
              {chartData.map((item: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50 transition-colors">
                  <div>
                    <div className="font-semibold text-lg text-slate-800">{item.class}</div>
                    <div className="text-sm text-muted-foreground">{item.notes || "Standard of care for this profile."}</div>
                  </div>
                  <div className="text-xl font-bold text-primary">{item.score}</div>
                </div>
              ))}
            </TabsContent>
            <TabsContent value="ineligible" className="pt-4">
              <p className="text-muted-foreground italic">
                Displaying therapies filtered out due to safety or contraindications...
              </p>
              {/* Could filter invalid items from full list here */}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
