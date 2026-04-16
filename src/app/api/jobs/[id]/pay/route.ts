import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: jobId } = await params;

  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) return NextResponse.json({ error: "Not found." }, { status: 404 });

  if (session.user.id !== job.clientId && session.user.email !== job.clientEmail) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  if (job.status !== "PENDING_PAYMENT") {
    return NextResponse.json({ error: "This job is not awaiting payment." }, { status: 400 });
  }
  if (job.stripePaymentIntentId) {
    // Return existing client secret if already created
    const pi = await stripe.paymentIntents.retrieve(job.stripePaymentIntentId);
    if (pi.status === "requires_payment_method" || pi.status === "requires_confirmation") {
      return NextResponse.json({ clientSecret: pi.client_secret });
    }
  }

  // Create or find Stripe Customer
  let customerId = job.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: session.user.email!,
      name: session.user.name ?? undefined,
      metadata: { userId: session.user.id, jobId },
    });
    customerId = customer.id;
    await prisma.job.update({ where: { id: jobId }, data: { stripeCustomerId: customerId } });
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount: job.totalAmount,
    currency: "aud",
    customer: customerId,
    automatic_payment_methods: { enabled: true },
    capture_method: "automatic",
    metadata: { jobId, type: "escrow_deposit" },
    description: `BuildPay escrow — ${job.title}`,
  });

  await prisma.job.update({
    where: { id: jobId },
    data: {
      stripePaymentIntentId: paymentIntent.id,
      clientId: session.user.id,
    },
  });

  return NextResponse.json({ clientSecret: paymentIntent.client_secret });
}
