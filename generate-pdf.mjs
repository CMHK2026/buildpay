import PDFDocument from "pdfkit";
import fs from "fs";

const doc = new PDFDocument({
  size: "A4",
  margins: { top: 60, bottom: 60, left: 55, right: 55 },
  info: {
    Title: "BuildPay — Trades Escrow Payment App",
    Author: "BuildPay Team",
    Subject: "Architecture & Setup Guide",
  },
});

const out = fs.createWriteStream("BuildPay-Architecture.pdf");
doc.pipe(out);

const BLUE = "#2563eb";
const DARK = "#111827";
const GRAY = "#6b7280";
const LIGHT_BG = "#f0f4ff";
const GREEN = "#059669";
const YELLOW = "#d97706";

const W = doc.page.width - doc.page.margins.left - doc.page.margins.right;

function heading(text, size = 22) {
  doc.moveDown(0.5);
  doc.fontSize(size).fillColor(BLUE).text(text);
  doc.moveDown(0.2);
  doc.moveTo(doc.x, doc.y).lineTo(doc.x + W, doc.y).strokeColor("#dbeafe").lineWidth(1.5).stroke();
  doc.moveDown(0.5);
}

function subheading(text) {
  doc.moveDown(0.3);
  doc.fontSize(13).fillColor(DARK).text(text, { bold: true });
  doc.moveDown(0.2);
}

function body(text) {
  doc.fontSize(10).fillColor(DARK).text(text, { lineGap: 3 });
}

function bullet(text) {
  doc.fontSize(10).fillColor(DARK).text(`  \u2022  ${text}`, { lineGap: 2, indent: 4 });
}

function codeLine(text) {
  doc.fontSize(9).fillColor("#1e40af").font("Courier").text(`    ${text}`, { lineGap: 1 });
  doc.font("Helvetica");
}

function tag(label, color) {
  const x = doc.x;
  const y = doc.y;
  doc.roundedRect(x, y, 75, 18, 3).fill(color);
  doc.fontSize(8).fillColor("white").text(label, x, y + 4, { width: 75, align: "center" });
  doc.fillColor(DARK);
  doc.y = y + 22;
}

// ============================================
// COVER PAGE
// ============================================
doc.moveDown(6);
doc.fontSize(42).fillColor(BLUE).text("BuildPay", { align: "center" });
doc.moveDown(0.3);
doc.fontSize(16).fillColor(GRAY).text("Escrow Payments for Builders & Tradespeople", { align: "center" });
doc.moveDown(1.5);

doc.roundedRect(doc.page.margins.left + 80, doc.y, W - 160, 80, 6).fill(LIGHT_BG);
doc.fontSize(11).fillColor(DARK).text(
  "A milestone-based escrow payment platform where clients deposit funds upfront and builders get paid as work is approved.",
  doc.page.margins.left + 100,
  doc.y + 20,
  { width: W - 200, align: "center", lineGap: 4 }
);
doc.moveDown(5);

doc.fontSize(10).fillColor(GRAY).text("Architecture & Setup Guide  \u2022  v1-lite MVP  \u2022  April 2026", { align: "center" });

// ============================================
// PAGE 2: PROJECT OVERVIEW
// ============================================
doc.addPage();

heading("Project Overview");
body(
  "BuildPay is a validation-first web app targeting 5\u201310 early users. It tests whether contractors and clients want to work with an escrow payment model for construction projects.\n"
);

subheading("What we\u2019re validating");
bullet("Will contractors create jobs and send invites?");
bullet("Will clients trust upfront payment into escrow?");
bullet("Do milestones match real construction workflows?");
bullet("Where does friction occur (payment, approval, communication)?");

doc.moveDown(0.8);
heading("Tech Stack");

const stack = [
  ["Next.js 15 App Router", "Full-stack React framework"],
  ["Stripe Connect Express", "Separate charges & transfers \u2014 platform holds deposit"],
  ["NextAuth v5", "JWT strategy, Credentials provider, email + password"],
  ["PostgreSQL + Prisma 6", "Type-safe ORM with migrations"],
  ["Tailwind CSS + shadcn/ui", "Utility-first styling with accessible components"],
  ["Resend", "Transactional invite emails (free tier)"],
  ["Zod + react-hook-form", "Schema validation on client and server"],
];

