"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

export function DisputeButton({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  async function raiseDispute() {
    setError("");
    setLoading(true);
    const res = await fetch(`/api/jobs/${jobId}/dispute`, { method: "POST" });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data.error ?? "Failed."); return; }
    router.refresh();
  }

  if (confirming) {
    return (
      <div className="flex items-center gap-2">
        {error && <p className="text-sm text-red-600">{error}</p>}
        <p className="text-sm text-muted-foreground">Are you sure? This will freeze all actions.</p>
        <Button variant="destructive" size="sm" onClick={raiseDispute} disabled={loading}>
          {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
          Yes, raise dispute
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>Cancel</Button>
      </div>
    );
  }

  return (
    <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
      <AlertTriangle className="w-4 h-4" />
      Raise dispute
    </Button>
  );
}
