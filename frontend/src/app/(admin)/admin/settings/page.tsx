"use client";

import * as React from "react";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusPill } from "@/components/dashboard/status-pill";
import { loadAdminAccounts } from "@/features/admin/loaders";
import { createAdminAccount } from "@/services/admin-service";
import { useAuthStore } from "@/store/auth-store";
import { ChangePasswordForm } from "@/components/forms/change-password-form";
import { toApiError } from "@/lib/api";
import type { AdminAccountItem } from "@/types/admin";

export default function AdminSettingsPage() {
  const email = useAuthStore((s) => s.email);
  const [accounts, setAccounts] = React.useState<AdminAccountItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [open, setOpen] = React.useState(false);

  const [newEmail, setNewEmail] = React.useState("");
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const fetchAccounts = React.useCallback(async () => {
    setLoading(true);
    try {
      const list = await loadAdminAccounts();
      setAccounts(list);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchAccounts();
  }, [fetchAccounts]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createAdminAccount({
        email: newEmail.trim(),
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        password,
        admin_level: "admin",
      });
      toast.success("Admin account created");
      setNewEmail("");
      setFirstName("");
      setLastName("");
      setPassword("");
      setOpen(false);
      await fetchAccounts();
    } catch (err) {
      const apiErr = toApiError(err);
      toast.error(apiErr.message ?? apiErr.detail ?? "Could not create admin");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Admin Account</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Signed-in administrator identity
            </p>
          </div>
          <Badge variant="secondary">Admin</Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5 max-w-md">
            <Label htmlFor="adminEmail">Email</Label>
            <Input id="adminEmail" value={email ?? ""} disabled readOnly />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Update Password</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Change your administrator account password.
          </p>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 gap-4">
          <div>
            <CardTitle>Administrator Accounts</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Manage staff accounts with access to the admin portal
            </p>
          </div>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button type="button" size="sm">
                <UserPlus className="mr-2 h-4 w-4" />
                Add Admin
              </Button>
            </DialogTrigger>
            <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create Admin Account</DialogTitle>
                <DialogDescription>
                  Grant administrator access to a team member.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="adminFirst">First name</Label>
                    <Input
                      id="adminFirst"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="adminLast">Last name</Label>
                    <Input
                      id="adminLast"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="newAdminEmail">Email</Label>
                  <Input
                    id="newAdminEmail"
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="newAdminPassword">Password</Label>
                  <Input
                    id="newAdminPassword"
                    type="password"
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <DialogFooter className="gap-2 sm:gap-0">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? "Creating…" : "Create Admin"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent className="overflow-x-auto">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((acc) => (
                  <TableRow key={acc.id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {`${acc.first_name} ${acc.last_name}`.trim() || "Admin"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {acc.email}
                    </TableCell>
                    <TableCell className="capitalize whitespace-nowrap">
                      {acc.admin_level.replace("_", " ")}
                    </TableCell>
                    <TableCell>
                      <StatusPill
                        status={acc.is_active ? "available" : "not_available"}
                        label={acc.is_active ? "Active" : "Inactive"}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
