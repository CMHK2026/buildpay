import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const job = await prisma.job.findUnique({
    where: { id },
    include: {
      milestones: { orderBy: { order: "asc" } },
      contractor: { select: { id: true, name: true, email: true, stripeOnboarded: true } },
      client: { select: { id: true, name: true, email: true } },
      notifications: {
        where: { userId: session.user.id, read: false },
        orderBy: { createdAt: "desc" },
        take: 5,
      },
    },
  });

  if (!job) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const isContractor = session.user.id === job.contractorId;
  const isClient = session.user.id === job.clientId;

  if (!isContractor && !isClient) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  return NextResponse.json(job);
}