stack.forEach(([name, desc]) => {
  doc.fontSize(10).fillColor(BLUE).font("Helvetica-Bold").text(name, { continued: true });
  doc.font("Helvetica").fillColor(GRAY).text(`  \u2014  ${desc}`);
});

doc.moveDown(0.3);
doc.fontSize(10).fillColor(DARK).text("Currency: AUD  |  Country: AU  |  Target: 5\u201310 users");

// ============================================
// PAGE 3: FEATURES
// ============================================
doc.addPage();
heading("Features Built");

const features = [
  ["Landing Page", "Hero section, feature cards, Builder/Client CTAs, responsive nav"],
  ["Authentication", "Sign up with role selection (Builder / Client), sign in, JWT sessions, middleware route guards"],
  ["Dashboard", "Role-branched view with job list, progress bars, Stripe setup banner for contractors"],
  ["Job Creation", "Multi-step form with dynamic milestone builder, real-time total validation, client email input"],
  ["Job Detail", "Status badges, escrow balance cards, milestone list with role-aware actions, parties info"],
  ["Milestone State Machine", "PENDING \u2192 CONTRACTOR_COMPLETE \u2192 RELEASED, with guards on each transition"],
  ["Stripe Connect Onboarding", "Express account creation, hosted onboarding redirect, webhook verification"],
  ["Escrow Payment", "Stripe Elements checkout, PaymentIntent creation, webhook-driven job activation"],
  ["Milestone Release", "Client approves \u2192 Stripe Transfer to contractor (minus platform fee), idempotency guards"],
  ["Invite Flow", "JWT token generation, Resend email, client signup linking, 7-day expiry"],
  ["Dispute Flag", "Freezes all actions, emails operator, both parties notified"],
  ["Webhook Handler", "payment_intent.succeeded, account.updated, charge.dispute.created \u2014 all idempotent"],
];

features.forEach(([name, desc]) => {
  doc.fontSize(10).fillColor(DARK).font("Helvetica-Bold").text(name, { continued: true });
  doc.font("Helvetica").fillColor(GRAY).text(`  \u2014  ${desc}`, { lineGap: 2 });
});

// ============================================
// PAGE 4: ARCHITECTURE
// ============================================
doc.addPage();
heading("Architecture");

subheading("Stripe Escrow Flow");
body("Pattern: Separate charges & transfers. The platform captures the full client deposit (automatic capture). Funds sit in the platform\u2019s Stripe balance until milestone releases are approved.\n");

const flowSteps = [
  ["1. Contractor Onboarding", "stripe.accounts.create({ type: 'express', country: 'AU' }) \u2192 Stripe-hosted onboarding \u2192 account.updated webhook sets stripeOnboarded = true"],
  ["2. Client Escrow Deposit", "stripe.paymentIntents.create({ amount, currency: 'aud', capture_method: 'automatic' }) \u2192 Stripe Elements \u2192 webhook stores stripeChargeId, sets job ACTIVE"],
  ["3. Milestone Release", "stripe.transfers.create({ amount: payoutAmount, destination: contractorStripeId, source_transaction: chargeId }) with idempotencyKey"],
  ["4. Platform Fee", "Deducted at transfer time: fee = Math.round(amount * 0.02). Platform keeps fee in balance."],
];

flowSteps.forEach(([step, desc]) => {
  doc.fontSize(10).fillColor(BLUE).font("Helvetica-Bold").text(step);
  doc.font("Helvetica").fontSize(9).fillColor(GRAY).text(desc, { lineGap: 2, indent: 15 });
  doc.moveDown(0.2);
});

doc.moveDown(0.5);
subheading("Milestone State Machine");

doc.font("Courier").fontSize(9).fillColor(DARK);
doc.text("  PENDING");
doc.text("    \u2502  [Contractor: mark complete]");
doc.text("    \u25BC");
doc.text("  CONTRACTOR_COMPLETE");
doc.text("    \u2502  [Client: approve + Stripe Transfer]");
doc.text("    \u25BC");
doc.text("  RELEASED  (immutable)");
doc.moveDown(0.5);
doc.text("  Job Status:");
doc.text("  DRAFT \u2192 PENDING_PAYMENT \u2192 ACTIVE \u2192 COMPLETED");
doc.text("  ACTIVE \u2192 DISPUTED  (freezes all actions)");
doc.font("Helvetica");

