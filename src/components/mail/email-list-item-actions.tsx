"use client";

import { MoreVertical, Star } from "lucide-react";
import { toast } from "sonner";
import { useEmailAction } from "@/tanstack/queries";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";

interface EmailListItemActionsProps {
  threadId: string;
  showOnHover?: boolean;
}

export function EmailListItemActions({
  threadId,
  showOnHover = true,
}: EmailListItemActionsProps) {
  const actionMutation = useEmailAction();

  const handleAction = async (action: string) => {
    try {
      await actionMutation.mutateAsync({
        threadId,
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
          className={`h-7 w-7 p-0 ${
            showOnHover ? "opacity-0 group-hover:opacity-100" : ""
          } transition-opacity`}
          title="Actions"
        >
          <MoreVertical className="h-3.5 w-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {/* Archive */}
        <DropdownMenuCheckboxItem onCheckedChange={() => handleAction("archive")}>
          Archive
        </DropdownMenuCheckboxItem>

        {/* Star */}
        <DropdownMenuCheckboxItem onCheckedChange={() => handleAction("star")}>
          <Star className="h-3.5 w-3.5 mr-2" />
          Add star
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
