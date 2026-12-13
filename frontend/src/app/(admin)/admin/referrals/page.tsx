"use client";

import * as React from "react";
import {
  Award,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Gift,
  Plus,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusPill } from "@/components/dashboard/status-pill";
import { EmptyState } from "@/components/dashboard/empty-state";
import {
  createCentralReferralCode,
  fetchAdminReferralOverview,
  toggleCentralReferralCode,
  updateReferralPayout,
  type AdminReferralOverview,
} from "@/services/admin-service";
import { toApiError } from "@/lib/api";

function exportReferralsCsv(items: AdminReferralOverview["items"]): void {
  const header = [
    "ID",
    "Type",
    "Code Used",
    "Referrer",
    "Referrer Email",
    "Referred Student",
    "Referred Email",
    "Status",
    "Rank",
    "Tier",
    "Paid Amount (INR)",
    "Reward (INR)",
    "Payout Status",
    "Created At",
  ];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [
    header.join(","),
    ...items.map((r) =>
      [
        r.id,
        r.referral_type,
        r.code_used,
        r.referrer_name,
        r.referrer_email,
        r.referred_name,
        r.referred_email,
        r.status,
        r.qualified_rank ?? "",
        r.tier,
        r.qualified_paid_amount,
        r.reward_amount,
        r.payout_status,
        r.created_at,
      ]
        .map(esc)
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `nexloop-referrals-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function AdminReferralsPage() {
  const [data, setData] = React.useState<AdminReferralOverview | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [typeFilter, setTypeFilter] = React.useState<string>("all");
  const [payoutFilter, setPayoutFilter] = React.useState<string>("all");
  const [selectedRankUser, setSelectedRankUser] = React.useState<
    AdminReferralOverview["user_wise"][number] | null
  >(null);

  const [newCode, setNewCode] = React.useState({
    code: "",
    title: "",
    description: "",
    max_uses: "",
  });
  const [creating, setCreating] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminReferralOverview({
        referral_type: typeFilter,
        payout_status: payoutFilter,
      });
      setData(res);
    } catch {
      toast.error("Could not load referral overview.");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, payoutFilter]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateCentralCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.code.trim() || !newCode.title.trim()) {
      toast.error("Code and title are required.");
      return;
    }
    setCreating(true);
    try {
      await createCentralReferralCode({
        code: newCode.code.trim().toUpperCase(),
        title: newCode.title.trim(),
        description: newCode.description.trim(),
        max_uses: newCode.max_uses ? Number(newCode.max_uses) : null,
      });
      toast.success("Central referral code created!");
      setNewCode({ code: "", title: "", description: "", max_uses: "" });
      await loadData();
    } catch (err) {
      toast.error(toApiError(err).message ?? "Failed to create referral code.");
    } finally {
      setCreating(false);
    }
  };

  const handleToggleCentral = async (id: number) => {
    try {
      await toggleCentralReferralCode(id);
      toast.success("Updated central code status.");
      await loadData();
    } catch {
      toast.error("Could not toggle code.");
    }
  };

  const handlePayoutAction = async (
    id: number,
    nextStatus: "paid" | "manual_contacted"
  ) => {
    try {
      await updateReferralPayout(id, { payout_status: nextStatus });
      toast.success(
        nextStatus === "paid"
          ? "Marked as paid out."
          : "Marked exclusive outreach completed."
      );
      await loadData();
    } catch {
      toast.error("Could not update payout status.");
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold">
            Referral &amp; Incentive Management
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage centralized campaign codes, user-wise referral tiers (5% /
            10% / 11+ exclusive), and manual team payouts.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={!data || data.items.length === 0}
          onClick={() => data && exportReferralsCsv(data.items)}
        >
          <Download className="mr-2 h-4 w-4" />
          Export Referrals CSV
        </Button>
      </div>

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Referrals"
              value={String(data.kpis.total_referrals)}
              hint={`${data.kpis.qualified_referrals} qualified`}
              icon={<Users className="h-5 w-5" />}
            />
            <StatCard
              label="Pending Payouts"
              value={`₹${data.kpis.pending_payout_total}`}
              hint="5% & 10% tier rewards"
              icon={<Gift className="h-5 w-5" />}
            />
            <StatCard
              label="Paid Out"
              value={`₹${data.kpis.paid_out_total}`}
              hint="Settled by team"
              icon={<Award className="h-5 w-5" />}
            />
            <StatCard
              label="11+ Exclusive Outreach"
              value={String(data.kpis.exclusive_pending_count)}
              hint="Awaiting manual team contact"
              icon={<Sparkles className="h-5 w-5" />}
            />
          </div>

          {/* Centralized Admin Referral Codes */}
          <Card>
            <CardHeader>
              <CardTitle>Centralized Admin Referral Codes</CardTitle>
              <CardDescription>
                Generate campaign or partner referral codes managed centrally by
                the admin team.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form
                onSubmit={handleCreateCentralCode}
                className="grid gap-3 sm:grid-cols-5 items-end"
              >
                <div className="space-y-1">
                  <Label htmlFor="central-code">Code</Label>
                  <Input
                    id="central-code"
                    placeholder="NXL-CAMPUS26"
                    value={newCode.code}
                    onChange={(e) =>
                      setNewCode((s) => ({
                        ...s,
                        code: e.target.value.toUpperCase(),
                      }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="central-title">Campaign Title</Label>
                  <Input
                    id="central-title"
                    placeholder="MIT Campus Drive"
                    value={newCode.title}
                    onChange={(e) =>
                      setNewCode((s) => ({ ...s, title: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="central-desc">Note (Optional)</Label>
                  <Input
                    id="central-desc"
                    placeholder="Ambassador / Event"
                    value={newCode.description}
                    onChange={(e) =>
                      setNewCode((s) => ({ ...s, description: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="central-max">Max Uses (Optional)</Label>
                  <Input
                    id="central-max"
                    type="number"
                    min={1}
                    placeholder="Unlimited"
                    value={newCode.max_uses}
                    onChange={(e) =>
                      setNewCode((s) => ({ ...s, max_uses: e.target.value }))
                    }
                  />
                </div>
                <Button type="submit" disabled={creating}>
                  <Plus className="mr-2 h-4 w-4" />
                  {creating ? "Creating…" : "Create Code"}
                </Button>
              </form>

              {data.central_codes.length === 0 ? (
                <EmptyState
                  icon={<Gift className="h-5 w-5" />}
                  title="No centralized codes yet"
                  description="Create your first centralized referral code above."
                />
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Uses (Qualified)</TableHead>
                        <TableHead>Revenue</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.central_codes.map((c) => (
                        <TableRow key={c.id}>
                          <TableCell className="font-mono font-semibold whitespace-nowrap">
                            {c.code}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {c.title}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {c.total_uses}
                            {c.max_uses ? ` / ${c.max_uses}` : ""} (
                            {c.qualified_uses} qualified)
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            ₹{c.revenue_generated}
                          </TableCell>
                          <TableCell>
                            <StatusPill
                              status={c.is_active ? "available" : "not_available"}
                              label={c.is_active ? "Active" : "Paused"}
                            />
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            <div className="inline-flex gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  const url = `${window.location.origin}/register?ref=${encodeURIComponent(c.code)}`;
                                  void navigator.clipboard.writeText(url);
                                  toast.success(`Copied invite link for ${c.code}`);
                                }}
                              >
                                <Copy className="mr-1.5 h-3.5 w-3.5" />
                                Copy Link
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleToggleCentral(c.id)}
                              >
                                {c.is_active ? "Pause" : "Activate"}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Rank Leaderboard */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-500" />
                Referral Rank Leaderboard
              </CardTitle>
              <CardDescription>
                Ranked by qualified referrals. Click Details to view phone number
                and email.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {data.user_wise.length === 0 ? (
                <EmptyState
                  icon={<Trophy className="h-5 w-5" />}
                  title="No ranked referrers yet"
                  description="Rankings will appear once students refer peers."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rank</TableHead>
                      <TableHead>User Name</TableHead>
                      <TableHead>Referral Count</TableHead>
                      <TableHead className="text-right">Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.user_wise.map((u, idx) => (
                      <TableRow key={u.user_id}>
                        <TableCell className="font-bold whitespace-nowrap">
                          #{idx + 1}
                        </TableCell>
                        <TableCell className="font-medium whitespace-nowrap">
                          {u.name}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {u.qualified_referrals} qualified ({u.total_referrals} total)
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedRankUser(u)}
                          >
                            <Eye className="mr-1.5 h-3.5 w-3.5" />
                            Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* User-Wise Referral Summary */}
          <Card>
            <CardHeader>
              <CardTitle>User-Wise Referral Summary</CardTitle>
              <CardDescription>
                Per-student referral counts, unlocked status, and incentive
                totals.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {data.user_wise.length === 0 ? (
                <EmptyState
                  icon={<Users className="h-5 w-5" />}
                  title="No user referrals yet"
                  description="User referral performance will appear here once students refer peers."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Qualified / Total</TableHead>
                      <TableHead>Unlocked</TableHead>
                      <TableHead>11+ Exclusive</TableHead>
                      <TableHead>Total Earned</TableHead>
                      <TableHead>Pending Payout</TableHead>
                      <TableHead>Paid Out</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.user_wise.map((u) => (
                      <TableRow key={u.user_id}>
                        <TableCell className="whitespace-nowrap">
                          <div className="font-medium">{u.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {u.email}
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs whitespace-nowrap">
                          {u.referral_code}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {u.qualified_referrals} / {u.total_referrals}
                        </TableCell>
                        <TableCell>
                          <StatusPill
                            status={u.incentive_unlocked ? "paid" : "pending"}
                            label={u.incentive_unlocked ? "Unlocked" : "Locked"}
                          />
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap">
                          {u.exclusive_tier ? "Yes (Contact)" : "No"}
                        </TableCell>
                        <TableCell className="font-medium whitespace-nowrap">
                          ₹{u.total_earned}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          ₹{u.pending_payout}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          ₹{u.paid_out}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* All Referrals & Payout Actions */}
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>All Referral Records</CardTitle>
                <CardDescription>
                  Track every referral, tier, and mark manual payouts or
                  exclusive outreach completed.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
                >
                  <option value="all">All Types</option>
                  <option value="user">User Codes</option>
                  <option value="central">Central Codes</option>
                </select>
                <select
                  value={payoutFilter}
                  onChange={(e) => setPayoutFilter(e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
                >
                  <option value="all">All Payout States</option>
                  <option value="pending">Pending Payout</option>
                  <option value="partially_paid">Partially Paid (Diff Due)</option>
                  <option value="paid">Paid Out</option>
                  <option value="manual_contact_pending">
                    11+ Outreach Pending
                  </option>
                  <option value="manual_contacted">11+ Contacted</option>
                </select>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {data.items.length === 0 ? (
                <EmptyState
                  icon={<Gift className="h-5 w-5" />}
                  title="No referral records"
                  description="No referrals match the selected filters."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Referrer</TableHead>
                      <TableHead>Referred Student</TableHead>
                      <TableHead>Rank / Tier</TableHead>
                      <TableHead>Installments</TableHead>
                      <TableHead>Paid Fee</TableHead>
                      <TableHead>Reward / Balance Due</TableHead>
                      <TableHead>Payout Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.items.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-mono text-xs whitespace-nowrap">
                          {r.code_used}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="text-xs font-medium">
                            {r.referrer_name}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {r.referrer_email}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="text-xs font-medium">
                            {r.referred_name}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {r.referred_email}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap">
                          {r.qualified_rank ? `#${r.qualified_rank} · ` : ""}
                          {r.tier}
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap">
                          <div>1st: {r.first_installment_paid ? "Paid" : "Pending"}</div>
                          <div className="text-muted-foreground">
                            2nd: {r.second_installment_paid ? "Paid" : "Pending"}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap">
                          ₹{r.qualified_paid_amount}
                        </TableCell>
                        <TableCell className="font-medium text-xs whitespace-nowrap">
                          {r.tier === "exclusive_manual" ? (
                            "Exclusive"
                          ) : (
                            <div>
                              <div>Total: ₹{r.reward_amount}</div>
                              {Number(r.paid_out_amount) > 0 && (
                                <div className="text-[11px] text-muted-foreground">
                                  Paid: ₹{r.paid_out_amount}
                                </div>
                              )}
                              {Number(r.remaining_payout_amount) > 0 && (
                                <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                                  Due: ₹{r.remaining_payout_amount}
                                </div>
                              )}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-xs capitalize whitespace-nowrap">
                          {r.payout_status.replaceAll("_", " ")}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          {(r.payout_status === "pending" ||
                            r.payout_status === "partially_paid") && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePayoutAction(r.id, "paid")}
                            >
                              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                              {r.payout_status === "partially_paid"
                                ? `Pay Diff (₹${r.remaining_payout_amount})`
                                : "Mark Paid"}
                            </Button>
                          )}
                          {r.payout_status === "manual_contact_pending" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handlePayoutAction(r.id, "manual_contacted")
                              }
                            >
                              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-primary" />
                              Mark Contacted
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Dialog
        open={selectedRankUser !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedRankUser(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedRankUser?.name}</DialogTitle>
            <DialogDescription>
              Referrer contact and performance details
            </DialogDescription>
          </DialogHeader>
          {selectedRankUser && (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Email</span>
                <span className="font-medium">{selectedRankUser.email}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Phone Number</span>
                <span className="font-medium">
                  {selectedRankUser.mobile_number}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Referral Code</span>
                <span className="font-mono font-semibold">
                  {selectedRankUser.referral_code}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Referrals</span>
                <span className="font-medium">
                  {selectedRankUser.qualified_referrals} qualified /{" "}
                  {selectedRankUser.total_referrals} total
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Pending Payout</span>
                <span className="font-semibold text-primary">
                  ₹{selectedRankUser.pending_payout}
                </span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
