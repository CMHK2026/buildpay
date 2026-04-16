"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { CheckCircle2, Clock, Circle, Loader2 } from "lucide-react";

interface Milestone {
  id: string;
  title: string;
  description: string | null;
  amount: number;
  order: number;
  status: "PENDING" | "CONTRACTOR_COMPLETE" | "RELEASED";
  completedAt: Date | string | null;
  approvedAt: Date | string | null;
}

interface MilestoneListProps {
  milestones: Milestone[];
  jobId: string;
  jobStatus: string;
  isContractor: boolean;
  isClient: boolean;
}

export function MilestoneList({
  milestones,
  jobId,
  jobStatus,
  isContractor,
  isClient,
}: MilestoneListProps) {
  const [localMilestones, setLocalMilestones] = useState(milestones);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const frozen = jobStatus === "DISPUTED" || jobStatus === "COMPLETED" || jobStatus === "DRAFT" || jobStatus === "PENDING_PAYMENT";

  async function markComplete(milestoneId: string) {
    setError("");
    setLoadingId(milestoneId);
    const res = await fetch(`/api/milestones/${milestoneId}/complete`, { method: "POST" });
    const data = await res.json();
    setLoadingId(null);
    if (!res.ok) { setError(data.error ?? "Failed."); return; }
    setLocalMilestones((prev) => prev.map((m) => m.id === milestoneId ? { ...m, status: "CONTRACTOR_COMPLETE" } : m));
  }

  async function approve(milestoneId: string) {
    setError("");
    setLoadingId(milestoneId);
    const res = await fetch(`/api/milestones/${milestoneId}/approve`, { method: "POST" });
    const data = await res.json();
    setLoadingId(null);
    if (!res.ok) { setError(data.error ?? "Failed."); return; }
    setLocalMilestones((prev) => prev.map((m) => m.id === milestoneId ? { ...m, status: "RELEASED" } : m));
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-2">{error}</p>
      )}
      {localMilestones.map((m) => (
        <Card key={m.id} className={m.status === "RELEASED" ? "opacity-75" : ""}>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-start gap-3">
              {/* Status icon */}
              <div className="mt-0.5 shrink-0">
                {m.status === "RELEASED" && <CheckCircle2 className="w-5 h-5 text-green-500" />}
                {m.status === "CONTRACTOR_COMPLETE" && <Clock className="w-5 h-5 text-yellow-500" />}
                {m.status === "PENDING" && <Circle className="w-5 h-5 text-gray-300" />}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{m.title}</p>
                    {m.description && <p className="text-sm text-muted-foreground mt-0.5">{m.description}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold">{formatCurrency(m.amount)}</p>
                    <StatusBadge status={m.status} />
                  </div>
                </div>

                {/* Actions */}
                {!frozen && (
                  <div className="mt-3">
                    {isContractor && m.status === "PENDING" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markComplete(m.id)}
                        disabled={loadingId === m.id}
                      >
                        {loadingId === m.id && <Loader2 className="w-3 h-3 animate-spin" />}
                        Mark complete
                      </Button>
                    )}
                    {isContractor && m.status === "CONTRACTOR_COMPLETE" && (
                      <p className="text-sm text-yellow-700 bg-yellow-50 rounded px-2 py-1 inline-block">
                        Waiting for client approval…
                      </p>
                    )}
                    {isClient && m.status === "CONTRACTOR_COMPLETE" && (
                      <Button
                        size="sm"
                        onClick={() => approve(m.id)}
                        disabled={loadingId === m.id}
                      >
                        {loadingId === m.id && <Loader2 className="w-3 h-3 animate-spin" />}
                        Release {formatCurrency(m.amount)}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "RELEASED") return <Badge variant="success" className="mt-1 text-xs">Paid</Badge>;
  if (status === "CONTRACTOR_COMPLETE") return <Badge variant="warning" className="mt-1 text-xs">Awaiting approval</Badge>;
  return <Badge variant="secondary" className="mt-1 text-xs">Pending</Badge>;
}
