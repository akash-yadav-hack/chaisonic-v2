"use client";

import { Archive, MoreVertical, Star } from "lucide-react";
import { toast } from "sonner";
import { useEmailAction } from "@/tanstack/queries";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Thread } from "@/types";

interface EmailListItemActionsProps {
  thread: Thread;
  showOnHover?: boolean;
}

export function EmailListItemActions({
  thread,
  showOnHover = true,
}: EmailListItemActionsProps) {
  const actionMutation = useEmailAction();

  const labelIds: string[] = thread.labelIds || [];

  const isStarred = labelIds.includes("IMPORTANT");
  const isArchived = labelIds.includes("ARCHIVE");

  const handleAction = async (action: string) => {
    try {
      await actionMutation.mutateAsync({
        threadId: thread.threadId,
        action: action as any,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Action failed";
      toast.error(message);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={`h-7 w-7 p-0 ${showOnHover ? "opacity-0 group-hover:opacity-100" : ""
            } transition-opacity`}
          title="Actions"
        >
          <MoreVertical className="h-3.5 w-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">


        {/* Archive */}
        <DropdownMenuItem onClick={() => handleAction(isArchived ? "unarchive" : "archive")}>
          <Archive className="h-3.5 w-3.5 mr-2" />
          {isArchived ? "Remove from archived" : "Archive"}
        </DropdownMenuItem>
        {/* Star */}
        <DropdownMenuItem onClick={() => handleAction(isStarred ? "unstar" : "star")}>
          <Star className={`h-3.5 w-3.5 mr-2 ${isStarred ? "fill-yellow-500 text-yellow-500" : ""}`} />
          {isStarred ? "Starred" : "Add star"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
