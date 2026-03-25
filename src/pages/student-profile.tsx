import { useParams, Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UserCircle, Phone, Calendar, ArrowLeft, TrendingUp, BookOpen, AlertCircle, Users } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import type { StudentProfile as StudentProfileType } from "@workspace/api-zod";

export default function StudentProfile() {
  const { id } = useParams();
  const studentId = parseInt(id || "0");

  const { data: profile, isLoading, isError } = useQuery<StudentProfileType>({
    queryKey: ['studentProfile', studentId],
    queryFn: () => api(`/students/${studentId}/profile`),
    enabled: studentId > 0
  });

  if (isLoading) {
    return (
      <AppLayout title="Student Profile">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
        </div>
      </AppLayout>
    );
  }

  if (isError || !profile) {
    return (
      <AppLayout title="Student Profile">
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-bold">Error loading student profile</h2>
          <Button asChild className="mt-6">
            <Link href="/students">Back to Directory</Link>
          </Button>
        </div>
      </AppLayout>
    );
  }

  const { student, examHistory } = profile;

  const chartData = examHistory.map(history => ({
    name: history.exam.name,
    percentage: parseFloat(history.percentage.toFixed(1)),
    result: history.result
  }));

  return (
    <AppLayout title={student.fullName} description="Student performance profile">
    <div className="space-y-6">
      <div className="mb-6">
        <Button variant="ghost" asChild className="pl-0 hover:bg-transparent hover:text-primary">
          <Link href="/students" className="flex items-center gap-2 text-muted-foreground font-medium">
            <ArrowLeft className="h-4 w-4" /> Back to Students
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column - Details */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="shadow-lg border-border overflow-hidden rounded-2xl relative">
            <div className="h-24 bg-gradient-to-r from-primary to-accent w-full absolute top-0 left-0" />
            <CardContent className="pt-16 relative z-10 flex flex-col items-center text-center">
              <div className="h-24 w-24 bg-background rounded-full border-4 border-background shadow-md flex items-center justify-center mb-4">
                <UserCircle className="h-16 w-16 text-primary/80" />
              </div>
              <h2 className="text-2xl font-bold font-display text-foreground">{student.fullName}</h2>
              <Badge variant="outline" className="mt-2 bg-secondary/50 border-border text-sm px-3 py-1">
                EMIS: {student.emisNumber}
              </Badge>
              
              <div className="w-full mt-8 space-y-4 text-left">
                <div className="flex items-center gap-3 p-3 bg-secondary/30 rounded-xl">
                  <Calendar className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Date of Birth</p>
                    <p className="font-medium">{new Date(student.dateOfBirth).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-secondary/30 rounded-xl">
                  <Phone className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Parent Mobile</p>
                    <p className="font-medium">{student.parentMobile}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-secondary/30 rounded-xl">
                  <Users className="h-5 w-5 text-primary shrink-0" />
                  <div className="w-full">
                    <div className="grid grid-cols-2 gap-2 w-full">
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Father</p>
                        <p className="font-medium truncate">{student.fatherName}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Mother</p>
                        <p className="font-medium truncate">{student.motherName}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Performance */}
        <div className="lg:col-span-2 space-y-6">
          
          <Card className="shadow-sm border-border">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="font-display flex items-center gap-2 text-xl">
                  <TrendingUp className="h-5 w-5 text-primary" /> Performance Growth
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="h-[250px] pt-4">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                      dy={10} 
                    />
                    <YAxis 
                      domain={[0, 100]} 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      formatter={(value: number) => [`${value}%`, 'Score']}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="percentage" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={3}
                      activeDot={{ r: 8, strokeWidth: 0, fill: "hsl(var(--accent))" }}
                      dot={(props) => {
                        const { cx, cy, payload } = props;
                        const fill = payload.result === "PASS" ? "hsl(var(--success))" : "hsl(var(--destructive))";
                        return <circle cx={cx} cy={cy} r={5} fill={fill} stroke="white" strokeWidth={2} key={`dot-${cx}-${cy}`} />;
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-60">
                  <BookOpen className="h-10 w-10 mb-2" />
                  <p>Not enough data for performance graph</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm border-border">
            <CardHeader>
              <CardTitle className="font-display text-xl">Exam History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {examHistory.length > 0 ? examHistory.map((history, i) => (
                  <div key={i} className="border border-border rounded-xl overflow-hidden shadow-sm">
                    <div className="bg-secondary/40 px-4 py-3 border-b border-border flex justify-between items-center">
                      <div>
                        <h4 className="font-bold font-display text-lg">{history.exam.name} <span className="text-sm font-normal text-muted-foreground ml-2">({history.exam.academicYear})</span></h4>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Total</p>
                          <p className="font-bold">{history.totalMarks} / {history.maxMarks}</p>
                        </div>
                        <div className="text-right hidden sm:block">
                          <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Percentage</p>
                          <p className="font-bold">{history.percentage.toFixed(1)}%</p>
                        </div>
                        <Badge className={`ml-2 text-sm text-white ${history.result === 'PASS' ? 'bg-success' : 'bg-destructive'}`}>
                          {history.result}
                        </Badge>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/30">
                            <TableHead className="font-semibold">Subject</TableHead>
                            <TableHead className="text-right font-semibold">Theory</TableHead>
                            <TableHead className="text-right font-semibold">Practical</TableHead>
                            <TableHead className="text-right font-semibold">Total</TableHead>
                            <TableHead className="text-center font-semibold w-24">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {history.marks.map((m, j) => (
                            <TableRow key={j} className={m.result === 'FAIL' ? "bg-destructive/5" : ""}>
                              <TableCell className="font-medium">{m.subject.name}</TableCell>
                              <TableCell className="text-right text-muted-foreground">{m.subject.isScience ? m.theoryMarks : "-"}</TableCell>
                              <TableCell className="text-right text-muted-foreground">{m.subject.isScience ? m.practicalMarks : "-"}</TableCell>
                              <TableCell className={`text-right font-bold ${m.result === 'FAIL' ? 'text-destructive' : ''}`}>
                                {m.marks} <span className="text-xs font-normal text-muted-foreground">/ {m.subject.maxMarks}</span>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="outline" className={m.result === 'PASS' ? "text-success border-success/30 bg-success/10" : "text-destructive border-destructive/30 bg-destructive/10"}>
                                  {m.result}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No exams recorded for this student yet.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
    </AppLayout>
  );
}
