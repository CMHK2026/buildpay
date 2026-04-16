import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ShieldCheck, CheckCircle2, Clock } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="border-b px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <span className="font-bold text-xl text-blue-600">BuildPay</span>
        <div className="flex gap-3">
          <Button variant="ghost" asChild>
            <Link href="/auth/signin">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/auth/signup">Get started</Link>
          </Button>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-4xl mx-auto px-6 py-24 text-center">
        <h1 className="text-5xl font-bold tracking-tight text-gray-900 mb-6">
          Get paid for your work.
          <br />
          <span className="text-blue-600">Every milestone, every time.</span>
        </h1>
        <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto">
          BuildPay holds client funds in escrow and releases payment to builders
          when each milestone is approved. No more chasing invoices.
        </p>
        <div className="flex gap-4 justify-center">
          <Button size="lg" asChild>
            <Link href="/auth/signup?role=CONTRACTOR">I&apos;m a Builder</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/auth/signup?role=CLIENT">I&apos;m a Client</Link>
          </Button>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 py-16 grid md:grid-cols-3 gap-8">
        <div className="text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-6 h-6 text-blue-600" />
          </div>
          <h3 className="font-semibold text-lg mb-2">Funds held in escrow</h3>
          <p className="text-gray-600 text-sm">
            Clients deposit the full job amount upfront. Funds sit securely until you approve each milestone.
          </p>
        </div>
        <div className="text-center">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-6 h-6 text-green-600" />
          </div>
          <h3 className="font-semibold text-lg mb-2">Milestone approvals</h3>
          <p className="text-gray-600 text-sm">
            Builder marks work complete. Client approves. Payment releases instantly. Both parties stay protected.
          </p>
        </div>
        <div className="text-center">
          <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Clock className="w-6 h-6 text-purple-600" />
          </div>
          <h3 className="font-semibold text-lg mb-2">No more chasing money</h3>
          <p className="text-gray-600 text-sm">
            The money is already there before work starts. Focus on the job, not the invoice.
          </p>
        </div>
      </section>

      <footer className="border-t py-8 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} BuildPay. Built for Australia&apos;s trades.
      </footer>
    </div>
  );
}
