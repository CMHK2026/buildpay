import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: milestoneId } = await params;

  const milestone = await prisma.milestone.findUnique({
    where: { id: milestoneId },
    include: { job: true },
  });

  if (!milestone) return NextResponse.json({ error: "Not found." }, { status: 404 });

  if (session.user.id !== milestone.job.contractorId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  if (milestone.job.status !== "ACTIVE") {
    return NextResponse.json({ error: "Job must be active." }, { status: 400 });
  }
  if (milestone.status !== "PENDING") {
    return NextResponse.json({ error: "Milestone is not in PENDING state." }, { status: 400 });
  }

  const updated = await prisma.milestone.update({
    where: { id: milestoneId },
    data: { status: "CONTRACTOR_COMPLETE", completedAt: new Date() },
  });

  // Notify client
  if (milestone.job.clientId) {
    await prisma.notification.create({
      data: {
        userId: milestone.job.clientId,
        jobId: milestone.job.id,
        message: `Milestone "${milestone.title}" has been marked complete. Please review and approve payment.`,
      },
    });
  }

  return NextResponse.json(updated);
}
