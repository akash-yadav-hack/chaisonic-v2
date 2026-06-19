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
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";

interface EmailActionButtonsProps {
  threadId: string;
  showLabels?: boolean;
  onLabelClick?: () => void;
}

export function EmailActionButtons({
  threadId,
  showLabels = false,
  onLabelClick,
}: EmailActionButtonsProps) {
  const actionMutation = useEmailAction();

  const handleAction = async (action: string) => {
    try {
      await actionMutation.mutateAsync({
        threadId,
        action: action as any,
      });
      toast.success("Action completed");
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
          className="h-8 w-8 p-0"
          title="Actions"
        >
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {/* Star */}
        <DropdownMenuCheckboxItem onCheckedChange={() => handleAction("star")}>
          <Star className="h-4 w-4 mr-2" />
          Add star
        </DropdownMenuCheckboxItem>

        {/* Archive */}
        <DropdownMenuCheckboxItem onCheckedChange={() => handleAction("archive")}>
          <Archive className="h-4 w-4 mr-2" />
          Archive
        </DropdownMenuCheckboxItem>

        {showLabels && onLabelClick && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onLabelClick}>
              <span>Add/Remove Labels</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
