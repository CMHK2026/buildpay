import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { Plus, AlertTriangle } from "lucide-react";

const STATUS_LABEL: Record<string, { label: string; variant: "default" | "secondary" | "warning" | "success" | "destructive" | "info" | "outline" }> = {
  DRAFT: { label: "Draft", variant: "secondary" },
  PENDING_PAYMENT: { label: "Awaiting Payment", variant: "warning" },
  ACTIVE: { label: "Active", variant: "info" },
  COMPLETED: { label: "Completed", variant: "success" },
  DISPUTED: { label: "Disputed", variant: "destructive" },
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");

  const isContractor = session.user.role === "CONTRACTOR";

  const jobs = await prisma.job.findMany({
    where: isContractor
      ? { contractorId: session.user.id }
      : { clientId: session.user.id },
    include: {
      milestones: true,
      contractor: { select: { name: true, email: true } },
      client: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/" className="font-bold text-xl text-blue-600">BuildPay</Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              {session.user.name ?? session.user.email}
              <span className="ml-2 text-xs bg-gray-100 px-2 py-0.5 rounded-full">
                {isContractor ? "Builder" : "Client"}
              </span>
            </span>
            {isContractor && !session.user.stripeOnboarded && (
              <Button size="sm" variant="outline" asChild>
                <Link href="/onboarding/stripe">Setup payments</Link>
              </Button>
            )}
            {isContractor && (
              <Button size="sm" asChild>
                <Link href="/jobs/new">
                  <Plus className="w-4 h-4" /> New job
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {/* Stripe setup banner */}
        {isContractor && !session.user.stripeOnboarded && (
          <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium text-yellow-800">Complete your payment setup</p>
              <p className="text-sm text-yellow-700 mt-1">
                You need to connect a Stripe account before you can send job invites and receive payments.
              </p>
              <Button size="sm" className="mt-3" asChild>
                <Link href="/onboarding/stripe">Set up payments</Link>
              </Button>
            </div>
          </div>
        )}

        <h1 className="text-2xl font-semibold mb-6">
          {isContractor ? "Your jobs" : "Your contracts"}
        </h1>

        {jobs.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <p className="text-lg">No jobs yet.</p>
            {isContractor && (
              <Button className="mt-4" asChild>
                <Link href="/jobs/new">Create your first job</Link>
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => {
              const released = job.milestones.filter((m) => m.status === "RELEASED").length;
              const total = job.milestones.length;
              const s = STATUS_LABEL[job.status] ?? { label: job.status, variant: "secondary" as const };

              return (
                <Link key={job.id} href={`/jobs/${job.id}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-lg">{job.title}</CardTitle>
                        <Badge variant={s.variant}>{s.label}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>
                          {isContractor
                            ? `Client: ${job.client?.name ?? job.clientEmail ?? "—"}`
                            : `Builder: ${job.contractor.name ?? job.contractor.email}`}
                        </span>
                        <span className="font-medium text-foreground">
                          {formatCurrency(job.totalAmount)}
                        </span>
                      </div>
                      {total > 0 && (
                        <div className="mt-3">
                          <div className="flex justify-between text-xs text-muted-foreground mb-1">
                            <span>Progress</span>
                            <span>{released}/{total} milestones</span>
                          </div>
                          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full transition-all"
                              style={{ width: total > 0 ? `${(released / total) * 100}%` : "0%" }}
                            />
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
