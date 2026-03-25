import { useState, useRef } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Upload, ScanLine, CheckCircle, AlertCircle, FileImage } from "lucide-react";

interface Student { id: number; fullName: string; emisNumber: string; }
interface Exam { id: number; name: string; academicYear: string; }
interface Subject { id: number; name: string; maxMarks: number; isScience: boolean; }

interface DetectedMark {
  subjectName: string;
  marks: number;
  matchedSubjectId?: number;
}

export default function OcrMarksPage() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ocrText, setOcrText] = useState("");
  const [detectedMarks, setDetectedMarks] = useState<DetectedMark[]>([]);
  const [detectedName, setDetectedName] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedExamId, setSelectedExamId] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: students } = useQuery<Student[]>({ queryKey: ["students"], queryFn: () => api("/students") });
  const { data: exams } = useQuery<Exam[]>({ queryKey: ["exams"], queryFn: () => api("/exams") });
  const { data: subjects } = useQuery<Subject[]>({ queryKey: ["subjects"], queryFn: () => api("/subjects") });

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setOcrText("");
    setDetectedMarks([]);
    setDetectedName("");
    setProgress(0);
  }

  async function handleScan() {
    if (!imageFile) return;
    setScanning(true);
    setProgress(0);
    try {
      // Dynamic import of Tesseract to avoid build issues
      const Tesseract = (await import("tesseract.js")).default;
      const { data: { text } } = await Tesseract.recognize(imageFile, "eng", {
        logger: (m: any) => {
          if (m.status === "recognizing text") {
            setProgress(Math.floor(m.progress * 100));
          }
        },
      });
      setOcrText(text);
      parseOcrText(text);
    } catch (err) {
      toast({ title: "OCR Error", description: "Could not scan the image. Try a clearer photo.", variant: "destructive" });
    } finally {
      setScanning(false);
      setProgress(100);
    }
  }

  function parseOcrText(text: string) {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    // Try to detect student name (look for "Name:" pattern)
    for (const line of lines) {
      const nameMatch = line.match(/name[:\s]+([A-Za-z\s]+)/i);
      if (nameMatch) {
        setDetectedName(nameMatch[1].trim());
        break;
      }
    }

    // Try to detect marks: look for "SubjectName   XX" patterns
    const detected: DetectedMark[] = [];
    for (const line of lines) {
      const markMatch = line.match(/([A-Za-z\s]+?)\s+(\d{1,3})\s*$/);
      if (markMatch) {
        const subjectName = markMatch[1].trim();
        const marks = parseInt(markMatch[2]);
        if (marks >= 0 && marks <= 100 && subjectName.length > 2) {
          // Try to match to a known subject
          const matched = subjects?.find((s) => s.name.toLowerCase().includes(subjectName.toLowerCase()) || subjectName.toLowerCase().includes(s.name.toLowerCase()));
          detected.push({ subjectName, marks, matchedSubjectId: matched?.id });
        }
      }
    }
    setDetectedMarks(detected.length > 0 ? detected : []);
  }

  async function handleSave() {
    if (!selectedStudentId || !selectedExamId) {
      toast({ title: "Missing fields", description: "Please select student and exam", variant: "destructive" });
      return;
    }
    if (detectedMarks.length === 0) {
      toast({ title: "No marks", description: "No marks detected. Please verify the scan.", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const subjectMarks = detectedMarks
        .filter((d) => d.matchedSubjectId)
        .map((d) => ({ subjectId: d.matchedSubjectId!, marks: d.marks }));

      if (subjectMarks.length === 0) {
        toast({ title: "No matched subjects", description: "Could not match detected subjects to your subject list.", variant: "destructive" });
        return;
      }

      await api("/marks", { method: "POST", body: JSON.stringify({ studentId: parseInt(selectedStudentId), examId: parseInt(selectedExamId), subjectMarks }) });
      toast({ title: "Marks saved!", description: `Saved ${subjectMarks.length} subject marks successfully.` });
      setDetectedMarks([]);
      setOcrText("");
      setImageFile(null);
      setImagePreview(null);
    } catch (err: any) {
      toast({ title: "Save failed", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout title="OCR Marks Entry" description="Scan mark sheets with OCR">
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">OCR Marks Entry</h1>
        <p className="text-muted-foreground mt-1">Upload a mark sheet photo and let OCR detect student name and marks automatically.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Upload Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><FileImage className="h-5 w-5" /> Upload Image</CardTitle>
            <CardDescription>Take a clear photo of the mark sheet</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              {imagePreview ? (
                <img src={imagePreview} alt="Preview" className="max-h-48 mx-auto rounded object-contain" />
              ) : (
                <div className="space-y-2">
                  <Upload className="h-10 w-10 mx-auto text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Click to upload or drag & drop</p>
                  <p className="text-xs text-muted-foreground">PNG, JPG, JPEG supported</p>
                </div>
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            {imageFile && (
              <p className="text-sm text-muted-foreground truncate">{imageFile.name}</p>
            )}
            <Button onClick={handleScan} disabled={!imageFile || scanning} className="w-full">
              <ScanLine className="h-4 w-4 mr-2" />
              {scanning ? "Scanning..." : "Scan with OCR"}
            </Button>
            {scanning && (
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Recognizing text...</span>
                  <span className="text-foreground">{progress}%</span>
                </div>
                <Progress value={progress} />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Detected Results */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><CheckCircle className="h-5 w-5" /> Detected Data</CardTitle>
            <CardDescription>Review and correct before saving</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {ocrText ? (
              <>
                <div>
                  <Label>Detected Student Name</Label>
                  <Input value={detectedName} onChange={(e) => setDetectedName(e.target.value)} placeholder="Not detected" className="mt-1" />
                </div>

                {detectedMarks.length > 0 ? (
                  <div className="space-y-2">
                    <Label>Detected Marks</Label>
                    {detectedMarks.map((dm, i) => (
                      <div key={i} className="flex items-center gap-2 p-2 rounded border border-border">
                        <Input
                          value={dm.subjectName}
                          onChange={(e) => {
                            const updated = [...detectedMarks];
                            updated[i] = { ...updated[i], subjectName: e.target.value };
                            setDetectedMarks(updated);
                          }}
                          className="flex-1 h-8 text-sm"
                        />
                        <Input
                          type="number"
                          value={dm.marks}
                          onChange={(e) => {
                            const updated = [...detectedMarks];
                            updated[i] = { ...updated[i], marks: parseInt(e.target.value) || 0 };
                            setDetectedMarks(updated);
                          }}
                          className="w-20 h-8 text-sm"
                        />
                        <Badge variant={dm.matchedSubjectId ? "default" : "secondary"} className="text-xs">
                          {dm.matchedSubjectId ? "Matched" : "Unmatched"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-amber-600 bg-amber-50 dark:bg-amber-950/30 p-3 rounded-lg">
                    <AlertCircle className="h-4 w-4" />
                    <p className="text-sm">No marks detected. Check the raw text below.</p>
                  </div>
                )}

                <details className="text-xs">
                  <summary className="cursor-pointer text-muted-foreground">View raw OCR text</summary>
                  <pre className="mt-2 p-2 bg-muted rounded text-xs max-h-32 overflow-auto whitespace-pre-wrap">{ocrText}</pre>
                </details>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
                <ScanLine className="h-8 w-8 mb-2 opacity-50" />
                <p className="text-sm">Upload and scan an image to see detected data</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Save Section */}
      {ocrText && (
        <Card>
          <CardHeader>
            <CardTitle>Confirm & Save</CardTitle>
            <CardDescription>Select the student and exam, then save the detected marks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            </div>
            <Button onClick={handleSave} disabled={saving || !selectedStudentId || !selectedExamId} className="w-full">
              <CheckCircle className="h-4 w-4 mr-2" />
              {saving ? "Saving..." : "Confirm & Save Marks"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
    </AppLayout>
  );
}
