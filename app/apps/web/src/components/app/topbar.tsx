"use client";

import { LogOut, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-context";
import { signOut } from "@/lib/auth/actions";
import { authErrorMessage } from "@/lib/auth/actions";

function initials(name: string | null, email: string | null): string {
  const source = name?.trim() || email?.trim() || "?";
  const parts = source.split(/\s+/);
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

export function Topbar() {
  const { user, me } = useAuth();
  const router = useRouter();

  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      toast.error(authErrorMessage(error));
    }
  };

  const name = user?.displayName ?? me?.user.name ?? null;
  const email = user?.email ?? me?.user.email ?? null;
  const picture = user?.photoURL ?? me?.user.picture ?? null;

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4 md:px-6">
      <div className="flex items-center gap-2 md:hidden">
        <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
          <User className="size-4" />
        </span>
        <span className="font-heading text-sm font-semibold">Voice Agent Builder</span>
      </div>
      <div className="ml-auto flex items-center gap-3">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" className="h-9 gap-2 px-2">
                <Avatar className="size-7">
                  <AvatarImage src={picture ?? undefined} alt={name ?? "User"} />
                  <AvatarFallback>{initials(name, email)}</AvatarFallback>
                </Avatar>
                <span className="hidden max-w-40 truncate text-sm sm:block">
                  {name ?? email}
                </span>
              </Button>
            }
          />
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <p className="truncate text-sm font-medium">{name ?? "Account"}</p>
              <p className="truncate text-xs font-normal text-muted-foreground">
                {email}
              </p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={handleSignOut}>
              <LogOut className="size-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
