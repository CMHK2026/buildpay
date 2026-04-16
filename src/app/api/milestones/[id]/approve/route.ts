import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { stripe, calculateFee } from "@/lib/stripe";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: milestoneId } = await params;

  // Re-fetch everything from DB — never trust client-sent amounts
  const milestone = await prisma.milestone.findUnique({
    where: { id: milestoneId },
    include: {
      job: {
        include: {
          contractor: { select: { stripeAccountId: true, stripeOnboarded: true } },
        },
      },
    },
  });

  if (!milestone) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (session.user.id !== milestone.job.clientId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  if (milestone.job.status !== "ACTIVE") {
    return NextResponse.json({ error: "Job must be active." }, { status: 400 });
  }
  if (milestone.status !== "CONTRACTOR_COMPLETE") {
    return NextResponse.json({ error: "Contractor has not marked this milestone complete." }, { status: 400 });
  }
  if (milestone.stripeTransferId) {
    return NextResponse.json({ error: "This milestone has already been paid." }, { status: 409 });
  }

  const contractor = milestone.job.contractor;
  if (!contractor.stripeOnboarded || !contractor.stripeAccountId) {
    return NextResponse.json({ error: "Contractor has not completed Stripe onboarding." }, { status: 400 });
  }
  if (!milestone.job.stripeChargeId) {
    return NextResponse.json({ error: "Escrow payment not found." }, { status: 400 });
  }

  const fee = calculateFee(milestone.amount);
  const payoutAmount = milestone.amount - fee;

  // Secondary Stripe balance check
  const balance = await stripe.balance.retrieve();
  const available = balance.available.find((b) => b.currency === "aud")?.amount ?? 0;
  if (available < payoutAmount) {
    return NextResponse.json(
      { error: "Funds are not yet available. Please try again in a moment." },
      { status: 503 }
    );
  }

  // Create Stripe Transfer
  const transfer = await stripe.transfers.create(
    {
      amount: payoutAmount,
      currency: "aud",
      destination: contractor.stripeAccountId,
      source_transaction: milestone.job.stripeChargeId,
      metadata: { jobId: milestone.job.id, milestoneId: milestone.id },
    },
    { idempotencyKey: `release-${milestoneId}` }
  );

  // Atomic DB update with double-fire guard
  const updated = await prisma.$transaction(async (tx) => {
    const fresh = await tx.milestone.findUnique({ where: { id: milestoneId } });
    if (fresh?.stripeTransferId) throw new Error("Already released.");

    const m = await tx.milestone.update({
      where: { id: milestoneId },
      data: {
        status: "RELEASED",
        stripeTransferId: transfer.id,
        approvedAt: new Date(),
      },
    });

    await tx.job.update({
      where: { id: milestone.job.id },
      data: { amountReleased: { increment: milestone.amount } },
    });

    // Check if all milestones are now released
    const remaining = await tx.milestone.count({
      where: { jobId: milestone.job.id, status: { not: "RELEASED" } },
    });
    if (remaining === 0) {
      await tx.job.update({ where: { id: milestone.job.id }, data: { status: "COMPLETED" } });
    }

    return m;
  });

  // Notify contractor
  await prisma.notification.create({
    data: {
      userId: milestone.job.contractorId,
      jobId: milestone.job.id,
      message: `Payment of ${(payoutAmount / 100).toFixed(2)} AUD released for milestone "${milestone.title}".`,
    },
  });

  return NextResponse.json(updated);
}
