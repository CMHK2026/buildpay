"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Send, Loader2, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";

export function InviteButton({ jobId, clientEmail }: { jobId: string; clientEmail: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function sendInvite() {
    setError("");
    setLoading(true);
    const res = await fetch(`/api/jobs/${jobId}/invite`, { method: "POST" });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data.error ?? "Failed to send invite."); return; }
    setSent(true);
    router.refresh();
  }

  if (sent) {
    return (
      <div className="flex items-center gap-2 text-sm text-green-700">
        <CheckCircle2 className="w-4 h-4" />
        Invite sent to {clientEmail}
      </div>
    );
  }

  return (
    <div>
      {error && <p className="text-sm text-red-600 mb-2">{error}</p>}
      <Button onClick={sendInvite} disabled={loading}>
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        Send invite to client
      </Button>
    </div>
  );
}
