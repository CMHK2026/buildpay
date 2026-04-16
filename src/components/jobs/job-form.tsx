"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Trash2 } from "lucide-react";

interface MilestoneInput {
  title: string;
  description: string;
  amount: string; // dollars as string during editing
}

export function JobForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [milestones, setMilestones] = useState<MilestoneInput[]>([
    { title: "", description: "", amount: "" },
  ]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const totalDollars = milestones.reduce((sum, m) => {
    const val = parseFloat(m.amount);
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  function addMilestone() {
    setMilestones([...milestones, { title: "", description: "", amount: "" }]);
  }

  function removeMilestone(index: number) {
    setMilestones(milestones.filter((_, i) => i !== index));
  }

  function updateMilestone(index: number, field: keyof MilestoneInput, value: string) {
    const updated = [...milestones];
    updated[index] = { ...updated[index], [field]: value };
    setMilestones(updated);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    // Client-side validation
    if (milestones.length === 0) {
      setError("Add at least one milestone.");
      return;
    }
    for (const m of milestones) {
      if (!m.title.trim()) { setError("All milestones need a title."); return; }
      const amt = parseFloat(m.amount);
      if (isNaN(amt) || amt < 1) { setError("All milestone amounts must be at least $1.00."); return; }
    }

    setLoading(true);

    const payload = {
      title,
      description,
      clientEmail,
      totalAmount: Math.round(totalDollars * 100),
      milestones: milestones.map((m, i) => ({
        title: m.title,
        description: m.description,
        amount: Math.round(parseFloat(m.amount) * 100),
        order: i + 1,
      })),
    };

    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to create job.");
      setLoading(false);
      return;
    }

    const job = await res.json();
    router.push(`/jobs/${job.id}`);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>
      )}

      {/* Job details */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="space-y-1">
            <Label htmlFor="title">Job title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Bathroom renovation — 14 Elm St"
              required
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the scope of work…"
              rows={3}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="clientEmail">Client email *</Label>
            <Input
              id="clientEmail"
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="client@example.com"
              required
            />
            <p className="text-xs text-muted-foreground">
              We&apos;ll send them an invite to review and fund the job.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Milestones */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">Payment milestones</h2>
          <span className="text-sm text-muted-foreground">
            Total: <strong className="text-foreground">${totalDollars.toFixed(2)}</strong>
          </span>
        </div>

        <div className="space-y-3">
          {milestones.map((m, i) => (
            <Card key={i}>
              <CardContent className="pt-4 pb-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">
                    Milestone {i + 1}
                  </span>
                  {milestones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMilestone(i)}
                      className="text-muted-foreground hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2 space-y-1">
                    <Label htmlFor={`m-title-${i}`}>Title *</Label>
                    <Input
                      id={`m-title-${i}`}
                      value={m.title}
                      onChange={(e) => updateMilestone(i, "title", e.target.value)}
                      placeholder="e.g. Foundation complete"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`m-amount-${i}`}>Amount (AUD) *</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                      <Input
                        id={`m-amount-${i}`}
                        type="number"
                        min="1"
                        step="0.01"
                        value={m.amount}
                        onChange={(e) => updateMilestone(i, "amount", e.target.value)}
                        className="pl-6"
                        placeholder="0.00"
                        required
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`m-desc-${i}`}>Description</Label>
                  <Input
                    id={`m-desc-${i}`}
                    value={m.description}
                    onChange={(e) => updateMilestone(i, "description", e.target.value)}
                    placeholder="Optional details about this milestone"
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <button
          type="button"
          onClick={addMilestone}
          className="mt-3 flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add milestone
        </button>
      </div>

      <Button type="submit" className="w-full" size="lg" disabled={loading}>
        {loading ? "Creating job…" : "Create job"}
      </Button>
    </form>
  );
}
