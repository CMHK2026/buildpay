import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export async function POST() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "CONTRACTOR") {
    return NextResponse.json({ error: "Only contractors can onboard." }, { status: 403 });
  }

  let stripeAccountId = session.user.stripeOnboarded
    ? (await prisma.user.findUnique({ where: { id: session.user.id }, select: { stripeAccountId: true } }))?.stripeAccountId
    : null;

  // Create Connect Express account if needed
  if (!stripeAccountId) {
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user?.stripeAccountId) {
      const account = await stripe.accounts.create({
        type: "express",
        country: "AU",
        email: session.user.email!,
        capabilities: {
          transfers: { requested: true },
        },
      });
      stripeAccountId = account.id;
      await prisma.user.update({
        where: { id: session.user.id },
        data: { stripeAccountId: account.id },
      });
    } else {
      stripeAccountId = user.stripeAccountId;
    }
  }

  const accountLink = await stripe.accountLinks.create({
    account: stripeAccountId!,
    refresh_url: `${APP_URL}/onboarding/stripe?refresh=true`,
    return_url: `${APP_URL}/onboarding/stripe?success=true`,
    type: "account_onboarding",
  });

  return NextResponse.json({ url: accountLink.url });
}

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { stripeAccountId: true, stripeOnboarded: true },
  });

  if (!user?.stripeAccountId) {
    return NextResponse.json({ onboarded: false });
  }

  const account = await stripe.accounts.retrieve(user.stripeAccountId);
  const onboarded = !!(account.details_submitted && account.charges_enabled);

  if (onboarded && !user.stripeOnboarded) {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { stripeOnboarded: true },
    });
  }

  return NextResponse.json({ onboarded });
}
