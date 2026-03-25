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
import { Search, Plus, Edit2, Trash2, UserCircle, ExternalLink, Users, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import type { Student } from "@workspace/api-zod";

const studentSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  emisNumber: z.string().min(4, "Valid EMIS Number required"),
  dateOfBirth: z.string().min(10, "Valid Date of Birth required"),
  fatherName: z.string().min(2, "Father name required"),
  motherName: z.string().min(2, "Mother name required"),
  parentMobile: z.string().min(10, "Valid mobile required"),
});

type StudentFormValues = z.infer<typeof studentSchema>;

export default function Students() {
  const [search, setSearch] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editStudentId, setEditStudentId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: students, isLoading } = useQuery<Student[]>({
    queryKey: ['students', search],
    queryFn: () => api(search ? `/students?search=${encodeURIComponent(search)}` : '/students')
  });

  const createStudent = useMutation({
    mutationFn: (data: StudentFormValues) => api('/students', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast({ title: "Student created successfully" });
      setIsAddOpen(false);
    },
    onError: (err: any) => toast({ title: "Error creating student", description: err.message, variant: "destructive" })
  });

  const updateStudent = useMutation({
    mutationFn: ({ id, data }: { id: number, data: StudentFormValues }) => api(`/students/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast({ title: "Student updated successfully" });
      setIsAddOpen(false);
    },
    onError: (err: any) => toast({ title: "Error updating student", description: err.message, variant: "destructive" })
  });

  const deleteStudent = useMutation({
    mutationFn: (id: number) => api(`/students/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast({ title: "Student deleted successfully" });
      setDeleteId(null);
    },
    onError: () => {
      toast({ title: "Error deleting student", variant: "destructive" });
      setDeleteId(null);
    }
  });

  const form = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: { fullName: "", emisNumber: "", dateOfBirth: "", fatherName: "", motherName: "", parentMobile: "" }
  });

  const openAddDialog = () => {
    form.reset({ fullName: "", emisNumber: "", dateOfBirth: "", fatherName: "", motherName: "", parentMobile: "" });
    setEditStudentId(null);
    setIsAddOpen(true);
  };

  const openEditDialog = (student: Student) => {
    form.reset({
      fullName: student.fullName,
      emisNumber: student.emisNumber,
      dateOfBirth: student.dateOfBirth.split('T')[0],
      fatherName: student.fatherName,
      motherName: student.motherName,
      parentMobile: student.parentMobile,
    });
    setEditStudentId(student.id);
    setIsAddOpen(true);
  };

  const onSubmit = (data: StudentFormValues) => {
    if (editStudentId) {
      updateStudent.mutate({ id: editStudentId, data });
    } else {
      createStudent.mutate(data);
    }
  };

  const confirmDelete = () => {
    if (!deleteId) return;
    deleteStudent.mutate(deleteId);
  };

  return (
    <AppLayout title="Student Directory" description="Manage student records and profiles">
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-display text-foreground">Student Directory</h1>
        <p className="text-muted-foreground">Manage student records and profiles</p>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by name or EMIS..." 
            className="pl-9 h-10 bg-card border-border shadow-sm rounded-xl"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAddDialog} className="h-10 rounded-xl font-semibold shadow-md hover-elevate">
              <Plus className="mr-2 h-4 w-4" /> Add Student
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden rounded-2xl border-0 ring-1 ring-black/5 shadow-2xl">
            <div className="px-6 py-4 bg-secondary/50 border-b">
              <DialogTitle className="text-xl font-display font-bold">
                {editStudentId ? "Edit Student Record" : "Register New Student"}
              </DialogTitle>
              <DialogDescription>
                {editStudentId ? "Update existing details." : "Enter student details below. EMIS number must be unique."}
              </DialogDescription>
            </div>
            <div className="px-6 py-6 bg-background">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <FormField control={form.control} name="fullName" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold">Full Name</FormLabel>
                        <FormControl><Input placeholder="John Doe" className="rounded-lg" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="emisNumber" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold">EMIS Number</FormLabel>
                        <FormControl><Input placeholder="EMIS001" className="rounded-lg" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="dateOfBirth" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold">Date of Birth</FormLabel>
                        <FormControl><Input type="date" className="rounded-lg" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="parentMobile" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold">Parent Mobile</FormLabel>
                        <FormControl><Input placeholder="1234567890" className="rounded-lg" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="fatherName" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold">Father's Name</FormLabel>
                        <FormControl><Input placeholder="Father Name" className="rounded-lg" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="motherName" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold">Mother's Name</FormLabel>
                        <FormControl><Input placeholder="Mother Name" className="rounded-lg" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <DialogFooter className="pt-4 border-t mt-4">
                    <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} className="rounded-xl">Cancel</Button>
                    <Button type="submit" className="rounded-xl font-semibold" disabled={createStudent.isPending || updateStudent.isPending}>
                      {editStudentId ? "Save Changes" : "Register Student"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="shadow-sm border-border overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-secondary/30">
              <TableRow>
                <TableHead className="font-bold w-[250px]">Student Name</TableHead>
                <TableHead className="font-bold">EMIS No.</TableHead>
                <TableHead className="font-bold">Date of Birth</TableHead>
                <TableHead className="font-bold">Parent Mobile</TableHead>
                <TableHead className="text-right font-bold w-[180px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center">
                    <div className="flex justify-center items-center h-full">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : students && students.length > 0 ? (
                students.map((student) => (
                  <TableRow key={student.id} className="hover:bg-secondary/20 transition-colors group">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <UserCircle className="h-5 w-5" />
                        </div>
                        <span className="font-semibold text-foreground">{student.fullName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium text-muted-foreground">{student.emisNumber}</TableCell>
                    <TableCell className="text-muted-foreground">{new Date(student.dateOfBirth).toLocaleDateString()}</TableCell>
                    <TableCell className="text-muted-foreground">{student.parentMobile}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-100" asChild>
                          <Link href={`/students/${student.id}`} title="View Profile">
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-amber-600 hover:text-amber-700 hover:bg-amber-100" 
                          onClick={() => openEditDialog(student)}
                          title="Edit"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-100" 
                          onClick={() => setDeleteId(student.id)}
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-48 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center">
                      <Users className="h-12 w-12 text-muted-foreground/30 mb-3" />
                      <p>No students found.</p>
                      <p className="text-sm mt-1 opacity-70">Add a new student or adjust your search.</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="sm:max-w-[425px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" /> Confirm Deletion
            </DialogTitle>
            <DialogDescription className="py-3">
              Are you sure you want to delete this student? This action cannot be undone and will remove all associated marks and exam history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)} className="rounded-xl">Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} className="rounded-xl font-semibold hover-elevate" disabled={deleteStudent.isPending}>
              {deleteStudent.isPending ? "Deleting..." : "Yes, Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </AppLayout>
  );
}
