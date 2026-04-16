import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM = process.env.EMAIL_FROM ?? "noreply@buildpay.com";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export async function sendInviteEmail({
  to,
  contractorName,
  jobTitle,
  totalAmount,
  token,
  jobId,
}: {
  to: string;
  contractorName: string;
  jobTitle: string;
  totalAmount: string;
  token: string;
  jobId: string;
}) {
  const link = `${APP_URL}/jobs/${jobId}/pay?token=${token}`;

  await resend.emails.send({
    from: FROM,
    to,
    subject: `${contractorName} has sent you a job contract on BuildPay`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>You've been invited to a job on BuildPay</h2>
        <p><strong>${contractorName}</strong> has created a job contract for you:</p>
        <div style="background: #f5f5f5; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 0;"><strong>${jobTitle}</strong></p>
          <p style="margin: 4px 0 0; color: #666;">Total: ${totalAmount}</p>
        </div>
        <p>Funds are held securely in escrow and only released when you approve each milestone.</p>
        <a href="${link}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; margin-top: 8px;">
          View Contract &amp; Pay
        </a>
        <p style="color: #999; font-size: 12px; margin-top: 24px;">This link expires in 7 days.</p>
      </div>
    `,
  });
}

export async function sendDisputeAlert({
  jobId,
  jobTitle,
  raisedBy,
}: {
  jobId: string;
  jobTitle: string;
  raisedBy: string;
}) {
  const operatorEmail = process.env.OPERATOR_EMAIL;
  if (!operatorEmail) return;

  await resend.emails.send({
    from: FROM,
    to: operatorEmail,
    subject: `[BuildPay] Dispute raised on job: ${jobTitle}`,
    html: `
      <p>A dispute has been raised on job <strong>${jobTitle}</strong> (ID: ${jobId}) by ${raisedBy}.</p>
      <p>Please review and resolve via the Stripe Dashboard or admin endpoint.</p>
    `,
  });
}

export async function sendNotificationEmail({
  to,
  subject,
  message,
}: {
  to: string;
  subject: string;
  message: string;
}) {
  await resend.emails.send({
    from: FROM,
    to,
    subject,
    html: `<div style="font-family: sans-serif;">${message}</div>`,
  });
}
