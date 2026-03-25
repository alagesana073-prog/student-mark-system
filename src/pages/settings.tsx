import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { api } from "@/lib/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useGetMe } from "@workspace/api-client-react";
import {
  User, Lock, School, UserPlus, Trash2, AlertTriangle,
  Shield, IdCard, Mail, Building2, Eye, EyeOff
} from "lucide-react";

interface StaffMember {
  id: number;
  teacherId: string;
  name: string;
  email: string | null;
  schoolName: string;
  createdAt: string;
}

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email").or(z.literal("")),
  schoolName: z.string().min(2, "School name is required"),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Please confirm your password"),
}).refine(d => d.newPassword === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

const registerSchema = z.object({
  teacherId: z.string().min(3, "Teacher ID must be at least 3 characters"),
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Invalid email").or(z.literal("")),
  schoolName: z.string().min(2, "School name is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Please confirm password"),
}).refine(d => d.password === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type ProfileFormValues = z.infer<typeof profileSchema>;
type PasswordFormValues = z.infer<typeof passwordSchema>;
type RegisterFormValues = z.infer<typeof registerSchema>;

export default function SettingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: currentUser } = useGetMe();
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [deleteStaffId, setDeleteStaffId] = useState<number | null>(null);
  const [deleteStaffName, setDeleteStaffName] = useState("");

  const { data: staff, isLoading: loadingStaff } = useQuery<StaffMember[]>({
    queryKey: ["staff"],
    queryFn: () => api("/auth/staff"),
  });

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: {
      name: currentUser?.name || "",
      email: currentUser?.email || "",
      schoolName: currentUser?.schoolName || "",
    },
  });

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { teacherId: "", name: "", email: "", schoolName: currentUser?.schoolName || "", password: "", confirmPassword: "" },
  });

  const updateProfile = useMutation({
    mutationFn: (data: ProfileFormValues) => api("/auth/me", { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["getMe"] });
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      toast({ title: "Profile updated successfully" });
    },
    onError: (err: any) => toast({ title: "Update failed", description: err.message, variant: "destructive" }),
  });

  const updatePassword = useMutation({
    mutationFn: (data: PasswordFormValues) =>
      api("/auth/me", { method: "PUT", body: JSON.stringify({ currentPassword: data.currentPassword, newPassword: data.newPassword }) }),
    onSuccess: () => {
      passwordForm.reset();
      toast({ title: "Password changed successfully" });
    },
    onError: (err: any) => toast({ title: "Password change failed", description: err.message, variant: "destructive" }),
  });

  const registerStaff = useMutation({
    mutationFn: (data: RegisterFormValues) =>
      api("/auth/register", {
        method: "POST",
        body: JSON.stringify({ teacherId: data.teacherId, name: data.name, email: data.email, schoolName: data.schoolName, password: data.password }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      toast({ title: "Staff account created", description: "New staff member can now log in." });
      registerForm.reset();
      setIsRegisterOpen(false);
    },
    onError: (err: any) => toast({ title: "Registration failed", description: err.message, variant: "destructive" }),
  });

  const deleteStaff = useMutation({
    mutationFn: (id: number) => api(`/auth/staff/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      toast({ title: "Staff member removed" });
      setDeleteStaffId(null);
    },
    onError: (err: any) => {
      toast({ title: "Delete failed", description: err.message, variant: "destructive" });
      setDeleteStaffId(null);
    },
  });

  return (
    <AppLayout title="Settings" description="Manage your account and staff members">
      <div className="space-y-6 max-w-4xl">

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid grid-cols-3 w-full max-w-lg bg-secondary/50 p-1 rounded-xl">
            <TabsTrigger value="profile" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
              <User className="h-4 w-4 mr-2" /> My Profile
            </TabsTrigger>
            <TabsTrigger value="security" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
              <Lock className="h-4 w-4 mr-2" /> Security
            </TabsTrigger>
            <TabsTrigger value="staff" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
              <Shield className="h-4 w-4 mr-2" /> Staff
            </TabsTrigger>
          </TabsList>

          {/* ── My Profile Tab ── */}
          <TabsContent value="profile">
            <Card className="shadow-sm border-border">
              <CardHeader className="border-b bg-secondary/20">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="font-display">Profile Information</CardTitle>
                    <CardDescription>Update your name, email and school details</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="flex items-center gap-4 mb-6 p-4 bg-secondary/30 rounded-xl">
                  <div className="h-16 w-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-2xl font-bold shadow-md">
                    {currentUser?.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-bold text-lg text-foreground">{currentUser?.name}</p>
                    <Badge variant="outline" className="text-xs mt-1 bg-background">
                      <IdCard className="h-3 w-3 mr-1" /> {currentUser?.teacherId}
                    </Badge>
                  </div>
                </div>

                <Form {...profileForm}>
                  <form onSubmit={profileForm.handleSubmit((d) => updateProfile.mutate(d))} className="space-y-5">
                    <FormField control={profileForm.control} name="name" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground" /> Full Name</FormLabel>
                        <FormControl><Input className="rounded-xl h-11" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={profileForm.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" /> Email Address</FormLabel>
                        <FormControl><Input type="email" placeholder="your@email.com" className="rounded-xl h-11" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={profileForm.control} name="schoolName" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold flex items-center gap-2"><Building2 className="h-4 w-4 text-muted-foreground" /> School Name</FormLabel>
                        <FormControl><Input className="rounded-xl h-11" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="pt-2">
                      <Button type="submit" className="rounded-xl px-8 font-semibold" disabled={updateProfile.isPending}>
                        {updateProfile.isPending ? "Saving..." : "Save Changes"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Security Tab ── */}
          <TabsContent value="security">
            <Card className="shadow-sm border-border">
              <CardHeader className="border-b bg-secondary/20">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                    <Lock className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="font-display">Change Password</CardTitle>
                    <CardDescription>Keep your account secure with a strong password</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <Form {...passwordForm}>
                  <form onSubmit={passwordForm.handleSubmit((d) => updatePassword.mutate(d))} className="space-y-5 max-w-md">
                    <FormField control={passwordForm.control} name="currentPassword" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold">Current Password</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input type={showCurrentPassword ? "text" : "password"} className="rounded-xl h-11 pr-10" {...field} />
                            <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setShowCurrentPassword(!showCurrentPassword)}>
                              {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={passwordForm.control} name="newPassword" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold">New Password</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input type={showNewPassword ? "text" : "password"} className="rounded-xl h-11 pr-10" {...field} />
                            <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setShowNewPassword(!showNewPassword)}>
                              {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={passwordForm.control} name="confirmPassword" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold">Confirm New Password</FormLabel>
                        <FormControl><Input type="password" className="rounded-xl h-11" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="pt-2">
                      <Button type="submit" className="rounded-xl px-8 font-semibold bg-amber-600 hover:bg-amber-700" disabled={updatePassword.isPending}>
                        {updatePassword.isPending ? "Updating..." : "Update Password"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Staff Management Tab ── */}
          <TabsContent value="staff">
            <Card className="shadow-sm border-border">
              <CardHeader className="border-b bg-secondary/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                      <Shield className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="font-display">Staff Management</CardTitle>
                      <CardDescription>Create and manage staff accounts</CardDescription>
                    </div>
                  </div>
                  <Button onClick={() => setIsRegisterOpen(true)} className="rounded-xl font-semibold shadow-md">
                    <UserPlus className="mr-2 h-4 w-4" /> Add Staff
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-secondary/30">
                    <TableRow>
                      <TableHead className="font-bold pl-6">Staff Member</TableHead>
                      <TableHead className="font-bold">Teacher ID</TableHead>
                      <TableHead className="font-bold">Email</TableHead>
                      <TableHead className="font-bold">School</TableHead>
                      <TableHead className="font-bold">Joined</TableHead>
                      <TableHead className="text-right font-bold pr-6">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadingStaff ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-32 text-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
                        </TableCell>
                      </TableRow>
                    ) : staff && staff.length > 0 ? (
                      staff.map((member) => {
                        const isCurrentUser = member.id === currentUser?.id;
                        return (
                          <TableRow key={member.id} className={`group hover:bg-secondary/20 transition-colors ${isCurrentUser ? "bg-primary/5" : ""}`}>
                            <TableCell className="pl-6">
                              <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                                  {member.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <p className="font-semibold text-foreground">{member.name}</p>
                                  {isCurrentUser && <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20 mt-0.5">You</Badge>}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="font-mono text-xs">{member.teacherId}</Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">{member.email || "—"}</TableCell>
                            <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate">{member.schoolName}</TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {new Date(member.createdAt).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="text-right pr-6">
                              {!isCurrentUser && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-red-500 hover:bg-red-50 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => { setDeleteStaffId(member.id); setDeleteStaffName(member.name); }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                          No staff members found.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* ── Create Staff Dialog ── */}
        <Dialog open={isRegisterOpen} onOpenChange={setIsRegisterOpen}>
          <DialogContent className="sm:max-w-[520px] p-0 overflow-hidden rounded-2xl border-0 shadow-2xl">
            <div className="px-6 py-4 bg-gradient-to-r from-indigo-600 to-primary text-white">
              <DialogTitle className="text-xl font-display font-bold text-white flex items-center gap-2">
                <UserPlus className="h-5 w-5" /> Create Staff Account
              </DialogTitle>
              <DialogDescription className="text-white/80 mt-1">
                New staff members can log in with the credentials you set here.
              </DialogDescription>
            </div>
            <div className="px-6 py-6 bg-background">
              <Form {...registerForm}>
                <form onSubmit={registerForm.handleSubmit((d) => registerStaff.mutate(d))} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={registerForm.control} name="teacherId" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold text-sm">Teacher ID</FormLabel>
                        <FormControl><Input placeholder="e.g. TCH003" className="rounded-lg h-10" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={registerForm.control} name="name" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold text-sm">Full Name</FormLabel>
                        <FormControl><Input placeholder="Mr. / Ms. Name" className="rounded-lg h-10" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={registerForm.control} name="email" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold text-sm">Email (optional)</FormLabel>
                      <FormControl><Input type="email" placeholder="staff@school.edu" className="rounded-lg h-10" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={registerForm.control} name="schoolName" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold text-sm flex items-center gap-1"><School className="h-3 w-3" /> School Name</FormLabel>
                      <FormControl><Input className="rounded-lg h-10" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={registerForm.control} name="password" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold text-sm">Password</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input type={showRegPassword ? "text" : "password"} className="rounded-lg h-10 pr-10" {...field} />
                            <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setShowRegPassword(!showRegPassword)}>
                              {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={registerForm.control} name="confirmPassword" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold text-sm">Confirm Password</FormLabel>
                        <FormControl><Input type="password" className="rounded-lg h-10" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <DialogFooter className="pt-4 border-t mt-2">
                    <Button type="button" variant="outline" onClick={() => setIsRegisterOpen(false)} className="rounded-xl">Cancel</Button>
                    <Button type="submit" className="rounded-xl font-semibold bg-indigo-600 hover:bg-indigo-700" disabled={registerStaff.isPending}>
                      {registerStaff.isPending ? "Creating..." : "Create Account"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </div>
          </DialogContent>
        </Dialog>

        {/* ── Delete Confirmation Dialog ── */}
        <Dialog open={!!deleteStaffId} onOpenChange={(open) => !open && setDeleteStaffId(null)}>
          <DialogContent className="sm:max-w-[400px] rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-red-600 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" /> Remove Staff Member
              </DialogTitle>
              <DialogDescription className="pt-2">
                Are you sure you want to remove <strong>{deleteStaffName}</strong>? They will no longer be able to log in.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteStaffId(null)} className="rounded-xl">Cancel</Button>
              <Button
                variant="destructive"
                className="rounded-xl font-semibold"
                onClick={() => deleteStaffId && deleteStaff.mutate(deleteStaffId)}
                disabled={deleteStaff.isPending}
              >
                {deleteStaff.isPending ? "Removing..." : "Yes, Remove"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

      </div>
    </AppLayout>
  );
}
