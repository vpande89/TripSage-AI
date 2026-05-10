/**
 * @fileoverview Dashboard card: ask a question about the platform, redirects to chat with question.
 */

"use client";

import { MessageCircleIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ROUTES } from "@/lib/routes";

export function AskPlatformCard() {
  const router = useRouter();
  const [question, setQuestion] = useState("");

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = question.trim();
      if (!trimmed) return;
      const url = trimmed
        ? `${ROUTES.chat}?q=${encodeURIComponent(trimmed)}`
        : ROUTES.chat;
      router.push(url);
      setQuestion("");
    },
    [question]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <span className="grid size-8 place-items-center rounded-lg border bg-muted/50 text-primary">
            <MessageCircleIcon className="size-4" />
          </span>
          Ask about TripSage
        </CardTitle>
        <CardDescription>
          Ask questions about the platform — itineraries, budget, routes, calendar, or how to get started.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            type="text"
            placeholder="e.g. How do I create an itinerary?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="flex-1"
            aria-label="Ask a question about the platform"
          />
          <Button type="submit" disabled={!question.trim()}>
            Ask
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
