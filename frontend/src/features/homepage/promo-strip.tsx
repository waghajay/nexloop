import Link from "next/link";
import { ArrowRight, GraduationCap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatRupees } from "@/lib/utils";
import { PROGRAM_FEES } from "@/features/internships/homepage-programs";

export function PromoStrip() {
  return (
    <section className="border-y bg-muted/30">
      <div className="container flex flex-col gap-6 py-6 lg:flex-row lg:items-center lg:justify-between">
        
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Badge variant="promo" className="w-fit h-fit py-1">
            Internship Fee
          </Badge>
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Pay in two easy installments
            </p>
            <p className="flex items-baseline gap-2 mt-1">
              <span className="font-display text-3xl font-extrabold">
                {formatRupees(PROGRAM_FEES.total)}
              </span>
              <span className="text-sm text-muted-foreground">total</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatRupees(PROGRAM_FEES.firstInstallment)} after email verification ·{" "}
              {formatRupees(PROGRAM_FEES.secondInstallment)} when the second-installment window opens
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 text-sm text-muted-foreground bg-muted/60 p-4 rounded-lg lg:bg-transparent lg:p-0">
          <GraduationCap className="h-5 w-5 text-primary hidden sm:block" />
          <span>Designed for students · Mentor-led · Project-based</span>
          <Link
            href="/internships"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline mt-2 sm:mt-0 sm:ml-4"
          >
            View programs <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        
      </div>
    </section>
  );
}