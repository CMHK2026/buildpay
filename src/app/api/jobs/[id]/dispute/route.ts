import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sendDisputeAlert } from "@/lib/email";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: jobId } = await params;

  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const isParty = session.user.id === job.contractorId || session.user.id === job.clientId;
  if (!isParty) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  if (!["ACTIVE", "PENDING_PAYMENT"].includes(job.status)) {
    return NextResponse.json({ error: "Cannot raise a dispute on this job." }, { status: 400 });
  }

  await prisma.job.update({ where: { id: jobId }, data: { status: "DISPUTED" } });

  // Notify the other party
  const otherUserId = session.user.id === job.contractorId ? job.clientId : job.contractorId;
  if (otherUserId) {
    await prisma.notification.create({
      data: {
        userId: otherUserId,
        jobId,
        message: `A dispute has been raised on job "${job.title}". All actions are frozen pending resolution.`,
      },
    });
  }

  // Alert operator
  await sendDisputeAlert({
    jobId,
    jobTitle: job.title,
    raisedBy: session.user.email ?? session.user.id,
  });

  return NextResponse.json({ success: true });
}
