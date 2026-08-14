import type { ReactNode } from "react";
import Link from "next/link";
import { Mic } from "lucide-react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-full flex-1 items-center justify-center px-4 py-12">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        aria-hidden
        style={{
          background:
            "radial-gradient(60rem 30rem at 50% -10%, oklch(0.63 0.16 262 / 0.14), transparent 60%)",
        }}
      />
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Mic className="size-5" />
          </span>
          <span className="font-heading text-lg font-semibold tracking-tight">
            Voice Agent Builder
          </span>
        </Link>
        {children}
      </div>
    </div>
  );
}
