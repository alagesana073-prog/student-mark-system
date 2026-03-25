import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Printer, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { format } from "date-fns";

interface Exam { id: number; name: string; academicYear: string; }
interface Student { id: number; fullName: string; emisNumber: string; dateOfBirth: string; fatherName: string; motherName: string; }
interface Teacher { id: number; name: string; schoolName: string; }
interface Subject { id: number; name: string; maxMarks: number; isScience: boolean; }

interface SubjectMark {
  subject: Subject;
  marks: number;
  result: "PASS" | "FAIL";
}

interface ProgressCardData {
  student: Student;
  exam: Exam;
  teacher: Teacher;
  subjectMarks: SubjectMark[];
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  rank: number;
  improvement: number | null;
  result: "PASS" | "FAIL";
  date: string;
}

export default function ProgressCardPage() {
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedExamId, setSelectedExamId] = useState("");

  const { data: students } = useQuery<Student[]>({ queryKey: ["students"], queryFn: () => api("/students") });
  const { data: exams } = useQuery<Exam[]>({ queryKey: ["exams"], queryFn: () => api("/exams") });

  const enabled = !!selectedStudentId && !!selectedExamId;
  const { data: progressCard, isLoading } = useQuery<ProgressCardData>({
    queryKey: ["progress-card", selectedStudentId, selectedExamId],
    queryFn: () => api(`/analytics/progress-card?studentId=${selectedStudentId}&examId=${selectedExamId}`),
    enabled,
  });

  function handlePrint() {
    window.print();
  }

  function ImprovementDisplay({ value }: { value: number | null }) {
    if (value === null) return <span>N/A</span>;
    if (value > 0) return <span className="text-green-600 flex items-center gap-1"><ArrowUpRight className="h-4 w-4" />+{value} marks</span>;
    if (value < 0) return <span className="text-red-600 flex items-center gap-1"><ArrowDownRight className="h-4 w-4" />{value} marks</span>;
    return <span className="text-yellow-600 flex items-center gap-1"><Minus className="h-4 w-4" />No change</span>;
  }

  return (
    <AppLayout title="Progress Card" description="Generate and print student report cards">
    <div className="space-y-6">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-area { box-shadow: none !important; border: 1px solid #ccc !important; }
          body { background: white; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          @page { size: A4; margin: 1cm; }
        }
      `}</style>

      {/* Controls - hidden on print */}
      <div className="no-print space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Progress Card</h1>
          <p className="text-muted-foreground">Generate and print student report cards</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <Label>Select Student</Label>
                <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Choose student..." />
                  </SelectTrigger>
                  <SelectContent>
                    {students?.map((s) => (
                      <SelectItem key={s.id} value={s.id.toString()}>
                        {s.fullName} ({s.emisNumber})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Select Exam</Label>
                <Select value={selectedExamId} onValueChange={setSelectedExamId}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Choose exam..." />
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
              <Button onClick={handlePrint} disabled={!progressCard} className="gap-2">
                <Printer className="h-4 w-4" /> Print Progress Card
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Loading state */}
      {isLoading && enabled && (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      )}

      {/* Progress Card - this section is printed */}
      {progressCard && (
        <div className="print-area max-w-3xl mx-auto bg-white dark:bg-card border border-border rounded-xl shadow-lg overflow-hidden" id="progress-card">
          {/* Header */}
          <div className="bg-primary text-primary-foreground p-6 text-center">
            <h2 className="text-xl font-bold">{progressCard.teacher.schoolName}</h2>
            <h3 className="text-3xl font-extrabold mt-1 tracking-wide">PROGRESS CARD</h3>
            <p className="text-primary-foreground/80 mt-1">{progressCard.exam.name} — Academic Year {progressCard.exam.academicYear}</p>
          </div>

          {/* Student Details */}
          <div className="p-6 border-b border-border">
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
              <div>
                <span className="text-muted-foreground font-medium">Student Name:</span>
                <span className="ml-2 font-bold text-foreground">{progressCard.student.fullName}</span>
              </div>
              <div>
                <span className="text-muted-foreground font-medium">EMIS Number:</span>
                <span className="ml-2 font-medium text-foreground">{progressCard.student.emisNumber}</span>
              </div>
              <div>
                <span className="text-muted-foreground font-medium">Date of Birth:</span>
                <span className="ml-2 text-foreground">{progressCard.student.dateOfBirth}</span>
              </div>
              <div>
                <span className="text-muted-foreground font-medium">Father's Name:</span>
                <span className="ml-2 text-foreground">{progressCard.student.fatherName}</span>
              </div>
              <div>
                <span className="text-muted-foreground font-medium">Mother's Name:</span>
                <span className="ml-2 text-foreground">{progressCard.student.motherName}</span>
              </div>
              <div>
                <span className="text-muted-foreground font-medium">Exam:</span>
                <span className="ml-2 font-medium text-foreground">{progressCard.exam.name}</span>
              </div>
            </div>
          </div>

          {/* Marks Table */}
          <div className="p-6 border-b border-border">
            <h4 className="font-semibold text-foreground mb-3">Subject-wise Marks</h4>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-muted">
                  <th className="border border-border px-3 py-2 text-left font-semibold">Subject</th>
                  <th className="border border-border px-3 py-2 text-center font-semibold">Marks Obtained</th>
                  <th className="border border-border px-3 py-2 text-center font-semibold">Max Marks</th>
                  <th className="border border-border px-3 py-2 text-center font-semibold">Result</th>
                </tr>
              </thead>
              <tbody>
                {progressCard.subjectMarks.map((sm) => (
                  <tr key={sm.subject.id} className={sm.result === "FAIL" ? "bg-red-50 dark:bg-red-950/20" : ""}>
                    <td className="border border-border px-3 py-2 font-medium">{sm.subject.name}</td>
                    <td className={`border border-border px-3 py-2 text-center font-bold ${sm.result === "FAIL" ? "text-red-600" : "text-foreground"}`}>
                      {sm.marks}
                    </td>
                    <td className="border border-border px-3 py-2 text-center text-muted-foreground">{sm.subject.maxMarks}</td>
                    <td className="border border-border px-3 py-2 text-center">
                      <span className={`font-bold text-xs ${sm.result === "PASS" ? "text-green-600" : "text-red-600"}`}>
                        {sm.result}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-muted font-bold">
                  <td className="border border-border px-3 py-2">TOTAL</td>
                  <td className="border border-border px-3 py-2 text-center">{progressCard.totalMarks}</td>
                  <td className="border border-border px-3 py-2 text-center">{progressCard.maxMarks}</td>
                  <td className="border border-border px-3 py-2"></td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Summary */}
          <div className="p-6 border-b border-border">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 rounded-lg bg-muted">
                <p className="text-xs text-muted-foreground">Total Marks</p>
                <p className="text-xl font-bold text-foreground">{progressCard.totalMarks}/{progressCard.maxMarks}</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-muted">
                <p className="text-xs text-muted-foreground">Percentage</p>
                <p className="text-xl font-bold text-foreground">{progressCard.percentage.toFixed(1)}%</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-muted">
                <p className="text-xs text-muted-foreground">Class Rank</p>
                <p className="text-xl font-bold text-foreground">#{progressCard.rank}</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-muted">
                <p className="text-xs text-muted-foreground">Improvement</p>
                <div className="font-medium text-sm mt-1"><ImprovementDisplay value={progressCard.improvement} /></div>
              </div>
            </div>

            {/* Overall Result */}
            <div className={`mt-4 text-center p-4 rounded-xl border-2 ${progressCard.result === "PASS" ? "border-green-500 bg-green-50 dark:bg-green-950/30" : "border-red-500 bg-red-50 dark:bg-red-950/30"}`}>
              <p className="text-sm font-medium text-muted-foreground mb-1">Overall Result</p>
              <p className={`text-4xl font-extrabold tracking-widest ${progressCard.result === "PASS" ? "text-green-600" : "text-red-600"}`}>
                {progressCard.result}
              </p>
            </div>
          </div>

          {/* Footer - Teacher info */}
          <div className="p-6">
            <div className="flex justify-between items-end">
              <div className="text-sm text-muted-foreground">
                <p>Date: {progressCard.date}</p>
              </div>
              <div className="text-center text-sm">
                <div className="w-48 border-b border-foreground/40 mb-1 mx-auto" />
                <p className="font-medium text-foreground">{progressCard.teacher.name}</p>
                <p className="text-muted-foreground text-xs">Class Teacher's Signature</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {!enabled && !isLoading && (
        <Card>
          <CardContent className="flex items-center justify-center h-48 text-muted-foreground">
            <div className="text-center">
              <Printer className="h-12 w-12 mx-auto mb-3 opacity-40" />
              <p>Select a student and exam to generate the progress card</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
    </AppLayout>
  );
}
