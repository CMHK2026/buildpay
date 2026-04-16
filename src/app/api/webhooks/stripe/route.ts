import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import type Stripe from "stripe";

export async function POST(req: Request) {
  const body = await req.text(); // MUST be raw text for signature verification
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature." }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "payment_intent.succeeded": {
        const pi = event.data.object as Stripe.PaymentIntent;
        const jobId = pi.metadata?.jobId;
        if (!jobId) break;

        const job = await prisma.job.findFirst({
          where: { stripePaymentIntentId: pi.id },
        });
        // Idempotent — only process if still PENDING_PAYMENT
        if (!job || job.status !== "PENDING_PAYMENT") break;

        // Expand to get charge ID
        const fullPi = await stripe.paymentIntents.retrieve(pi.id, {
          expand: ["latest_charge"],
        });
        const charge = fullPi.latest_charge as Stripe.Charge | null;

        await prisma.job.update({
          where: { id: job.id },
          data: {
            status: "ACTIVE",
            stripeChargeId: charge?.id ?? null,
            amountDeposited: pi.amount_received,
          },
        });

        // Notify contractor
        await prisma.notification.create({
          data: {
            userId: job.contractorId,
            jobId: job.id,
            message: `Client has deposited ${(pi.amount_received / 100).toFixed(2)} AUD into escrow. Work can now begin!`,
          },
        });
        break;
      }

      case "payment_intent.payment_failed": {
        const pi = event.data.object as Stripe.PaymentIntent;
        const job = await prisma.job.findFirst({
          where: { stripePaymentIntentId: pi.id },
        });
        if (!job || job.status !== "PENDING_PAYMENT") break;

        // Notify contractor
        await prisma.notification.create({
          data: {
            userId: job.contractorId,
            jobId: job.id,
            message: `Client payment failed for job "${job.title}". Awaiting retry.`,
          },
        });
        break;
      }

      case "account.updated": {
        const account = event.data.object as Stripe.Account;
        if (account.details_submitted && account.charges_enabled) {
          await prisma.user.updateMany({
            where: { stripeAccountId: account.id },
            data: { stripeOnboarded: true },
          });
        }
        break;
      }

      case "charge.dispute.created": {
        const dispute = event.data.object as Stripe.Dispute;
        const chargeId = typeof dispute.charge === "string" ? dispute.charge : dispute.charge?.id;
        if (!chargeId) break;

        const job = await prisma.job.findFirst({ where: { stripeChargeId: chargeId } });
        if (!job || job.status === "DISPUTED") break;

        await prisma.job.update({ where: { id: job.id }, data: { status: "DISPUTED" } });

        // Notify both parties
        const notifications = [];
        notifications.push({
          userId: job.contractorId,
          jobId: job.id,
          message: `A Stripe dispute has been opened on job "${job.title}". All actions are frozen.`,
        });
        if (job.clientId) {
          notifications.push({
            userId: job.clientId,
            jobId: job.id,
            message: `A Stripe dispute has been opened on job "${job.title}". All actions are frozen.`,
          });
        }
        await prisma.notification.createMany({ data: notifications });
        break;
      }

      default:
        // Unhandled event — always 200 to prevent Stripe retries
        break;
    }
  } catch (err) {
    console.error("Webhook handler error:", err);
    // Still return 200 so Stripe doesn't retry (we log the error)
  }

  return NextResponse.json({ received: true });
}