doc.moveDown(0.5);
subheading("Security Rules");
bullet("Amounts always re-read from DB \u2014 never trust client-sent values");
bullet("stripeTransferId IS NULL check inside DB transaction + idempotencyKey");
bullet("Auth: verify session.user.id matches job.contractorId or clientId on every route");
bullet("Webhook: stripe.webhooks.constructEvent() with raw request.text()");
bullet("Onboarding: verify contractor.stripeOnboarded before invite/transfer");

// ============================================
// PAGE 5: FILE STRUCTURE
// ============================================
doc.addPage();
heading("File Structure");

const files = [
  "prisma/schema.prisma          \u2014 User, Job, Milestone, Notification models",
  "src/auth.config.ts             \u2014 Edge-compatible NextAuth config (middleware)",
  "src/auth.ts                    \u2014 Full NextAuth config with Credentials + Prisma",
  "src/middleware.ts              \u2014 Route protection, role guards",
  "",
  "src/app/page.tsx               \u2014 Landing page",
  "src/app/auth/signin/page.tsx   \u2014 Sign in form",
  "src/app/auth/signup/page.tsx   \u2014 Sign up with role selection",
  "src/app/dashboard/page.tsx     \u2014 Role-branched dashboard",
  "src/app/jobs/new/page.tsx      \u2014 Job creation form",
  "src/app/jobs/[id]/page.tsx     \u2014 Job detail (milestones, actions)",
  "src/app/jobs/[id]/pay/page.tsx \u2014 Stripe Elements checkout",
  "src/app/onboarding/stripe/     \u2014 Connect Express onboarding",
  "",
  "src/app/api/auth/register/     \u2014 User registration",
  "src/app/api/jobs/              \u2014 GET list, POST create",
  "src/app/api/jobs/[id]/invite/  \u2014 Send client invite email",
  "src/app/api/jobs/[id]/pay/     \u2014 Create PaymentIntent",
  "src/app/api/jobs/[id]/dispute/ \u2014 Raise dispute",
  "src/app/api/milestones/[id]/complete/ \u2014 Contractor marks done",
  "src/app/api/milestones/[id]/approve/  \u2014 Client approves + Transfer",
  "src/app/api/onboarding/stripe/ \u2014 Connect account link",
  "src/app/api/webhooks/stripe/   \u2014 Stripe events",
  "",
  "src/lib/prisma.ts              \u2014 Singleton client",
  "src/lib/stripe.ts              \u2014 Stripe client + fee helpers",
  "src/lib/email.ts               \u2014 Resend email functions",
  "src/lib/utils.ts               \u2014 cn(), formatCurrency, invite tokens",
];

doc.font("Courier").fontSize(8).fillColor(DARK);
files.forEach((line) => {
  if (line === "") {
    doc.moveDown(0.2);
  } else {
    doc.text(line, { lineGap: 1 });
  }
});
doc.font("Helvetica");

// ============================================
// PAGE 6: DATABASE SCHEMA
// ============================================
doc.addPage();
heading("Database Schema (Prisma)");

const models = [
  {
    name: "User",
    fields: "id, email, passwordHash, name, role (CONTRACTOR|CLIENT), stripeAccountId, stripeOnboarded",
  },
  {
    name: "Job",
    fields: "id, title, description, totalAmount (cents), currency (aud), status (DRAFT|PENDING_PAYMENT|ACTIVE|COMPLETED|DISPUTED), contractorId, clientEmail, clientId, stripePaymentIntentId, stripeChargeId, amountDeposited, amountReleased, amountRefunded, inviteToken",
  },
  {
    name: "Milestone",
    fields: "id, jobId, title, description, amount (cents), order, status (PENDING|CONTRACTOR_COMPLETE|RELEASED), completedAt, approvedAt, stripeTransferId (unique)",
  },
  {
    name: "Notification",
    fields: "id, userId, jobId, message, read, createdAt",
  },
];

models.forEach((m) => {
  doc.fontSize(12).fillColor(BLUE).font("Helvetica-Bold").text(m.name);
  doc.font("Helvetica").fontSize(9).fillColor(GRAY).text(m.fields, { lineGap: 2, indent: 15 });
  doc.moveDown(0.4);
});

doc.moveDown(0.3);
subheading("Key Schema Rules");
bullet("All money stored as integers (cents) \u2014 never floats");
bullet("stripeTransferId @unique prevents double-transfer");
bullet("stripeChargeId stored from webhook \u2014 required for source_transaction on Transfers");
bullet("@@unique([jobId, order]) enforces milestone ordering");

