"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { CheckCircle2, ArrowLeft, Loader2 } from "lucide-react";

export default function StripeOnboardingPage() {
  const params = useSearchParams();
  const router = useRouter();
  const isSuccess = params.get("success") === "true";
  const isRefresh = params.get("refresh") === "true";

  const [loading, setLoading] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [checking, setChecking] = useState(isSuccess);
  const [error, setError] = useState("");

  // If returning from Stripe, verify onboarding status
  useEffect(() => {
    if (isSuccess) {
      fetch("/api/onboarding/stripe")
        .then((r) => r.json())
        .then((d) => {
          setOnboarded(d.onboarded);
          setChecking(false);
          if (d.onboarded) {
            router.refresh();
          }
        })
        .catch(() => setChecking(false));
    }
  }, [isSuccess, router]);

  async function startOnboarding() {
    setError("");
    setLoading(true);
    const res = await fetch("/api/onboarding/stripe", { method: "POST" });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data.error ?? "Something went wrong."); return; }
    window.location.href = data.url;
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isSuccess && onboarded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-2" />
            <CardTitle>Payment account connected!</CardTitle>
            <CardDescription>
              You can now send job invites and receive milestone payments.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/dashboard">Go to dashboard</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <span className="font-bold text-xl text-blue-600">BuildPay</span>
        </div>
      </header>
      <main className="max-w-md mx-auto px-6 py-16">
        <Card>
          <CardHeader>
            <CardTitle>Set up payments</CardTitle>
            <CardDescription>
              Connect your Stripe account to receive milestone payments directly into your bank account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isRefresh && (
              <p className="text-sm text-yellow-700 bg-yellow-50 border border-yellow-200 rounded p-3">
                Your onboarding session expired. Please start again.
              </p>
            )}
            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>
            )}
            <ul className="text-sm text-muted-foreground space-y-2">
              <li>✓ Takes about 5 minutes</li>
              <li>✓ You&apos;ll need your ABN and bank details</li>
              <li>✓ Powered by Stripe — industry-standard security</li>
            </ul>
            <Button className="w-full" onClick={startOnboarding} disabled={loading}>
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Redirecting…</> : "Connect with Stripe"}
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
