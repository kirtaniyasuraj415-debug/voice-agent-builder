"use client";

import {
  Check,
  ChevronsUpDown,
  Loader2,
  Plus,
  Building2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useOrg } from "@/lib/auth/org-context";
import { authApi } from "@/lib/api/endpoints";
import { apiErrorMessage } from "@/lib/api/client";

export function OrgSwitcher() {
  const { orgs, activeOrg, setActiveOrg, refreshOrgs, loading } = useOrg();
  const [open, setOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const { orgId } = await authApi.createOrganization(name.trim());
      setCreateOpen(false);
      setName("");
      setOpen(false);
      await refreshOrgs();
      setActiveOrg(orgId);
      toast.success("Organization created.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              variant="ghost"
              role="combobox"
              aria-expanded={open}
              className="w-full justify-between px-2.5"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-md bg-primary/15 text-primary">
                  <Building2 className="size-3.5" />
                </span>
                {loading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <span className="truncate text-sm font-medium">
                    {activeOrg?.org.name ?? "No organization"}
                  </span>
                )}
              </span>
              <ChevronsUpDown className="size-3.5 shrink-0 opacity-50" />
            </Button>
          }
        />
        <PopoverContent className="w-[--radix-popover-trigger-width] p-1.5" align="start">
          {orgs.length > 0 ? (
            <>
              {orgs.map(({ org }) => (
                <button
                  key={org.id}
                  onClick={() => {
                    setActiveOrg(org.id);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent"
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-md bg-primary/15 text-primary">
                    <Building2 className="size-3.5" />
                  </span>
                  <span className="flex-1 truncate text-left">{org.name}</span>
                  {activeOrg?.org.id === org.id && (
                    <Check className="size-3.5 shrink-0" />
                  )}
                </button>
              ))}
              <div className="my-1 h-px bg-border" />
            </>
          ) : (
            <p className="px-2 py-2 text-sm text-muted-foreground">
              No organizations yet.
            </p>
          )}
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger
              render={
                <Button variant="ghost" size="sm" className="w-full justify-start gap-2">
                  <Plus className="size-3.5" /> Create organization
                </Button>
              }
            />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create organization</DialogTitle>
                <DialogDescription>
                  Organizations group your agents, phone numbers and usage.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="org-name">Organization name</Label>
                  <Input
                    id="org-name"
                    placeholder="Acme Inc."
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoFocus
                  />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={creating || !name.trim()}>
                    {creating && <Loader2 className="size-4 animate-spin" />}
                    Create
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </PopoverContent>
      </Popover>
      {!activeOrg && !loading && orgs.length === 0 && (
        <p className={cn("px-2.5 pt-2 text-xs text-muted-foreground")}>
          Create an organization to start building agents.
        </p>
      )}
    </>
  );
}
