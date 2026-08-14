"use client";

import { useCallback, useEffect, useState } from "react";
import { Users } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrg } from "@/lib/auth/org-context";
import { api } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api/client";
import { toast } from "sonner";
import type { Membership, MembershipRole } from "@/lib/types";

type MemberRow = Membership & {
  user: { email: string | null; name: string | null };
};

function initials(name: string | null, email: string | null): string {
  const source = name?.trim() || email?.trim() || "?";
  return source.slice(0, 2).toUpperCase();
}

const roleLabel: Record<MembershipRole, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

export default function MembersPage() {
  const { activeOrg } = useOrg();
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!activeOrg) return;
    setLoading(true);
    try {
      const { members } = await api<{ members: MemberRow[] }>(
        `/api/members?orgId=${encodeURIComponent(activeOrg.org.id)}`
      );
      setMembers(members);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [activeOrg]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold">Members</h1>
        <p className="text-sm text-muted-foreground">
          People with access to this organization.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Team</CardTitle>
          <CardDescription>
            Owners and admins can manage agents and settings. Email invitations arrive in a
            later release.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : members.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No members found.</p>
          ) : (
            <ul className="divide-y divide-border">
              {members.map((member) => (
                <li key={member.userId} className="flex items-center gap-3 py-3">
                  <Avatar className="size-9">
                    <AvatarFallback>{initials(member.user.name, member.user.email)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {member.user.name ?? "Member"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {member.user.email ?? "No email on file"}
                    </p>
                  </div>
                  <Badge variant="secondary">
                    <Users className="mr-1 size-3" />
                    {roleLabel[member.role]}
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
