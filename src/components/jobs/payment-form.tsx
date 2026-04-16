"use client";

import { useState, useEffect } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

function CheckoutForm({ jobId, totalAmount }: { jobId: string; totalAmount: number }) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;

    setError("");
    setLoading(true);

    const { error: submitError } = await elements.submit();
    if (submitError) {
      setError(submitError.message ?? "Payment failed.");
      setLoading(false);
      return;
    }

    const { error: confirmError } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/jobs/${jobId}?paid=true`,
      },
    });

    if (confirmError) {
      setError(confirmError.message ?? "Payment failed.");
      setLoading(false);
    }
    // On success Stripe redirects to return_url
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>
      )}
      <PaymentElement />
      <Button type="submit" className="w-full" size="lg" disabled={!stripe || loading}>
        {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Processing…</> : `Pay ${formatCurrency(totalAmount)} into escrow`}
      </Button>
      <p className="text-xs text-center text-muted-foreground">
        Secured by Stripe. Your card details are never stored on our servers.
      </p>
    </form>
  );
}

export function PaymentForm({ jobId, totalAmount }: { jobId: string; totalAmount: number }) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/jobs/${jobId}/pay`, { method: "POST" })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setClientSecret(d.clientSecret);
      })
      .catch(() => setError("Failed to initialise payment."));
  }, [jobId]);

  if (error) {
    return (
      <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>
    );
  }

  if (!clientSecret) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: { theme: "stripe" },
      }}
    >
      <CheckoutForm jobId={jobId} totalAmount={totalAmount} />
    </Elements>
  );
}
