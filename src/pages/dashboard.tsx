import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useGetExams, useGetRankings, useGetClassAnalytics } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trophy, Users, BookOpen, AlertTriangle, ArrowUpRight, ArrowDownRight, Minus, Medal } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function Dashboard() {
  const [selectedExamId, setSelectedExamId] = useState<string>("");
  
  const { data: exams, isLoading: loadingExams } = useGetExams();
  
  // Set default exam if none selected
  if (exams && exams.length > 0 && !selectedExamId) {
    setSelectedExamId(exams[0].id.toString());
  }

  const examIdNum = parseInt(selectedExamId);
  const isExamSelected = !isNaN(examIdNum) && examIdNum > 0;

  const { data: analytics, isLoading: loadingAnalytics } = useGetClassAnalytics(
    { examId: examIdNum }, 
    { query: { enabled: isExamSelected } }
  );

  const { data: rankingsData, isLoading: loadingRankings } = useGetRankings(
    { examId: examIdNum },
    { query: { enabled: isExamSelected } }
  );

  const isLoading = loadingExams || (isExamSelected && (loadingAnalytics || loadingRankings));

  return (
    <AppLayout 
      title="Dashboard & Analytics" 
      description="Overview of class performance and student rankings"
    >
      <div className="flex flex-col gap-6">
        
        {/* Controls */}
        <Card className="bg-card shadow-sm border-border">
          <CardContent className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <BookOpen className="h-5 w-5 text-primary" />
              <span className="font-semibold text-foreground whitespace-nowrap">Select Exam:</span>
            </div>
            <div className="w-full sm:w-[300px]">
              <Select value={selectedExamId} onValueChange={setSelectedExamId}>
                <SelectTrigger className="w-full bg-background h-10">
                  <SelectValue placeholder="Choose an exam" />
                </SelectTrigger>
                <SelectContent>
                  {exams?.map(exam => (
                    <SelectItem key={exam.id} value={exam.id.toString()}>
                      {exam.name} ({exam.academicYear})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {!isExamSelected ? (
          <div className="flex flex-col items-center justify-center p-12 bg-secondary/30 rounded-xl border border-dashed border-border/60">
            <BookOpen className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
            <h3 className="text-lg font-medium text-foreground">No Exam Selected</h3>
            <p className="text-muted-foreground text-sm mt-1">Please select an exam to view analytics.</p>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-secondary/50 rounded-xl" />
            ))}
          </div>
        ) : analytics && rankingsData ? (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            
            {/* Top Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard 
                title="Total Students" 
                value={analytics.totalStudents.toString()} 
                icon={<Users className="h-5 w-5 text-blue-600" />}
                className="bg-blue-50/50 border-blue-100"
              />
              <StatCard 
                title="Class Average" 
                value={`${analytics.classAverage.toFixed(1)}%`} 
                icon={<BookOpen className="h-5 w-5 text-indigo-600" />}
                className="bg-indigo-50/50 border-indigo-100"
              />
              <StatCard 
                title="Total Passed" 
                value={analytics.passCount.toString()} 
                subtext={`${((analytics.passCount / analytics.totalStudents) * 100).toFixed(1)}% pass rate`}
                icon={<Trophy className="h-5 w-5 text-emerald-600" />}
                className="bg-emerald-50/50 border-emerald-100"
              />
              <StatCard 
                title="Total Failed" 
                value={analytics.failCount.toString()} 
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                className="bg-red-50/50 border-red-100"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Topper Card */}
              <div className="lg:col-span-1">
                <Card className="h-full shadow-md bg-gradient-to-br from-primary to-accent text-primary-foreground border-none overflow-hidden relative">
                  <div className="absolute top-0 right-0 p-6 opacity-20 transform translate-x-4 -translate-y-4">
                    <Medal className="h-32 w-32" />
                  </div>
                  <CardHeader className="relative z-10 pb-2">
                    <CardTitle className="text-xl font-display text-primary-foreground/90 flex items-center gap-2">
                      <Trophy className="h-5 w-5 text-yellow-300" /> Class Topper
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="relative z-10 mt-4">
                    {rankingsData.topper ? (
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-3xl font-bold tracking-tight">
                            {rankingsData.topper.student.fullName}
                          </h3>
                          <p className="text-primary-foreground/80 mt-1 font-medium">
                            EMIS: {rankingsData.topper.student.emisNumber}
                          </p>
                        </div>
                        <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm border border-white/20 mt-6">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-primary-foreground/70 text-xs uppercase tracking-wider font-bold mb-1">Total Marks</p>
                              <p className="text-2xl font-bold">{rankingsData.topper.totalMarks} <span className="text-sm font-normal opacity-70">/ {rankingsData.topper.maxMarks}</span></p>
                            </div>
                            <div>
                              <p className="text-primary-foreground/70 text-xs uppercase tracking-wider font-bold mb-1">Percentage</p>
                              <p className="text-2xl font-bold">{rankingsData.topper.percentage.toFixed(1)}%</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="py-8 text-center text-primary-foreground/70">
                        No marks entered yet.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Subject Analytics Chart */}
              <div className="lg:col-span-2">
                <Card className="h-full shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg font-display">Subject Averages</CardTitle>
                    <CardDescription>Average performance across all subjects</CardDescription>
                  </CardHeader>
                  <CardContent className="h-[300px]">
                    {analytics.subjectAnalytics.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.subjectAnalytics} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                          <XAxis 
                            dataKey="subject.name" 
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#6b7280', fontSize: 12 }}
                            dy={10}
                          />
                          <YAxis 
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#6b7280', fontSize: 12 }}
                            domain={[0, 100]}
                          />
                          <RechartsTooltip 
                            cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                          />
                          <Bar 
                            dataKey="average" 
                            name="Average %"
                            radius={[4, 4, 0, 0]}
                            barSize={40}
                          >
                            {analytics.subjectAnalytics.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={`hsl(var(--primary))`} fillOpacity={0.8} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-muted-foreground">
                        No subject data available
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Rankings Table */}
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg font-display">Class Rankings</CardTitle>
                <CardDescription>Full student list sorted by rank</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-xl border overflow-hidden">
                  <Table>
                    <TableHeader className="bg-secondary/50">
                      <TableRow>
                        <TableHead className="w-16 text-center font-bold">Rank</TableHead>
                        <TableHead className="font-bold">Student Name</TableHead>
                        <TableHead className="font-bold">EMIS No.</TableHead>
                        <TableHead className="text-right font-bold">Total</TableHead>
                        <TableHead className="text-right font-bold">%</TableHead>
                        <TableHead className="text-center font-bold">Result</TableHead>
                        <TableHead className="text-right font-bold">Improvement</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rankingsData.rankings.length > 0 ? (
                        rankingsData.rankings.map((ranking) => (
                          <TableRow key={ranking.student.id} className="hover:bg-secondary/20 transition-colors">
                            <TableCell className="text-center font-bold">
                              {ranking.rank === 1 ? (
                                <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100 border-yellow-200">1</Badge>
                              ) : ranking.rank === 2 ? (
                                <Badge className="bg-gray-200 text-gray-800 hover:bg-gray-200 border-gray-300">2</Badge>
                              ) : ranking.rank === 3 ? (
                                <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-200">3</Badge>
                              ) : (
                                <span className="text-muted-foreground">{ranking.rank}</span>
                              )}
                            </TableCell>
                            <TableCell className="font-medium text-foreground">{ranking.student.fullName}</TableCell>
                            <TableCell className="text-muted-foreground">{ranking.student.emisNumber}</TableCell>
                            <TableCell className="text-right font-semibold">{ranking.totalMarks}</TableCell>
                            <TableCell className="text-right">{ranking.percentage.toFixed(2)}%</TableCell>
                            <TableCell className="text-center">
                              <Badge variant={ranking.result === "PASS" ? "default" : "destructive"} 
                                className={ranking.result === "PASS" ? "bg-emerald-500 hover:bg-emerald-600" : ""}
                              >
                                {ranking.result}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <ImprovementBadge value={ranking.improvement} />
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                            No rankings available for this exam. Enter marks to generate rankings.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

          </div>
        ) : null}
      </div>
    </AppLayout>
  );
}

function StatCard({ title, value, subtext, icon, className = "" }: { title: string, value: string, subtext?: string, icon: React.ReactNode, className?: string }) {
  return (
    <Card className={`shadow-sm transition-all hover:shadow-md ${className}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="bg-background/80 p-3 rounded-xl shadow-sm backdrop-blur-sm">
            {icon}
          </div>
        </div>
        <div className="mt-4">
          <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{title}</p>
          <h3 className="text-3xl font-bold font-display mt-1 text-foreground">{value}</h3>
          {subtext && <p className="text-sm text-muted-foreground mt-2">{subtext}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

function ImprovementBadge({ value }: { value?: number | null }) {
  if (value === undefined || value === null) {
    return <span className="text-muted-foreground text-sm">N/A</span>;
  }
  
  if (value > 0) {
    return (
      <div className="flex items-center justify-end text-emerald-600 font-medium">
        <ArrowUpRight className="h-4 w-4 mr-1" />
        +{value}
      </div>
    );
  } else if (value < 0) {
    return (
      <div className="flex items-center justify-end text-red-600 font-medium">
        <ArrowDownRight className="h-4 w-4 mr-1" />
        {value}
      </div>
    );
  } else {
    return (
      <div className="flex items-center justify-end text-yellow-600 font-medium">
        <Minus className="h-4 w-4 mr-1" />
        0
      </div>
    );
  }
}
