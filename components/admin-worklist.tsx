"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Search, MessageCircle, Check, Clock } from "lucide-react";

interface ResearchGap {
  id: string;
  query: string;
  status: string;
  search_summary: string;
  confidence: string;
  created_at: string;
}

interface UnresolvedQuestion {
  id: string;
  question: string;
  profile_context: Record<string, string | number | null> | null;
  reviewed: boolean;
  created_at: string;
}

export function WorklistView() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [gaps, setGaps] = useState<ResearchGap[]>([]);
  const [questions, setQuestions] = useState<UnresolvedQuestion[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const [gapsRes, questionsRes] = await Promise.all([
        supabase
          .from("research_gaps")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("unresolved_questions")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50),
      ]);
      if (cancelled) return;
      if (gapsRes.data) setGaps(gapsRes.data as ResearchGap[]);
      if (questionsRes.data) setQuestions(questionsRes.data as UnresolvedQuestion[]);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  async function markReviewed(id: string) {
    await supabase
      .from("unresolved_questions")
      .update({ reviewed: true })
      .eq("id", id);
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, reviewed: true } : q))
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-foreground" />
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    empty: "bg-destructive/10 text-destructive",
    parse_error: "bg-destructive/10 text-destructive",
    error: "bg-destructive/10 text-destructive",
    low_confidence: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    validation_failed: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  };

  const statusLabels: Record<string, string> = {
    empty: "No results",
    parse_error: "Parse error",
    error: "Failed",
    low_confidence: "Low confidence",
    validation_failed: "Invalid data",
  };

  const unreviewedCount = questions.filter((q) => !q.reviewed).length;

  return (
    <Tabs defaultValue="gaps" className="w-full">
      <TabsList>
        <TabsTrigger value="gaps">
          <Search className="h-3 w-3 mr-1.5" />
          Research Gaps ({gaps.length})
        </TabsTrigger>
        <TabsTrigger value="questions">
          <MessageCircle className="h-3 w-3 mr-1.5" />
          Unresolved Questions ({unreviewedCount} pending)
        </TabsTrigger>
      </TabsList>

      <TabsContent value="gaps" className="space-y-3">
        {gaps.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No research gaps recorded yet. Gaps appear here when searches return empty or low-confidence results.
            </CardContent>
          </Card>
        ) : (
          gaps.map((gap) => (
            <Card key={gap.id}>
              <CardContent className="py-3 px-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {gap.query}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {gap.search_summary || "No summary"}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-none text-[11px] font-medium ${
                      statusColors[gap.status] || "bg-secondary text-muted-foreground"
                    }`}
                  >
                    {statusLabels[gap.status] || gap.status}
                  </span>
                </div>
                <p className="text-[10px] text-muted-foreground mt-1.5">
                  {new Date(gap.created_at).toLocaleString()}
                </p>
              </CardContent>
            </Card>
          ))
        )}
      </TabsContent>

      <TabsContent value="questions" className="space-y-3">
        {questions.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No unresolved questions yet. These appear when students ask the assistant something beyond what their profile covers.
            </CardContent>
          </Card>
        ) : (
          questions.map((q) => (
            <Card key={q.id} className={q.reviewed ? "opacity-60" : ""}>
              <CardContent className="py-3 px-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {q.question}
                    </p>
                    {q.profile_context && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Profile: 12th {q.profile_context.twelfthAgg}%,{" "}
                        {q.profile_context.category},{" "}
                        {q.profile_context.state}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    {q.reviewed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-green-500">
                        <Check className="h-3 w-3" />
                        Reviewed
                      </span>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => markReviewed(q.id)}
                      >
                        Mark Reviewed
                      </Button>
                    )}
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground mt-1.5 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {new Date(q.created_at).toLocaleString()}
                </p>
              </CardContent>
            </Card>
          ))
        )}
      </TabsContent>
    </Tabs>
  );
}
