"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bot,
  Building2,
  Headset,
  LifeBuoy,
  Mic,
  Phone,
  Settings,
  SquarePen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { OrgSwitcher } from "@/components/app/org-switcher";

const mainNav = [
  { href: "/dashboard", label: "Overview", icon: BarChart3 },
  { href: "/agents", label: "Agents", icon: Bot },
  { href: "/calls", label: "Call log", icon: Headset },
];

const secondaryNav = [
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-sidebar md:flex">
      <div className="flex h-14 items-center gap-2 border-b border-border px-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Mic className="size-4" />
          </span>
          <span className="font-heading text-sm font-semibold">Voice Agent Builder</span>
        </Link>
      </div>

      <div className="px-3 py-4">
        <OrgSwitcher />
      </div>

      <nav className="flex-1 space-y-0.5 px-3">
        <p className="px-2 pb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Workspace
        </p>
        {mainNav.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <NavLink key={item.href} {...item} active={active} />
          );
        })}
        <p className="px-2 pb-2 pt-4 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Organization
        </p>
        <NavLink
          href="/settings/phone"
          label="Phone numbers"
          icon={Phone}
          active={pathname.startsWith("/settings/phone")}
        />
        <NavLink
          href="/settings/members"
          label="Members"
          icon={Building2}
          active={pathname.startsWith("/settings/members")}
        />
        {secondaryNav.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href);
          return <NavLink key={item.href} {...item} active={active} />;
        })}
      </nav>

      <div className="border-t border-border p-3">
        <NavLink href="/agents?new=1" label="New agent" icon={SquarePen} active={false} />
        <NavLink href="/docs" label="Help & docs" icon={LifeBuoy} active={pathname === "/docs"} />
      </div>
    </aside>
  );
}

function NavLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: typeof Bot;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
        active
          ? "bg-accent text-accent-foreground font-medium"
          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
      )}
    >
      <Icon className="size-4 shrink-0" />
      {label}
    </Link>
  );
}
