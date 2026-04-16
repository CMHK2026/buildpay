import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const milestoneSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  amount: z.number().int().min(100, "Each milestone must be at least $1.00"),
  order: z.number().int().min(1),
});

const createJobSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  clientEmail: z.string().email(),
  totalAmount: z.number().int().positive(),
  milestones: z.array(milestoneSchema).min(1, "At least one milestone is required"),
});

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const isContractor = session.user.role === "CONTRACTOR";

  const jobs = await prisma.job.findMany({
    where: isContractor
      ? { contractorId: session.user.id }
      : { clientId: session.user.id },
    include: { milestones: { orderBy: { order: "asc" } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(jobs);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "CONTRACTOR") {
    return NextResponse.json({ error: "Only contractors can create jobs." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message ?? "Invalid input." },
      { status: 400 }
    );
  }

  const { title, description, clientEmail, totalAmount, milestones } = parsed.data;

  // Validate milestone sum
  const sum = milestones.reduce((acc, m) => acc + m.amount, 0);
  if (sum !== totalAmount) {
    return NextResponse.json(
      { error: `Milestone amounts ($${(sum / 100).toFixed(2)}) must sum to job total ($${(totalAmount / 100).toFixed(2)}).` },
      { status: 400 }
    );
  }

  // Validate sequential orders
  const orders = milestones.map((m) => m.order).sort((a, b) => a - b);
  if (!orders.every((o, i) => o === i + 1)) {
    return NextResponse.json({ error: "Milestone orders must be sequential starting at 1." }, { status: 400 });
  }

  const job = await prisma.job.create({
    data: {
      title,
      description,
      clientEmail,
      totalAmount,
      currency: "aud",
      contractorId: session.user.id,
      milestones: {
        create: milestones.map((m) => ({
          title: m.title,
          description: m.description,
          amount: m.amount,
          order: m.order,
        })),
      },
    },
    include: { milestones: { orderBy: { order: "asc" } } },
  });

  return NextResponse.json(job, { status: 201 });
}