// ============================================
// PAGE 7: SETUP INSTRUCTIONS
// ============================================
doc.addPage();
heading("Setup Instructions");

subheading("1. Install dependencies");
codeLine("npm install");

doc.moveDown(0.3);
subheading("2. Set up PostgreSQL");
body("Create a PostgreSQL database (local Docker, Supabase, Neon, etc.) and update DATABASE_URL in .env.local:\n");
codeLine('DATABASE_URL="postgresql://user:pass@localhost:5432/buildpay"');

doc.moveDown(0.3);
subheading("3. Run database migration");
codeLine("npx prisma migrate dev --name init");

doc.moveDown(0.3);
subheading("4. Configure Stripe (test mode)");
body("Get keys from dashboard.stripe.com/test/apikeys:");
codeLine('STRIPE_SECRET_KEY="sk_test_..."');
codeLine('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."');
doc.moveDown(0.2);
body("For webhooks, install Stripe CLI and run:");
codeLine("stripe listen --forward-to localhost:3000/api/webhooks/stripe");
body("Copy the webhook signing secret to STRIPE_WEBHOOK_SECRET.\n");

doc.moveDown(0.3);
subheading("5. Configure Resend (email)");
body("Sign up at resend.com (free tier: 3,000 emails/month):");
codeLine('RESEND_API_KEY="re_..."');

doc.moveDown(0.3);
subheading("6. Start the dev server");
codeLine("npm run dev");
doc.moveDown(0.2);
body("Visit http://localhost:3000");

doc.moveDown(0.8);
heading("Testing the Full Flow", 16);
body("1. Sign up as a CONTRACTOR at /auth/signup");
body("2. Complete Stripe onboarding at /onboarding/stripe");
body("3. Create a job with milestones at /jobs/new");
body('4. Click "Send invite to client" on the job detail page');
body("5. Sign up as a CLIENT (different browser/incognito)");
body("6. Pay into escrow using test card: 4242 4242 4242 4242");
body('7. Contractor marks milestone complete \u2192 Client clicks "Release"');
body("8. Verify transfer in Stripe Dashboard (test mode)");

// ============================================
// PAGE 8: UPGRADE PATH
// ============================================
doc.addPage();
heading("Upgrade Path");

body("These features are intentionally excluded from the MVP. Add them when usage justifies the complexity:\n");

const upgrades = [
  ["LedgerEntry model", "Append-only financial truth. Add when reconciliation between your DB and Stripe becomes painful."],
  ["Multi-charge / Payment model", "Track multiple PaymentIntents per job. Add when change orders (scope variations) are needed."],
  ["AuditLog", "Immutable record of all admin actions. Add when you have staff or compliance requirements."],
  ["Dispute resolution system", "Structured RELEASE/REFUND/SPLIT resolution. Add when disputes happen regularly."],
  ["Evidence uploads", "File attachments on disputes. Add when manual email-based resolution breaks down."],
  ["Payout delay", "releaseEligibleAt on milestones. Add when fraud risk appears."],
  ["Fund isolation", "reservedBalance + lockedAmount per job. Add at higher volume to prevent cross-job leakage."],
];

upgrades.forEach(([name, desc]) => {
  doc.fontSize(10).fillColor(DARK).font("Helvetica-Bold").text(name, { continued: true });
  doc.font("Helvetica").fillColor(GRAY).text(`  \u2014  ${desc}`, { lineGap: 3 });
  doc.moveDown(0.1);
});

doc.moveDown(1);
doc.roundedRect(doc.page.margins.left, doc.y, W, 60, 6).fill(LIGHT_BG);
doc.fontSize(11).fillColor(DARK).font("Helvetica-Bold").text(
  "The biggest risk is not code quality. It\u2019s:",
  doc.page.margins.left + 20,
  doc.y + 12,
  { width: W - 40 }
);
doc.font("Helvetica-Bold").fontSize(12).fillColor(BLUE).text(
  '"Do contractors and clients actually want to work this way?"',
  doc.page.margins.left + 20,
  doc.y + 6,
  { width: W - 40 }
);
doc.font("Helvetica");

doc.moveDown(2);
doc.fontSize(9).fillColor(GRAY).text("Generated April 2026  \u2022  BuildPay v1-lite MVP", { align: "center" });

// Done
doc.end();
out.on("finish", () => console.log("PDF created: BuildPay-Architecture.pdf"));
