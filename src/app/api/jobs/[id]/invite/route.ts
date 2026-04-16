import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateInviteToken, formatCurrency } from "@/lib/utils";
import { sendInviteEmail } from "@/lib/email";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: jobId } = await params;

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    include: { contractor: true },
  });

  if (!job) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (session.user.id !== job.contractorId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  if (!job.contractor.stripeOnboarded) {
    return NextResponse.json(
      { error: "Complete Stripe onboarding before sending invites." },
      { status: 400 }
    );
  }
  if (!job.clientEmail) {
    return NextResponse.json({ error: "No client email on this job." }, { status: 400 });
  }
  if (job.status !== "DRAFT") {
    return NextResponse.json({ error: "Invite already sent." }, { status: 400 });
  }

  const token = await generateInviteToken(jobId, job.clientEmail);
  const expiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  // If client already has an account, link them now
  const existingClient = await prisma.user.findUnique({ where: { email: job.clientEmail } });

  await prisma.job.update({
    where: { id: jobId },
    data: {
      status: "PENDING_PAYMENT",
      inviteToken: token,
      inviteTokenExpiry: expiry,
      clientId: existingClient?.id ?? undefined,
    },
  });

  await sendInviteEmail({
    to: job.clientEmail,
    contractorName: job.contractor.name ?? job.contractor.email,
    jobTitle: job.title,
    totalAmount: formatCurrency(job.totalAmount),
    token,
    jobId,
  });

  return NextResponse.json({ success: true });
}
