import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { verifyInviteToken } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["CONTRACTOR", "CLIENT"]),
  jobToken: z.string().optional(),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  }

  const { name, email, password, role, jobToken } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: { name, email, passwordHash, role },
  });

  let redirectTo = "/dashboard";

  // If registering via a job invite token, link user to that job
  if (jobToken && role === "CLIENT") {
    const payload = await verifyInviteToken(jobToken);
    if (payload && payload.email === email) {
      const job = await prisma.job.findFirst({
        where: {
          id: payload.jobId,
          clientEmail: email,
          clientId: null,
          status: "PENDING_PAYMENT",
        },
      });
      if (job) {
        await prisma.job.update({
          where: { id: job.id },
          data: { clientId: user.id },
        });
        redirectTo = `/jobs/${job.id}/pay`;
      }
    }
  }

  return NextResponse.json({ redirectTo }, { status: 201 });
}
