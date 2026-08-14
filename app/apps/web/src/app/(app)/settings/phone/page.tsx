"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Phone, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrg } from "@/lib/auth/org-context";
import { phoneApi } from "@/lib/api/endpoints";
import { apiErrorMessage } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { toast } from "sonner";
import type { PhoneNumber } from "@/lib/types";

export default function PhonePage() {
  const { activeOrg } = useOrg();
  const [numbers, setNumbers] = useState<PhoneNumber[]>([]);
  const [loading, setLoading] = useState(true);
  const [number, setNumber] = useState("");
  const [friendlyName, setFriendlyName] = useState("");
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    if (!activeOrg) return;
    setLoading(true);
    try {
      const { numbers } = await phoneApi.list(activeOrg.org.id);
      setNumbers(numbers);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [activeOrg]);

  useEffect(() => {
    void load();
  }, [load]);

  const add = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeOrg) return;
    if (!number.trim()) return;
    setAdding(true);
    try {
      await phoneApi.create({
        orgId: activeOrg.org.id,
        number: number.trim(),
        friendlyName: friendlyName.trim() || undefined,
        provider: "twilio",
      });
      setNumber("");
      setFriendlyName("");
      toast.success("Phone number added. Connect it to an agent after provisioning.");
      await load();
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold">Phone numbers</h1>
        <p className="text-sm text-muted-foreground">
          Numbers answer inbound calls and route to a published agent.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add a number</CardTitle>
          <CardDescription>
            Provision the number in your telephony provider, then register it here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={add} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="number">Phone number</Label>
              <Input
                id="number"
                placeholder="+1 555 000 1234"
                value={number}
                onChange={(event) => setNumber(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="friendly-name">Label (optional)</Label>
              <Input
                id="friendly-name"
                placeholder="Main line"
                value={friendlyName}
                onChange={(event) => setFriendlyName(event.target.value)}
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" disabled={adding || !number.trim()}>
                {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                Add number
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your numbers</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          ) : numbers.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No phone numbers yet. Add one above to accept calls.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {numbers.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Phone className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{item.friendlyName ?? item.number}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.number} · added {formatDate(item.createdAt)}
                    </p>
                  </div>
                  <Badge
                    variant={item.status === "connected" ? "default" : "secondary"}
                  >
                    {item.status === "connected" ? "Connected" : "Not connected"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
