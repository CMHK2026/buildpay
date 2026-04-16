import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { JobForm } from "@/components/jobs/job-form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default async function NewJobPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "CONTRACTOR") redirect("/dashboard");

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
      <main className="max-w-2xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-semibold mb-6">Create a new job</h1>
        <JobForm />
      </main>
    </div>
  );
}
