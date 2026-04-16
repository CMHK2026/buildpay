import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { verifyInviteToken, formatCurrency } from "@/lib/utils";
import { PaymentForm } from "@/components/jobs/payment-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default async function PayPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const session = await auth();
  const { id: jobId } = await params;
  const { token } = await searchParams;

  // Verify invite token if present
  if (token) {
    const payload = await verifyInviteToken(token);
    if (!payload || payload.jobId !== jobId) {
      redirect(`/auth/signup?jobToken=${token}&email=${encodeURIComponent(payload?.email ?? "")}`);
    }
    // If not logged in, redirect to signup with pre-filled info
    if (!session?.user) {
      redirect(`/auth/signup?jobToken=${token}&email=${encodeURIComponent(payload.email)}`);
    }
  } else if (!session?.user) {
    redirect(`/auth/signin?callbackUrl=/jobs/${jobId}/pay`);
  }

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    include: {
      milestones: { orderBy: { order: "asc" } },
      contractor: { select: { name: true, email: true } },
    },
  });

  if (!job) notFound();

  // Allow access if user is the client or their email matches
  const canAccess =
    session?.user?.id === job.clientId ||
    session?.user?.email === job.clientEmail;

  if (!canAccess) redirect("/dashboard");

  if (job.status === "ACTIVE" || job.status === "COMPLETED") {
    redirect(`/jobs/${jobId}`);
  }

  if (job.status !== "PENDING_PAYMENT") {
    redirect(`/jobs/${jobId}`);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <span className="font-bold text-xl text-blue-600">BuildPay</span>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">{job.title}</h1>
          <p className="text-muted-foreground mt-1">
            By {job.contractor.name ?? job.contractor.email}
          </p>
        </div>

        {/* Escrow explanation */}
        <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <ShieldCheck className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
          <div>
            <p className="font-medium text-blue-900 text-sm">Your funds are protected</p>
            <p className="text-sm text-blue-700 mt-0.5">
              Your payment is held in escrow. Funds are only released to the builder when you approve each milestone.
            </p>
          </div>
        </div>

        {/* Milestone breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payment milestones</CardTitle>
            <CardDescription>You control when each payment is released</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {job.milestones.map((m) => (
              <div key={m.id} className="flex justify-between items-center text-sm">
                <span>{m.title}</span>
                <span className="font-medium">{formatCurrency(m.amount)}</span>
              </div>
            ))}
            <div className="border-t pt-3 flex justify-between font-semibold">
              <span>Total deposit</span>
              <span>{formatCurrency(job.totalAmount)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Stripe payment form */}
        <PaymentForm jobId={jobId} totalAmount={job.totalAmount} />
      </main>
    </div>
  );
}
