import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, GraduationCap, School } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useLogin } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

const loginSchema = z.object({
  teacherId: z.string().min(1, "Teacher ID is required"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const loginMutation = useLogin();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      teacherId: "",
      password: "",
    },
  });

  const onSubmit = (data: LoginFormValues) => {
    loginMutation.mutate({ data }, {
      onSuccess: () => {
        toast({
          title: "Welcome back!",
          description: "Successfully logged in to your dashboard.",
        });
        setLocation("/dashboard");
      },
      onError: (error) => {
        toast({
          title: "Login Failed",
          description: error.error?.error || "Invalid credentials. Please try again.",
          variant: "destructive",
        });
      },
    });
  };

  return (
    <div className="min-h-screen w-full flex">
      {/* Left side - Decorative image panel */}
      <div className="hidden lg:flex w-1/2 bg-primary relative overflow-hidden flex-col items-center justify-center p-12">
        <div className="absolute inset-0 z-0">
          <img 
            src={`${import.meta.env.BASE_URL}images/login-bg.png`} 
            alt="Background" 
            className="w-full h-full object-cover opacity-40 mix-blend-overlay"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-primary/80 to-slate-900/90" />
        </div>
        
        <div className="relative z-10 flex flex-col items-center text-center max-w-lg">
          <div className="bg-white/10 p-6 rounded-3xl backdrop-blur-md mb-8 shadow-2xl ring-1 ring-white/20">
            <School className="h-20 w-20 text-white" />
          </div>
          <h1 className="text-4xl font-extrabold text-white mb-6 font-display tracking-tight">
            Student Performance Management
          </h1>
          <p className="text-lg text-blue-100 font-medium">
            Empowering educators with intelligent insights, seamless grading, and automated reporting.
          </p>
        </div>
      </div>

      {/* Right side - Login form */}
      <div className="flex-1 flex items-center justify-center bg-slate-50 p-6 relative">
        {/* Mobile decorative header */}
        <div className="absolute top-8 left-8 flex lg:hidden items-center gap-3">
          <div className="bg-primary p-2 rounded-lg">
            <GraduationCap className="h-6 w-6 text-white" />
          </div>
          <span className="font-bold text-xl text-primary font-display">School ERP</span>
        </div>

        <Card className="w-full max-w-md shadow-2xl border-0 ring-1 ring-black/5 rounded-2xl overflow-hidden animate-in zoom-in-95 duration-500">
          <div className="h-2 bg-gradient-to-r from-primary to-accent w-full" />
          <CardHeader className="space-y-3 pb-8 pt-8">
            <CardTitle className="text-3xl font-bold font-display text-center">Sign In</CardTitle>
            <CardDescription className="text-center text-base">
              Enter your teacher credentials to access the portal
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="teacherId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground/80 font-semibold">Teacher ID</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g. TCH001" 
                          className="h-12 text-base rounded-xl bg-secondary/50 focus-visible:bg-background transition-colors" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground/80 font-semibold">Password</FormLabel>
                      <FormControl>
                        <Input 
                          type="password" 
                          placeholder="••••••••" 
                          className="h-12 text-base rounded-xl bg-secondary/50 focus-visible:bg-background transition-colors" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button 
                  type="submit" 
                  className="w-full h-12 text-base font-semibold rounded-xl bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25 hover-elevate transition-all mt-4"
                  disabled={loginMutation.isPending}
                >
                  {loginMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Authenticating...
                    </>
                  ) : (
                    "Login to Dashboard"
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="flex justify-center pb-8 pt-4">
            <p className="text-sm text-muted-foreground">
              Secure access for authorized personnel only
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
