"use client";

import type { LucideIcon } from "lucide-react";
import type * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actionLabel?: string;
  onAction?: () => void;
  illustration?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  icon: Icon,
  actionLabel,
  onAction,
  illustration,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center p-8 rounded-2xl border border-dashed border-muted-foreground/10 bg-linear-to-b from-card/30 to-card/5 backdrop-blur-xs select-none max-w-md mx-auto animate-in fade-in-50 slide-in-from-bottom-5 duration-300",
        className,
      )}
      {...props}
    >
      {/* Icon / Illustration Wrapper */}
      <div className="mb-5 flex items-center justify-center">
        {illustration ? (
          illustration
        ) : Icon ? (
          <div className="relative group">
            {/* Background Glow */}
            <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full scale-75 group-hover:scale-110 transition-transform duration-500" />
            <div className="relative h-14 w-14 rounded-2xl bg-linear-to-tr from-primary/10 to-primary/5 border border-primary/20 flex items-center justify-center text-primary transition-transform duration-300 group-hover:scale-105">
              <Icon className="h-6 w-6 stroke-[1.5]" />
            </div>
          </div>
        ) : null}
      </div>

      {/* Typography */}
      <div className="space-y-2 mb-6">
        <h3 className="text-lg font-bold tracking-tight text-foreground">
          {title}
        </h3>
        {description && (
          <p className="text-xs text-muted-foreground leading-relaxed max-w-xs mx-auto">
            {description}
          </p>
        )}
      </div>

      {/* Action Button */}
      {actionLabel && onAction && (
        <Button
          onClick={onAction}
          variant="outline"
          size="sm"
          className="h-9 px-4 font-semibold text-xs border-primary/20 hover:bg-primary/5 hover:text-primary transition-all duration-200"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
