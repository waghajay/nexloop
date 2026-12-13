"use client";

import * as React from "react";
import { Award, CheckCircle2, Copy, Gift, Share2, Sparkles, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  StudentService,
  type StudentReferralOverview,
} from "@/services/student-service";

const TIER_LABELS: Record<string, string> = {
  pending: "Pending Payment",
  unlock_milestone: "1st Referral — Incentives Unlocked",
  tier_5pct: "2nd–5th Referral (5%)",
  tier_10pct: "6th–10th Referral (10%)",
  exclusive_manual: "11+ Exclusive Reward",
};

export default function StudentReferralsPage() {
  const [data, setData] = React.useState<StudentReferralOverview | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await StudentService.getMyReferrals();
      setData(res);
    } catch {
      setError("Could not load referral details.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied!`);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardContent className="py-10 text-center space-y-3">
          <p className="text-sm text-destructive">{error ?? "Unavailable"}</p>
          <Button variant="outline" size="sm" onClick={loadData}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">
          Referral &amp; Rewards Program
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Invite peers to NEXLOOP EduTech internships and unlock tiered fee
          incentives.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Qualified Referrals"
          value={String(data.qualified_referrals)}
          hint={`${data.total_referrals} total signups`}
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="Incentive Status"
          value={data.incentive_unlocked ? "Unlocked" : "Locked"}
          hint={data.current_tier_label}
          icon={<Sparkles className="h-5 w-5" />}
        />
        <StatCard
          label="Total Earned"
          value={`₹${data.total_earned}`}
          hint={`Pending payout: ₹${data.pending_payout}`}
          icon={<Gift className="h-5 w-5" />}
        />
        <StatCard
          label="Paid Out"
          value={`₹${data.paid_out}`}
          hint="Processed by NEXLOOP team"
          icon={<Award className="h-5 w-5" />}
        />
      </div>

      {/* Share Referral Code */}
      <Card>
        <CardHeader>
          <CardTitle>Your Personal Referral Code</CardTitle>
          <CardDescription>
            Share your code or invite link. Referrals qualify once your friend
            completes their payment.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1 rounded-lg border bg-muted/40 px-4 py-3 font-mono text-lg font-bold tracking-wider">
              {data.referral_code}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => copyText(data.referral_code, "Referral code")}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy Code
              </Button>
              <Button
                type="button"
                onClick={() => copyText(data.share_url, "Invite link")}
              >
                <Share2 className="mr-2 h-4 w-4" />
                Copy Invite Link
              </Button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4 pt-2">
            {[
              {
                title: "1st Referral",
                desc: "Unlocks your referral incentives",
                active: data.qualified_referrals >= 1,
              },
              {
                title: "2nd – 5th Referrals",
                desc: "5% incentive on referred fees",
                active: data.qualified_referrals >= 2,
              },
              {
                title: "6th – 10th Referrals",
                desc: "10% incentive on referred fees",
                active: data.qualified_referrals >= 6,
              },
              {
                title: "11+ Referrals",
                desc: "Exclusive undisclosed rewards (team outreach)",
                active: data.qualified_referrals > 10,
              },
            ].map((tier) => (
              <div
                key={tier.title}
                className={`rounded-lg border p-3.5 text-xs space-y-1 ${
                  tier.active
                    ? "border-primary/50 bg-primary/5"
                    : "bg-background"
                }`}
              >
                <div className="flex items-center justify-between font-semibold text-foreground">
                  <span>{tier.title}</span>
                  {tier.active && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                  )}
                </div>
                <p className="text-muted-foreground">{tier.desc}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Referral History */}
      <Card>
        <CardHeader>
          <CardTitle>Your Referrals</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {data.referrals.length === 0 ? (
            <EmptyState
              icon={<Gift className="h-5 w-5" />}
              title="No referrals yet"
              description="Share your referral code with friends to unlock your incentives."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Friend</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Installments</TableHead>
                  <TableHead>Tier</TableHead>
                  <TableHead>Reward / Balance Due</TableHead>
                  <TableHead>Payout Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.referrals.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {r.referred_name}
                    </TableCell>
                    <TableCell>
                      <StatusPill
                        status={r.status === "qualified" ? "paid" : "pending"}
                        label={r.status}
                      />
                    </TableCell>
                    <TableCell className="text-xs whitespace-nowrap">
                      <span>1st: {r.first_installment_paid ? "Paid" : "Pending"}</span>
                      <span className="mx-1.5 text-muted-foreground">·</span>
                      <span>2nd: {r.second_installment_paid ? "Paid" : "Pending"}</span>
                    </TableCell>
                    <TableCell className="text-xs whitespace-nowrap">
                      {TIER_LABELS[r.tier] ?? r.tier}
                    </TableCell>
                    <TableCell className="font-medium whitespace-nowrap text-xs">
                      {r.tier === "exclusive_manual" ? (
                        "Exclusive (Team Contact)"
                      ) : (
                        <div>
                          <div>Total: ₹{r.reward_amount}</div>
                          {Number(r.paid_out_amount) > 0 &&
                            Number(r.remaining_payout_amount) > 0 && (
                              <div className="text-[11px] text-amber-600 dark:text-amber-400">
                                Paid ₹{r.paid_out_amount} · Due ₹{r.remaining_payout_amount}
                              </div>
                            )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs capitalize whitespace-nowrap">
                      {r.payout_status.replaceAll("_", " ")}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(r.created_at).toLocaleDateString("en-IN")}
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
