import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { AppLayout } from "@/components/layout/AppLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, CalendarDays } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Exam } from "@workspace/api-zod";

const examSchema = z.object({
  name: z.enum(["Unit Test 1", "Quarterly", "Half-Yearly", "Annual"]),
  academicYear: z.string().min(4, "Year is required (e.g. 2024-2025)"),
});

type ExamFormValues = z.infer<typeof examSchema>;

export default function Exams() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: exams, isLoading } = useQuery<Exam[]>({
    queryKey: ['exams'],
    queryFn: () => api('/exams')
  });

  const createExam = useMutation({
    mutationFn: (data: ExamFormValues) => api('/exams', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      toast({ title: "Exam created successfully" });
      setIsAddOpen(false);
    },
    onError: () => toast({ title: "Error creating exam", variant: "destructive" })
  });

  const deleteExam = useMutation({
    mutationFn: (id: number) => api(`/exams/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      toast({ title: "Exam deleted" });
      setDeleteId(null);
    },
    onError: () => {
      toast({ title: "Error deleting exam", variant: "destructive" });
      setDeleteId(null);
    }
  });

  const form = useForm<ExamFormValues>({
    resolver: zodResolver(examSchema),
    defaultValues: { name: "Unit Test 1", academicYear: "2024-2025" }
  });

  const onSubmit = (data: ExamFormValues) => {
    createExam.mutate(data);
  };

  const confirmDelete = () => {
    if (!deleteId) return;
    deleteExam.mutate(deleteId);
  };

  return (
    <AppLayout title="Examinations" description="Define evaluation periods and terms">
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold font-display text-foreground">Examinations</h1>
          <p className="text-muted-foreground">Define evaluation periods and terms</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-xl font-semibold shadow-md hover-elevate">
              <Plus className="mr-2 h-4 w-4" /> Create Exam
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[400px] rounded-2xl p-0 overflow-hidden border-0 shadow-2xl">
            <div className="px-6 py-4 bg-secondary/50 border-b">
              <DialogTitle className="text-xl font-display font-bold">New Examination</DialogTitle>
            </div>
            <div className="p-6 bg-background">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold">Exam Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="rounded-lg h-10">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {["Unit Test 1", "Quarterly", "Half-Yearly", "Annual"].map((opt) => (
                            <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="academicYear" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold">Academic Year</FormLabel>
                      <FormControl><Input placeholder="2024-2025" className="rounded-lg" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <DialogFooter className="pt-4 border-t mt-4">
                    <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} className="rounded-xl">Cancel</Button>
                    <Button type="submit" className="rounded-xl font-semibold" disabled={createExam.isPending}>Create</Button>
                  </DialogFooter>
                </form>
              </Form>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="shadow-sm border-border overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/30">
            <TableRow>
              <TableHead className="font-bold w-[300px]">Exam Name</TableHead>
              <TableHead className="font-bold">Academic Year</TableHead>
              <TableHead className="text-right font-bold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={3} className="h-32 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div></TableCell></TableRow>
            ) : exams && exams.length > 0 ? (
              exams.map((exam) => (
                <TableRow key={exam.id} className="hover:bg-secondary/20 group transition-colors">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <CalendarDays className="h-4 w-4" />
                      </div>
                      <span className="font-semibold text-foreground">{exam.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{exam.academicYear}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600 hover:bg-red-100" onClick={() => setDeleteId(exam.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow><TableCell colSpan={3} className="h-32 text-center text-muted-foreground">No exams created.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="sm:max-w-[400px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-red-600">Delete Exam</DialogTitle>
            <DialogDescription>This action will permanently delete the exam and all entered marks associated with it.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)} className="rounded-xl">Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} className="rounded-xl font-semibold" disabled={deleteExam.isPending}>Confirm Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </AppLayout>
  );
}
