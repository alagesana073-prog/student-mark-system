import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Save, AlertCircle, RefreshCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Student, Exam, Subject, Mark } from "@workspace/api-zod";

export default function MarksEntry() {
  const [studentId, setStudentId] = useState<string>("");
  const [examId, setExamId] = useState<string>("");
  const [marksState, setMarksState] = useState<Record<number, { theory: string, practical: string, total: string }>>({});

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: students } = useQuery<Student[]>({ queryKey: ['students'], queryFn: () => api('/students') });
  const { data: exams } = useQuery<Exam[]>({ queryKey: ['exams'], queryFn: () => api('/exams') });
  const { data: subjects } = useQuery<Subject[]>({ queryKey: ['subjects'], queryFn: () => api('/subjects') });
  
  const sid = parseInt(studentId);
  const eid = parseInt(examId);
  const isReady = sid > 0 && eid > 0;

  const { data: existingMarks, isLoading: loadingMarks } = useQuery<Mark[]>({
    queryKey: ['marks', sid, eid],
    queryFn: () => api(`/marks?studentId=${sid}&examId=${eid}`),
    enabled: isReady
  });

  const saveMarks = useMutation({
    mutationFn: (data: any) => api('/marks', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marks', sid, eid] });
      toast({ title: "Marks Saved Successfully", description: "The records have been updated." });
    },
    onError: () => toast({ title: "Error saving marks", variant: "destructive" })
  });

  // Populate state when existing marks load
  useEffect(() => {
    if (existingMarks && subjects) {
      const newState: Record<number, any> = {};
      subjects.forEach(sub => {
        const existing = existingMarks.find(m => m.subjectId === sub.id);
        if (existing) {
          newState[sub.id] = {
            theory: existing.theoryMarks?.toString() || "",
            practical: existing.practicalMarks?.toString() || "",
            total: existing.marks.toString()
          };
        } else {
          newState[sub.id] = { theory: "", practical: "", total: "" };
        }
      });
      setMarksState(newState);
    } else if (subjects) {
      const newState: Record<number, any> = {};
      subjects.forEach(sub => {
        newState[sub.id] = { theory: "", practical: "", total: "" };
      });
      setMarksState(newState);
    }
  }, [existingMarks, subjects, sid, eid]);

  const handleMarkChange = (subjectId: number, field: 'theory' | 'practical' | 'total', value: string) => {
    setMarksState(prev => {
      const current = prev[subjectId] || { theory: "", practical: "", total: "" };
      const updated = { ...current, [field]: value };
      
      // Auto-calculate total for science subjects
      const subject = subjects?.find(s => s.id === subjectId);
      if (subject?.isScience && (field === 'theory' || field === 'practical')) {
        const t = parseFloat(updated.theory || "0");
        const p = parseFloat(updated.practical || "0");
        updated.total = (t + p).toString();
      }
      
      return { ...prev, [subjectId]: updated };
    });
  };

  const handleSave = () => {
    if (!subjects || !isReady) return;
    
    // Validate bounds visually before sending to API
    let hasError = false;
    const marksPayload = subjects.map(sub => {
      const state = marksState[sub.id];
      const t = parseFloat(state.theory || "0");
      const p = parseFloat(state.practical || "0");
      const tot = parseFloat(state.total || "0");
      
      if (sub.isScience) {
        if (t > (sub.theoryMax || 0) || p > (sub.practicalMax || 0)) hasError = true;
        return { subjectId: sub.id, marks: t + p, theoryMarks: t, practicalMarks: p };
      } else {
        if (tot > sub.maxMarks) hasError = true;
        return { subjectId: sub.id, marks: tot, theoryMarks: null, practicalMarks: null };
      }
    });

    if (hasError) {
      toast({ title: "Validation Error", description: "Some marks exceed the maximum allowed for the subject.", variant: "destructive" });
      return;
    }

    saveMarks.mutate({ studentId: sid, examId: eid, subjectMarks: marksPayload });
  };

  const selectedStudent = students?.find(s => s.id === sid);

  return (
    <AppLayout title="Marks Entry" description="Record student grades manually">
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-display text-foreground">Marks Entry</h1>
        <p className="text-muted-foreground">Record student grades manually</p>
      </div>
      
      <Card className="mb-6 shadow-sm border-border bg-card z-20 relative">
        <CardContent className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Select Student</label>
            <Select value={studentId} onValueChange={setStudentId}>
              <SelectTrigger className="h-12 bg-background border-border shadow-sm rounded-xl">
                <SelectValue placeholder="Choose a student" />
              </SelectTrigger>
              <SelectContent>
                {students?.map(s => (
                  <SelectItem key={s.id} value={s.id.toString()}>
                    {s.fullName} ({s.emisNumber})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Select Exam</label>
            <Select value={examId} onValueChange={setExamId}>
              <SelectTrigger className="h-12 bg-background border-border shadow-sm rounded-xl">
                <SelectValue placeholder="Choose an exam" />
              </SelectTrigger>
              <SelectContent>
                {exams?.map(e => (
                  <SelectItem key={e.id} value={e.id.toString()}>
                    {e.name} ({e.academicYear})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {isReady && subjects && subjects.length > 0 ? (
        <Card className="shadow-lg border-border animate-in fade-in zoom-in-95 duration-500 overflow-hidden">
          <div className="bg-gradient-to-r from-primary to-accent h-2 w-full" />
          <CardHeader className="bg-secondary/20 border-b border-border pb-4">
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="font-display text-xl">{selectedStudent?.fullName}</CardTitle>
                <CardDescription className="mt-1 font-medium">Entering marks for {exams?.find(e=>e.id===eid)?.name}</CardDescription>
              </div>
              <Badge variant="outline" className="bg-background">{subjects.length} Subjects</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loadingMarks ? (
              <div className="p-12 text-center text-muted-foreground"><RefreshCcw className="h-8 w-8 animate-spin mx-auto mb-2" /> Loading existing marks...</div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow>
                      <TableHead className="w-[250px] font-bold">Subject</TableHead>
                      <TableHead className="font-bold">Theory</TableHead>
                      <TableHead className="font-bold">Practical</TableHead>
                      <TableHead className="font-bold text-right pr-6">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subjects.map(subject => {
                      const state = marksState[subject.id] || { theory: "", practical: "", total: "" };
                      const tVal = parseFloat(state.theory||"0");
                      const pVal = parseFloat(state.practical||"0");
                      const totVal = parseFloat(state.total||"0");
                      
                      let isFail = false;
                      if (subject.isScience && (tVal < 20 || (tVal+pVal) < 35)) isFail = true;
                      else if (!subject.isScience && totVal < 35) isFail = true;
                      
                      const tErr = subject.isScience && tVal > (subject.theoryMax||0);
                      const pErr = subject.isScience && pVal > (subject.practicalMax||0);
                      const totErr = !subject.isScience && totVal > subject.maxMarks;

                      return (
                        <TableRow key={subject.id} className="hover:bg-transparent">
                          <TableCell className="font-medium text-foreground py-4">
                            <div className="flex flex-col">
                              <span>{subject.name}</span>
                              <span className="text-xs text-muted-foreground font-normal">Max: {subject.maxMarks}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {subject.isScience ? (
                              <div className="flex items-center gap-2">
                                <Input 
                                  type="number" 
                                  min="0" max={subject.theoryMax || 100}
                                  className={`w-24 bg-card ${tErr ? 'border-red-500 ring-red-500' : ''}`}
                                  value={state.theory}
                                  onChange={(e) => handleMarkChange(subject.id, 'theory', e.target.value)}
                                />
                                <span className="text-xs text-muted-foreground">/ {subject.theoryMax}</span>
                              </div>
                            ) : <span className="text-muted-foreground/50">-</span>}
                          </TableCell>
                          <TableCell>
                            {subject.isScience ? (
                              <div className="flex items-center gap-2">
                                <Input 
                                  type="number" 
                                  min="0" max={subject.practicalMax || 100}
                                  className={`w-24 bg-card ${pErr ? 'border-red-500 ring-red-500' : ''}`}
                                  value={state.practical}
                                  onChange={(e) => handleMarkChange(subject.id, 'practical', e.target.value)}
                                />
                                <span className="text-xs text-muted-foreground">/ {subject.practicalMax}</span>
                              </div>
                            ) : <span className="text-muted-foreground/50">-</span>}
                          </TableCell>
                          <TableCell className="text-right pr-6">
                            <div className="flex items-center justify-end gap-3">
                              {subject.isScience ? (
                                <div className={`font-bold text-lg ${isFail ? 'text-red-600' : 'text-emerald-600'}`}>
                                  {parseFloat(state.theory || "0") + parseFloat(state.practical || "0")}
                                </div>
                              ) : (
                                <Input 
                                  type="number" 
                                  min="0" max={subject.maxMarks}
                                  className={`w-24 text-right font-bold bg-card ${totErr ? 'border-red-500 ring-red-500' : isFail ? 'text-red-600' : 'text-emerald-600'}`}
                                  value={state.total}
                                  onChange={(e) => handleMarkChange(subject.id, 'total', e.target.value)}
                                />
                              )}
                              
                              {(tErr || pErr || totErr) && <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                
                <div className="p-6 bg-secondary/20 border-t border-border flex justify-end">
                  <Button 
                    size="lg" 
                    className="rounded-xl px-8 shadow-md hover-elevate font-semibold"
                    onClick={handleSave}
                    disabled={saveMarks.isPending}
                  >
                    <Save className="mr-2 h-5 w-5" />
                    {saveMarks.isPending ? "Saving..." : "Save All Marks"}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : isReady ? (
        <div className="text-center p-12 bg-secondary/30 rounded-xl border border-dashed">
          <AlertCircle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
          <p className="font-medium">No subjects found in the system.</p>
          <p className="text-sm text-muted-foreground mt-1">Add subjects in the Subjects menu first.</p>
        </div>
      ) : (
        <div className="text-center p-12 bg-secondary/20 rounded-xl border border-dashed border-border/60">
          <p className="text-muted-foreground">Select a student and exam to begin entering marks.</p>
        </div>
      )}
    </div>
    </AppLayout>
  );
}
