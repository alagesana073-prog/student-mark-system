import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Plus, Edit2, Trash2, AlertTriangle, BookOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import type { Subject } from "@workspace/api-zod";

const subjectSchema = z.object({
  name: z.string().min(2, "Subject name is required"),
  maxMarks: z.coerce.number().min(1, "Max marks must be > 0"),
  isScience: z.boolean().default(false),
  theoryMax: z.coerce.number().nullable().optional(),
  practicalMax: z.coerce.number().nullable().optional(),
}).refine((data) => {
  if (data.isScience) {
    if ((data.theoryMax || 0) + (data.practicalMax || 0) !== data.maxMarks) {
      return false;
    }
  }
  return true;
}, {
  message: "Theory + Practical must equal Total Max Marks for science subjects",
  path: ["maxMarks"]
});

type SubjectFormValues = z.infer<typeof subjectSchema>;

export default function Subjects() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: subjects, isLoading } = useQuery<Subject[]>({
    queryKey: ['subjects'],
    queryFn: () => api('/subjects')
  });

  const createSubject = useMutation({
    mutationFn: (data: SubjectFormValues) => api('/subjects', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      toast({ title: "Subject created successfully" });
      setIsAddOpen(false);
    },
    onError: () => toast({ title: "Error creating subject", variant: "destructive" })
  });

  const updateSubject = useMutation({
    mutationFn: ({ id, data }: { id: number, data: SubjectFormValues }) => api(`/subjects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      toast({ title: "Subject updated successfully" });
      setIsAddOpen(false);
    },
    onError: () => toast({ title: "Error updating subject", variant: "destructive" })
  });

  const deleteSubject = useMutation({
    mutationFn: (id: number) => api(`/subjects/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      toast({ title: "Subject deleted" });
      setDeleteId(null);
    },
    onError: () => {
      toast({ title: "Error deleting subject", variant: "destructive" });
      setDeleteId(null);
    }
  });

  const form = useForm<SubjectFormValues>({
    resolver: zodResolver(subjectSchema),
    defaultValues: { name: "", maxMarks: 100, isScience: false, theoryMax: null, practicalMax: null }
  });

  const isScience = form.watch("isScience");

  const handleScienceToggle = (checked: boolean) => {
    form.setValue("isScience", checked);
    if (checked) {
      form.setValue("theoryMax", 75);
      form.setValue("practicalMax", 25);
      form.setValue("maxMarks", 100);
    } else {
      form.setValue("theoryMax", null);
      form.setValue("practicalMax", null);
    }
  };

  const openAddDialog = () => {
    form.reset({ name: "", maxMarks: 100, isScience: false, theoryMax: null, practicalMax: null });
    setEditId(null);
    setIsAddOpen(true);
  };

  const openEditDialog = (subject: Subject) => {
    form.reset({
      name: subject.name,
      maxMarks: subject.maxMarks,
      isScience: subject.isScience,
      theoryMax: subject.theoryMax,
      practicalMax: subject.practicalMax,
    });
    setEditId(subject.id);
    setIsAddOpen(true);
  };

  const onSubmit = (data: SubjectFormValues) => {
    if (!data.isScience) {
      data.theoryMax = null;
      data.practicalMax = null;
    }
    
    if (editId) {
      updateSubject.mutate({ id: editId, data });
    } else {
      createSubject.mutate(data);
    }
  };

  const confirmDelete = () => {
    if (!deleteId) return;
    deleteSubject.mutate(deleteId);
  };

  return (
    <AppLayout title="Curriculum Subjects" description="Manage curriculum subjects and mark rules">
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold font-display text-foreground">Curriculum Subjects</h1>
          <p className="text-muted-foreground">Manage curriculum subjects and mark rules</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAddDialog} className="rounded-xl font-semibold shadow-md hover-elevate">
              <Plus className="mr-2 h-4 w-4" /> Add Subject
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[450px] rounded-2xl p-0 overflow-hidden border-0 shadow-2xl">
            <div className="px-6 py-4 bg-secondary/50 border-b">
              <DialogTitle className="text-xl font-display font-bold">
                {editId ? "Edit Subject" : "Create New Subject"}
              </DialogTitle>
            </div>
            <div className="p-6 bg-background">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold">Subject Name</FormLabel>
                      <FormControl><Input placeholder="e.g. Mathematics" className="rounded-lg" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  
                  <FormField control={form.control} name="isScience" render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-xl border p-4 bg-secondary/20 shadow-sm">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base font-semibold">Science Subject</FormLabel>
                        <div className="text-sm text-muted-foreground">Has separate theory and practical marks</div>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={handleScienceToggle} />
                      </FormControl>
                    </FormItem>
                  )} />

                  {isScience ? (
                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <FormField control={form.control} name="theoryMax" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-semibold text-blue-700">Theory Max</FormLabel>
                          <FormControl><Input type="number" className="rounded-lg border-blue-200 bg-blue-50/50" {...field} value={field.value || ''} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="practicalMax" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-semibold text-emerald-700">Practical Max</FormLabel>
                          <FormControl><Input type="number" className="rounded-lg border-emerald-200 bg-emerald-50/50" {...field} value={field.value || ''} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <div className="col-span-2">
                        <FormField control={form.control} name="maxMarks" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="font-semibold">Total Max Marks</FormLabel>
                            <FormControl><Input type="number" disabled className="rounded-lg bg-muted" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                    </div>
                  ) : (
                    <FormField control={form.control} name="maxMarks" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold">Total Max Marks</FormLabel>
                        <FormControl><Input type="number" className="rounded-lg" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  )}

                  <DialogFooter className="pt-4 border-t mt-4">
                    <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} className="rounded-xl">Cancel</Button>
                    <Button type="submit" className="rounded-xl font-semibold" disabled={createSubject.isPending || updateSubject.isPending}>
                      {editId ? "Save Changes" : "Create Subject"}
                    </Button>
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
              <TableHead className="font-bold w-[300px]">Subject Name</TableHead>
              <TableHead className="font-bold">Type</TableHead>
              <TableHead className="font-bold text-center">Theory</TableHead>
              <TableHead className="font-bold text-center">Practical</TableHead>
              <TableHead className="font-bold text-center">Total Max</TableHead>
              <TableHead className="text-right font-bold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="h-32 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div></TableCell></TableRow>
            ) : subjects && subjects.length > 0 ? (
              subjects.map((subject) => (
                <TableRow key={subject.id} className="hover:bg-secondary/20 group transition-colors">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${subject.isScience ? 'bg-indigo-100 text-indigo-700' : 'bg-blue-100 text-blue-700'}`}>
                        <BookOpen className="h-4 w-4" />
                      </div>
                      <span className="font-semibold text-foreground">{subject.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {subject.isScience ? 
                      <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200">Science</Badge> : 
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Standard</Badge>
                    }
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground">{subject.isScience ? subject.theoryMax : "-"}</TableCell>
                  <TableCell className="text-center text-muted-foreground">{subject.isScience ? subject.practicalMax : "-"}</TableCell>
                  <TableCell className="text-center font-bold">{subject.maxMarks}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-amber-600 hover:bg-amber-100" onClick={() => openEditDialog(subject)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600 hover:bg-red-100" onClick={() => setDeleteId(subject.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow><TableCell colSpan={6} className="h-32 text-center text-muted-foreground">No subjects added.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="sm:max-w-[400px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2"><AlertTriangle className="h-5 w-5" /> Delete Subject</DialogTitle>
            <DialogDescription>This will delete the subject and all related marks. Proceed?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)} className="rounded-xl">Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} className="rounded-xl font-semibold" disabled={deleteSubject.isPending}>Yes, Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </AppLayout>
  );
}
