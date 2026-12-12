import { AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface AwaitingEndpointCardProps {
  title?: string;
  endpoint: string;
  description?: string;
}

export function AwaitingEndpointCard({
  title = "Awaiting backend endpoint",
  endpoint,
  description = "This view is wired for the upcoming backend API and will populate automatically once the endpoint is shipped.",
}: AwaitingEndpointCardProps) {
  return (
    <Card className="border-amber-500/35 bg-amber-500/5">
      <CardContent className="flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h3 className="font-display text-base font-semibold">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
          <p className="text-xs text-muted-foreground pt-1">
            Expected endpoint:{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
              {endpoint}
            </code>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
