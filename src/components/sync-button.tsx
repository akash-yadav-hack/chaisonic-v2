"use client";

import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SyncDialog } from "@/components/sync-dialog";

interface SyncButtonProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function SyncButton({ className, size = "md" }: SyncButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const sizeClasses = {
    sm: "h-10",
    md: "h-10",
    lg: "h-14 text-base",
  };

  return (
    <>
      <Button
        variant="default"
        onClick={() => setIsDialogOpen(true)}
        className={` gap-3 ${sizeClasses[size]} ${className || ""}`}
      >
        <RefreshCw className="size-5 shrink-0" />
        <span className="font-semibold truncate">Sync Gmail & Calendar</span>
      </Button>

      <SyncDialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
