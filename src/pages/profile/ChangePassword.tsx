import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/hooks/use-toast";
import { changeMyPassword } from "@/services/auth/AuthApiService";
import {
  KeyRound,
  Eye,
  EyeOff,
  Check,
  X,
  Shield,
  CheckCircle2,
  CircleAlert,
  LockKeyhole,
  Sparkles,
} from "lucide-react";

type PasswordField = "currentPassword" | "newPassword" | "confirmPassword";

export default function ChangePassword() {
  const [formData, setFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [touched, setTouched] = useState<Record<PasswordField, boolean>>({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [currentPasswordApiError, setCurrentPasswordApiError] = useState("");

  const passwordRequirements = [
    { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
    {
      label: "Contains uppercase letter",
      test: (p: string) => /[A-Z]/.test(p),
    },
    {
      label: "Contains lowercase letter",
      test: (p: string) => /[a-z]/.test(p),
    },
    { label: "Contains a number", test: (p: string) => /[0-9]/.test(p) },
    {
      label: "Contains special character",
      test: (p: string) => /[!@#$%^&*(),.?":{}|<>]/.test(p),
    },
  ];

  const getPasswordStrength = (password: string) => {
    const passedRequirements = passwordRequirements.filter((req) =>
      req.test(password),
    ).length;
    if (passedRequirements === 0)
      return { score: 0, label: "Very Weak", color: "bg-destructive" };
    if (passedRequirements <= 2)
      return { score: 25, label: "Weak", color: "bg-destructive" };
    if (passedRequirements <= 3)
      return { score: 50, label: "Fair", color: "bg-warning" };
    if (passedRequirements <= 4)
      return { score: 75, label: "Good", color: "bg-primary" };
    return { score: 100, label: "Strong", color: "bg-success" };
  };

  const passwordStrength = getPasswordStrength(formData.newPassword);
  const passwordsMatch =
    formData.newPassword === formData.confirmPassword &&
    formData.confirmPassword !== "";

  const fieldErrors: Record<PasswordField, string> = {
    currentPassword: !formData.currentPassword
      ? "Current password is required."
      : currentPasswordApiError,
    newPassword: !formData.newPassword
      ? "New password is required."
      : passwordStrength.score < 75
        ? "Use at least 8 characters and meet four password requirements."
        : formData.newPassword === formData.currentPassword
          ? "New password must be different from your current password."
          : "",
    confirmPassword: !formData.confirmPassword
      ? "Please confirm your new password."
      : !passwordsMatch
        ? "New passwords do not match."
        : "",
  };

  const visibleError = (field: PasswordField) =>
    touched[field] || submitAttempted ? fieldErrors[field] : "";

  const markTouched = (field: PasswordField) => {
    setTouched((current) => ({ ...current, [field]: true }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    setTouched({
      currentPassword: true,
      newPassword: true,
      confirmPassword: true,
    });

    if (Object.values(fieldErrors).some(Boolean)) {
      window.setTimeout(() => {
        document
          .querySelector<HTMLInputElement>('[data-password-form] [aria-invalid="true"]')
          ?.focus();
      }, 0);
      return;
    }

    setIsSubmitting(true);

    try {
      const data = await changeMyPassword({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });

      // Success
      setFormData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setTouched({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false,
      });
      setSubmitAttempted(false);
      setCurrentPasswordApiError("");

      toast({
        title: "Success!",
        description:
          data.message || "Your password has been updated successfully.",
      });
    } catch (error) {
      console.error("Error changing password:", error);
      const message =
        error instanceof Error ? error.message : "Failed to change password";
      if (message.toLowerCase().includes("current password")) {
        setCurrentPasswordApiError(message);
        setTouched((current) => ({ ...current, currentPassword: true }));
      }
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl space-y-5 pb-8 sm:space-y-7 sm:pb-10">
        <div className="relative overflow-hidden rounded-3xl border border-teal-100 bg-gradient-to-br from-white via-white to-teal-50/80 p-5 shadow-[0_20px_55px_-35px_rgba(13,148,136,0.55)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-3 motion-safe:duration-500 dark:border-teal-900/60 dark:from-card dark:via-card dark:to-teal-950/30 sm:p-7">
          <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-teal-300/20 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-lg shadow-teal-500/25">
              <KeyRound className="h-7 w-7" />
            </div>
            <div>
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-300">
                <Sparkles className="h-3.5 w-3.5" /> Account security
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Change Password
              </h1>
              <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                Create a strong, unique password to protect your account.
              </p>
            </div>
          </div>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card className="overflow-hidden rounded-3xl border-border/70 shadow-[0_20px_60px_-42px_rgba(15,23,42,0.55)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-500">
            <div className="h-1.5 bg-gradient-to-r from-teal-500 via-cyan-500 to-blue-500" />
            <CardHeader className="space-y-2 p-5 sm:p-7 sm:pb-5">
              <CardTitle className="flex items-center gap-2 text-xl sm:text-2xl">
                <LockKeyhole className="h-5 w-5 text-teal-600" /> Update password
              </CardTitle>
              <CardDescription className="leading-6">
                Enter your current password before choosing a new one.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 pt-0 sm:p-7 sm:pt-0">
              <form data-password-form onSubmit={handleSubmit} noValidate className="space-y-5">
                {(
                  [
                    {
                      field: "currentPassword" as const,
                      label: "Current password",
                      placeholder: "Enter your current password",
                      visible: showPasswords.current,
                      toggle: "current" as const,
                    },
                    {
                      field: "newPassword" as const,
                      label: "New password",
                      placeholder: "Create a strong new password",
                      visible: showPasswords.new,
                      toggle: "new" as const,
                    },
                    {
                      field: "confirmPassword" as const,
                      label: "Confirm new password",
                      placeholder: "Re-enter your new password",
                      visible: showPasswords.confirm,
                      toggle: "confirm" as const,
                    },
                  ]
                ).map((item, index) => {
                  const error = visibleError(item.field);
                  return (
                    <div
                      key={item.field}
                      className="space-y-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500"
                      style={{ animationDelay: `${100 + index * 80}ms` }}
                    >
                      <Label htmlFor={item.field} className="font-semibold">
                        {item.label} <span className="text-red-500" aria-hidden="true">*</span>
                      </Label>
                      <div className="relative">
                        <Input
                          id={item.field}
                          type={item.visible ? "text" : "password"}
                          value={formData[item.field]}
                          onBlur={() => markTouched(item.field)}
                          onChange={(event) => {
                            setFormData((current) => ({
                              ...current,
                              [item.field]: event.target.value,
                            }));
                            if (item.field === "currentPassword") {
                              setCurrentPasswordApiError("");
                            }
                          }}
                          placeholder={item.placeholder}
                          autoComplete={
                            item.field === "currentPassword"
                              ? "current-password"
                              : "new-password"
                          }
                          aria-invalid={Boolean(error)}
                          aria-describedby={error ? `${item.field}-error` : undefined}
                          className="h-12 rounded-xl bg-slate-50/70 pr-12 transition-all duration-200 focus-visible:border-teal-500 focus-visible:ring-teal-500/20 aria-[invalid=true]:border-red-500 aria-[invalid=true]:bg-red-50/50 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-500/10 dark:bg-slate-950/30 dark:aria-[invalid=true]:bg-red-950/20"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`${item.visible ? "Hide" : "Show"} ${item.label.toLowerCase()}`}
                          className="absolute right-1 top-1 h-10 w-10 rounded-lg text-muted-foreground hover:text-teal-700"
                          onClick={() =>
                            setShowPasswords((current) => ({
                              ...current,
                              [item.toggle]: !current[item.toggle],
                            }))
                          }
                        >
                          {item.visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                      {error ? (
                        <p
                          id={`${item.field}-error`}
                          role="alert"
                          className="flex items-start gap-1.5 text-xs font-medium text-red-600 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-200"
                        >
                          <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
                        </p>
                      ) : item.field === "confirmPassword" && passwordsMatch ? (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 motion-safe:animate-in motion-safe:fade-in">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Passwords match
                        </p>
                      ) : null}

                      {item.field === "newPassword" && formData.newPassword ? (
                        <div className="space-y-2 rounded-xl bg-slate-50/80 p-3 dark:bg-slate-900/50">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Password strength</span>
                            <span className={passwordStrength.score >= 75 ? "font-bold text-emerald-600" : passwordStrength.score >= 50 ? "font-bold text-amber-600" : "font-bold text-red-600"}>
                              {passwordStrength.label}
                            </span>
                          </div>
                          <Progress value={passwordStrength.score} className="h-1.5" />
                        </div>
                      ) : null}
                    </div>
                  );
                })}

                <Button
                  type="submit"
                  className="h-12 w-full gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 font-semibold shadow-lg shadow-teal-600/15 transition-all hover:-translate-y-0.5 hover:from-teal-700 hover:to-cyan-700 hover:shadow-xl disabled:translate-y-0"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <><span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> Updating password...</>
                  ) : (
                    <><KeyRound className="h-4 w-4" /> Change Password</>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-teal-100 bg-gradient-to-br from-white to-teal-50/60 shadow-sm motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-3 motion-safe:duration-500 dark:border-teal-900/60 dark:from-card dark:to-teal-950/20 lg:sticky lg:top-24">
            <CardHeader className="p-5 pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Shield className="h-5 w-5 text-teal-600" /> Password checklist
              </CardTitle>
              <CardDescription>Complete at least four requirements.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 p-5 pt-2">
              {passwordRequirements.map((requirement, index) => {
                const passed = requirement.test(formData.newPassword);
                return (
                  <div key={requirement.label} className="flex items-center gap-2.5 text-sm" style={{ animationDelay: `${index * 60}ms` }}>
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${passed ? "scale-100 bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-slate-100 text-slate-400 dark:bg-slate-900"}`}>
                      {passed ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                    </span>
                    <span className={passed ? "font-medium text-emerald-700 dark:text-emerald-300" : "text-muted-foreground"}>
                      {requirement.label}
                    </span>
                  </div>
                );
              })}
              <div className="mt-5 border-t border-teal-100 pt-4 text-xs leading-5 text-muted-foreground dark:border-teal-900/60">
                Never reuse passwords or share them with anyone. A password manager can help keep credentials secure.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
