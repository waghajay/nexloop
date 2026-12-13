"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "./password-input";
import { FormFieldError } from "./form-field-error";
import { registrationSchema, RegistrationFormData } from "@/lib/validation";
import { register as registerApi } from "@/services/auth-service";
import { fetchColleges, fetchPrograms, submitCollegeRequest } from "@/services/public-service";
import type { CollegeOption, ProgramOption } from "@/types/auth";
import { toApiError } from "@/lib/api";

export function RegisterForm() {
  const router = useRouter();
  const [colleges, setColleges] = React.useState<CollegeOption[]>([]);
  const [programs, setPrograms] = React.useState<ProgramOption[]>([]);
  const [loadingOptions, setLoadingOptions] = React.useState(true);
  const [appliedRef, setAppliedRef] = React.useState<string | null>(null);
  const [showCollegeRequest, setShowCollegeRequest] = React.useState(false);
  const [reqSubmitting, setReqSubmitting] = React.useState(false);
  const [reqCollege, setReqCollege] = React.useState({
    name: "",
    code: "",
    city: "",
    state: "",
  });

  const {
      register,
      handleSubmit,
      setValue,
      getValues,
      formState: { errors, isSubmitting },
    } = useForm<RegistrationFormData>({
      resolver: zodResolver(registrationSchema),
      defaultValues: {
        email: "",
        password: "",
        confirmPassword: "",
        firstName: "",
        lastName: "",
        mobileNumber: "",
        collegeId: "",
        degree: "",
        branch: "",
        currentYear: "",
        currentSemester: "",
        graduationYear: "",
        internshipProgramId: "",
        referralCode: "",
      },
    });

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const refParam = new URLSearchParams(window.location.search).get("ref");
      if (refParam && refParam.trim()) {
        const cleanRef = refParam.trim().toUpperCase();
        window.sessionStorage.setItem("nexloop_ref", cleanRef);
        setValue("referralCode", cleanRef);
        setAppliedRef(cleanRef);
      } else {
        const storedRef = window.sessionStorage.getItem("nexloop_ref");
        if (storedRef) {
          setValue("referralCode", storedRef);
          setAppliedRef(storedRef);
        }
      }
    }
    Promise.all([fetchColleges(), fetchPrograms()])
      .then(([c, p]) => {
        setColleges(c.filter((x) => x.is_active) as CollegeOption[]);
        setPrograms(p.filter((x) => x.is_published) as ProgramOption[]);
      })
      .catch((err) => {
        console.error(err);
        toast.error("Could not load colleges / programs. Is the backend running?");
      })
      .finally(() => setLoadingOptions(false));
  }, [setValue]);

  const onSubmit = async (values: RegistrationFormData) => {
    try {
      await registerApi({
        email: values.email,
        password: values.password,
        first_name: values.firstName,
        last_name: values.lastName,
        mobile_number: values.mobileNumber,
        college_id: Number(values.collegeId),
        degree: values.degree,
        branch: values.branch,
        current_year: Number(values.currentYear),
        current_semester: Number(values.currentSemester),
        graduation_year: Number(values.graduationYear),
        internship_program_id: Number(values.internshipProgramId),
        ...(values.referralCode?.trim()
          ? { referral_code: values.referralCode.trim().toUpperCase() }
          : {}),
      });
      toast.success("Registration successful! Check your email to verify.");
      router.push(`/verify-email?email=${encodeURIComponent(values.email)}`);
    } catch (err) {
      const e = toApiError(err);
      toast.error(e.message ?? e.detail ?? "Registration failed");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="firstName">First name</Label>
          <Input id="firstName" {...register("firstName")} />
          <FormFieldError message={errors.firstName?.message} />
        </div>
        <div>
          <Label htmlFor="lastName">Last name</Label>
          <Input id="lastName" {...register("lastName")} />
          <FormFieldError message={errors.lastName?.message} />
        </div>
      </div>

      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" {...register("email")} />
        <FormFieldError message={errors.email?.message} />
      </div>

      <div>
        <Label htmlFor="mobileNumber">Mobile (+91XXXXXXXXXX)</Label>
        <Input id="mobileNumber" placeholder="+919876543210" {...register("mobileNumber")} />
        <FormFieldError message={errors.mobileNumber?.message} />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="password">Password</Label>
          <PasswordInput id="password" autoComplete="new-password" {...register("password")} />
          <FormFieldError message={errors.password?.message} />
        </div>
        <div>
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <PasswordInput id="confirmPassword" autoComplete="new-password" {...register("confirmPassword")} />
          <FormFieldError message={errors.confirmPassword?.message} />
        </div>
      </div>

      <div>
        <Label htmlFor="collegeId">College</Label>
        <select
          id="collegeId"
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          disabled={loadingOptions}
          defaultValue=""
          {...register("collegeId")}
        >
          <option value="">{loadingOptions ? "Loading colleges…" : "Select your college"}</option>
          {colleges.map((c) => (
            <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
          ))}
        </select>
        <FormFieldError message={errors.collegeId?.message} />
        <div className="mt-1.5">
          <button
            type="button"
            onClick={() => setShowCollegeRequest((prev) => !prev)}
            className="text-xs font-medium text-primary hover:underline"
          >
            {showCollegeRequest
              ? "Hide college request form"
              : "Can't find your college? Request to add it"}
          </button>
        </div>

        {showCollegeRequest && (
          <div className="mt-3 rounded-lg border bg-muted/40 p-4 space-y-3">
            <p className="text-xs font-semibold text-foreground">
              Request College Addition (Admin will review &amp; add it)
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <Input
                placeholder="College Name *"
                value={reqCollege.name}
                onChange={(e) =>
                  setReqCollege((s) => ({ ...s, name: e.target.value }))
                }
              />
              <Input
                placeholder="College Code (optional, e.g. PICT)"
                value={reqCollege.code}
                onChange={(e) =>
                  setReqCollege((s) => ({
                    ...s,
                    code: e.target.value.toUpperCase(),
                  }))
                }
              />
              <Input
                placeholder="City *"
                value={reqCollege.city}
                onChange={(e) =>
                  setReqCollege((s) => ({ ...s, city: e.target.value }))
                }
              />
              <Input
                placeholder="State *"
                value={reqCollege.state}
                onChange={(e) =>
                  setReqCollege((s) => ({ ...s, state: e.target.value }))
                }
              />
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={reqSubmitting}
                onClick={async () => {
                  if (
                    !reqCollege.name.trim() ||
                    !reqCollege.city.trim() ||
                    !reqCollege.state.trim()
                  ) {
                    toast.error("Please enter college name, city, and state.");
                    return;
                  }
                  setReqSubmitting(true);
                  try {
                    const first = getValues("firstName");
                    const last = getValues("lastName");
                    const email = getValues("email");
                    const res = await submitCollegeRequest({
                      name: reqCollege.name.trim(),
                      code: reqCollege.code.trim(),
                      city: reqCollege.city.trim(),
                      state: reqCollege.state.trim(),
                      requester_name: `${first} ${last}`.trim(),
                      ...(email?.includes("@") ? { requester_email: email } : {}),
                    });
                    toast.success(res.message);
                    setReqCollege({ name: "", code: "", city: "", state: "" });
                    setShowCollegeRequest(false);
                  } catch (err) {
                    toast.error(toApiError(err).message ?? "Failed to submit college request.");
                  } finally {
                    setReqSubmitting(false);
                  }
                }}
              >
                {reqSubmitting ? "Submitting…" : "Submit College Request"}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="degree">Degree</Label>
          <Input id="degree" placeholder="B.Tech" {...register("degree")} />
          <FormFieldError message={errors.degree?.message} />
        </div>
        <div>
          <Label htmlFor="branch">Branch</Label>
          <Input id="branch" placeholder="Computer Science" {...register("branch")} />
          <FormFieldError message={errors.branch?.message} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="currentYear">Year</Label>
          <Input id="currentYear" type="number" min={1} max={5} {...register("currentYear")} />
          <FormFieldError message={errors.currentYear?.message} />
        </div>
        <div>
          <Label htmlFor="currentSemester">Semester</Label>
          <Input id="currentSemester" type="number" min={1} max={10} {...register("currentSemester")} />
          <FormFieldError message={errors.currentSemester?.message} />
        </div>
        <div>
          <Label htmlFor="graduationYear">Grad. year</Label>
          <Input id="graduationYear" type="number" min={2025} max={2032} {...register("graduationYear")} />
          <FormFieldError message={errors.graduationYear?.message} />
        </div>
      </div>

      <div>
        <Label htmlFor="internshipProgramId">Internship program</Label>
        <select
          id="internshipProgramId"
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          disabled={loadingOptions}
          defaultValue=""
          {...register("internshipProgramId")}
        >
          <option value="">{loadingOptions ? "Loading programs…" : "Select a program"}</option>
          {programs.map((p) => (
            <option key={p.id} value={p.id}>{p.title}</option>
          ))}
        </select>
        <FormFieldError message={errors.internshipProgramId?.message} />
      </div>

      <div>
        <Label htmlFor="referralCode">Referral code (optional)</Label>
        <Input
          id="referralCode"
          placeholder="e.g. NXL-A7K29P"
          {...register("referralCode")}
        />
        {appliedRef && (
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            Invite link applied: <span className="font-mono font-semibold">{appliedRef}</span>
          </p>
        )}
        <FormFieldError message={errors.referralCode?.message} />
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting || loadingOptions}>
        {isSubmitting ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}