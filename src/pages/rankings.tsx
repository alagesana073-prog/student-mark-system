import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trophy, ArrowUpRight, ArrowDownRight, Minus, Users, BookOpen, TrendingUp } from "lucide-react";

interface Exam { id: number; name: string; academicYear: string; }
interface Student { id: number; fullName: string; emisNumber: string; }
interface Subject { id: number; name: string; maxMarks: number; }

interface StudentRanking {
  rank: number;
  student: Student;
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  result: "PASS" | "FAIL";
  improvement: number | null;
}

interface SubjectAnalytics {
  subject: Subject;
  highest: number;
  lowest: number;
  average: number;
  passCount: number;
  failCount: number;
}

export default function RankingsPage() {
  const [selectedExamId, setSelectedExamId] = useState<string>("");

  const { data: exams } = useQuery<Exam[]>({ queryKey: ["exams"], queryFn: () => api("/exams") });

  if (exams && exams.length > 0 && !selectedExamId) {
    setSelectedExamId(exams[0].id.toString());
  }

  const examIdNum = selectedExamId ? parseInt(selectedExamId) : 0;
  const enabled = examIdNum > 0;

  const { data: rankingsData, isLoading: loadingRankings } = useQuery<{ exam: Exam; rankings: StudentRanking[]; topper: StudentRanking | null }>(
    { queryKey: ["rankings", examIdNum], queryFn: () => api(`/analytics/rankings?examId=${examIdNum}`), enabled }
  );

  const { data: analytics, isLoading: loadingAnalytics } = useQuery<{
    exam: Exam; totalStudents: number; classAverage: number; passCount: number; failCount: number; subjectAnalytics: SubjectAnalytics[]
  }>({ queryKey: ["class-analytics", examIdNum], queryFn: () => api(`/analytics/class?examId=${examIdNum}`), enabled });

  function ImprovementBadge({ value }: { value: number | null }) {
    if (value === null) return <span className="text-muted-foreground text-sm">N/A</span>;
    if (value > 0) return <span className="inline-flex items-center gap-1 text-green-600 text-sm font-medium"><ArrowUpRight className="h-3 w-3" />+{value}</span>;
    if (value < 0) return <span className="inline-flex items-center gap-1 text-red-600 text-sm font-medium"><ArrowDownRight className="h-3 w-3" />{value}</span>;
    return <span className="inline-flex items-center gap-1 text-yellow-600 text-sm font-medium"><Minus className="h-3 w-3" />0</span>;
  }

  return (
    <AppLayout title="Rankings & Analytics" description="Class performance overview and student rankings">
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Rankings & Analytics</h1>
          <p className="text-muted-foreground">Class performance overview and student rankings</p>
        </div>
        <div className="w-56">
          <Select value={selectedExamId} onValueChange={setSelectedExamId}>
            <SelectTrigger>
              <SelectValue placeholder="Select exam..." />
            </SelectTrigger>
            <SelectContent>
              {exams?.map((e) => (
                <SelectItem key={e.id} value={e.id.toString()}>
                  {e.name} ({e.academicYear})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {!enabled ? (
        <Card>
          <CardContent className="flex items-center justify-center h-32 text-muted-foreground">
            <p>Select an exam to view rankings</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Topper Card */}
          {rankingsData?.topper && (
            <Card className="border-yellow-400 dark:border-yellow-600 bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-950/30 dark:to-orange-950/30">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="h-14 w-14 rounded-full bg-yellow-400 flex items-center justify-center">
                  <Trophy className="h-7 w-7 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-yellow-700 dark:text-yellow-300">Class Topper</p>
                  <p className="text-xl font-bold text-foreground">{rankingsData.topper.student.fullName}</p>
                  <p className="text-sm text-muted-foreground">{rankingsData.topper.totalMarks}/{rankingsData.topper.maxMarks} marks &bull; {rankingsData.topper.percentage.toFixed(1)}%</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Class Stats */}
          {analytics && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <Users className="h-8 w-8 text-primary" />
                  <div>
                    <p className="text-2xl font-bold">{analytics.totalStudents}</p>
                    <p className="text-xs text-muted-foreground">Total Students</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <TrendingUp className="h-8 w-8 text-blue-500" />
                  <div>
                    <p className="text-2xl font-bold">{analytics.classAverage.toFixed(1)}%</p>
                    <p className="text-xs text-muted-foreground">Class Average</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
                    <span className="text-green-600 font-bold text-sm">{analytics.passCount}</span>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-green-600">{analytics.passCount}</p>
                    <p className="text-xs text-muted-foreground">Passed</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center">
                    <span className="text-red-600 font-bold text-sm">{analytics.failCount}</span>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-red-600">{analytics.failCount}</p>
                    <p className="text-xs text-muted-foreground">Failed</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Rankings Table */}
          <Card>
            <CardHeader>
              <CardTitle>Rank List</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingRankings ? (
                <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
              ) : (
                <div className="overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-16">Rank</TableHead>
                        <TableHead>Student Name</TableHead>
                        <TableHead>EMIS</TableHead>
                        <TableHead>Total Marks</TableHead>
                        <TableHead>Percentage</TableHead>
                        <TableHead>Improvement</TableHead>
                        <TableHead>Result</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rankingsData?.rankings.map((r) => (
                        <TableRow key={r.student.id}>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              {r.rank === 1 && <Trophy className="h-4 w-4 text-yellow-500" />}
                              {r.rank === 2 && <Trophy className="h-4 w-4 text-gray-400" />}
                              {r.rank === 3 && <Trophy className="h-4 w-4 text-amber-600" />}
                              <span className="font-medium">#{r.rank}</span>
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">{r.student.fullName}</TableCell>
                          <TableCell className="text-muted-foreground text-sm">{r.student.emisNumber}</TableCell>
                          <TableCell>{r.totalMarks}/{r.maxMarks}</TableCell>
                          <TableCell>{r.percentage.toFixed(1)}%</TableCell>
                          <TableCell><ImprovementBadge value={r.improvement} /></TableCell>
                          <TableCell>
                            <Badge variant={r.result === "PASS" ? "default" : "destructive"} className={r.result === "PASS" ? "bg-green-600" : ""}>
                              {r.result}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Subject Analytics */}
          {analytics?.subjectAnalytics && analytics.subjectAnalytics.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5" /> Subject-wise Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Subject</TableHead>
                        <TableHead>Highest</TableHead>
                        <TableHead>Lowest</TableHead>
                        <TableHead>Average</TableHead>
                        <TableHead>Passed</TableHead>
                        <TableHead>Failed</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analytics.subjectAnalytics.map((sa: SubjectAnalytics) => (
                        <TableRow key={sa.subject.id}>
                          <TableCell className="font-medium">{sa.subject.name}</TableCell>
                          <TableCell className="text-green-600 font-medium">{sa.highest}</TableCell>
                          <TableCell className="text-red-600 font-medium">{sa.lowest}</TableCell>
                          <TableCell>{sa.average.toFixed(1)}</TableCell>
                          <TableCell><span className="text-green-600">{sa.passCount}</span></TableCell>
                          <TableCell><span className="text-red-600">{sa.failCount}</span></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
    </AppLayout>
  );
}
