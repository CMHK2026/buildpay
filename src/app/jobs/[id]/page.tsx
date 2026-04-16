import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MilestoneList } from "@/components/jobs/milestone-list";
import { formatCurrency } from "@/lib/utils";
import { ArrowLeft, AlertTriangle, Send } from "lucide-react";
import { InviteButton } from "@/components/jobs/invite-button";
import { DisputeButton } from "@/components/jobs/dispute-button";

const STATUS_LABEL: Record<string, { label: string; variant: "default" | "secondary" | "warning" | "success" | "destructive" | "info" | "outline" }> = {
  DRAFT: { label: "Draft", variant: "secondary" },
  PENDING_PAYMENT: { label: "Awaiting Payment", variant: "warning" },
  ACTIVE: { label: "Active", variant: "info" },
  COMPLETED: { label: "Completed", variant: "success" },
  DISPUTED: { label: "Disputed", variant: "destructive" },
};

export default async function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");

  const { id } = await params;

  const job = await prisma.job.findUnique({
    where: { id },
    include: {
      milestones: { orderBy: { order: "asc" } },
      contractor: { select: { id: true, name: true, email: true, stripeOnboarded: true } },
      client: { select: { id: true, name: true, email: true } },
    },
  });

  if (!job) notFound();

  const isContractor = session.user.id === job.contractorId;
  const isClient = session.user.id === job.clientId;

  if (!isContractor && !isClient) redirect("/dashboard");

  const s = STATUS_LABEL[job.status] ?? { label: job.status, variant: "secondary" as const };
  const releasedCount = job.milestones.filter((m) => m.status === "RELEASED").length;
  const totalCount = job.milestones.length;
  const escrowBalance = job.amountDeposited - job.amountReleased - job.amountRefunded;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center gap-4">
          <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <span className="font-bold text-xl text-blue-600">BuildPay</span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        {/* Job header */}
        <div>
          <div className="flex items-start justify-between mb-2">
            <h1 className="text-2xl font-semibold">{job.title}</h1>
            <Badge variant={s.variant}>{s.label}</Badge>
          </div>
          {job.description && <p className="text-muted-foreground">{job.description}</p>}
        </div>

        {/* Disputed banner */}
        {job.status === "DISPUTED" && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium text-red-800">This job has a dispute</p>
              <p className="text-sm text-red-700 mt-1">
                All actions are frozen. The BuildPay team will contact you to resolve this.
              </p>
            </div>
          </div>
        )}

        {/* Contractor: Stripe not set up warning */}
        {isContractor && !job.contractor.stripeOnboarded && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium text-yellow-800">Payment account not set up</p>
              <p className="text-sm text-yellow-700 mt-1">
                Connect Stripe before sending invites or receiving payments.
              </p>
              <Button size="sm" className="mt-2" asChild>
                <Link href="/onboarding/stripe">Set up payments</Link>
              </Button>
            </div>
          </div>
        )}

        {/* Client: pay CTA */}
        {isClient && job.status === "PENDING_PAYMENT" && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="font-medium text-blue-900 mb-1">Your payment is needed to start this job</p>
            <p className="text-sm text-blue-700 mb-3">
              Funds will be held securely in escrow until you approve each milestone.
            </p>
            <Button asChild>
              <Link href={`/jobs/${job.id}/pay`}>
                <Send className="w-4 h-4" /> Deposit {formatCurrency(job.totalAmount)}
              </Link>
            </Button>
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground mb-1">Total</p>
              <p className="font-semibold">{formatCurrency(job.totalAmount)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground mb-1">In Escrow</p>
              <p className="font-semibold">{formatCurrency(escrowBalance)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground mb-1">Released</p>
              <p className="font-semibold">{formatCurrency(job.amountReleased)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground mb-1">Milestones</p>
              <p className="font-semibold">{releasedCount}/{totalCount}</p>
            </CardContent>
          </Card>
        </div>

        {/* Parties */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Parties</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Builder</span>
              <span>{job.contractor.name ?? job.contractor.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Client</span>
              <span>{job.client?.name ?? job.clientEmail ?? "—"}</span>
            </div>
          </CardContent>
        </Card>

        {/* Milestones */}
        <div>
          <h2 className="font-semibold text-lg mb-3">Milestones</h2>
          <MilestoneList
            milestones={job.milestones}
            jobId={job.id}
            jobStatus={job.status}
            isContractor={isContractor}
            isClient={isClient}
          />
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 pt-2">
          {isContractor && job.status === "DRAFT" && job.contractor.stripeOnboarded && (
            <InviteButton jobId={job.id} clientEmail={job.clientEmail ?? ""} />
          )}
          {(isContractor || isClient) && (job.status === "ACTIVE" || job.status === "PENDING_PAYMENT") && (
            <DisputeButton jobId={job.id} />
          )}
        </div>
      </main>
    </div>
  );
}
