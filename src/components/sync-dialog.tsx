"use client";

import { useState } from "react";
import { Mail, Calendar, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { syncClient } from "@/tanstack/clients/sync.client";
import { useQueryClient } from "@tanstack/react-query";

interface SyncDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SyncDialog({ isOpen, onOpenChange }: SyncDialogProps) {
  const queryClient = useQueryClient();
  const [syncMail, setSyncMail] = useState(true);
  const [syncCalendar, setSyncCalendar] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedMail, setCompletedMail] = useState(false);
  const [completedCalendar, setCompletedCalendar] = useState(false);

  const handleSync = async () => {
    setIsLoading(true);
    setError(null);
    setCompletedMail(false);
    setCompletedCalendar(false);

    try {
      const promises: Array<Promise<any>> = [];
      const syncTypes: Array<"mail" | "calendar"> = [];

      if (syncMail) {
        promises.push(
          syncClient.syncMail().then((result) => {
            setCompletedMail(true);
            return result;
          })
        );
        syncTypes.push("mail");
      }

      if (syncCalendar) {
        promises.push(
          syncClient.syncCalendar().then((result) => {
            setCompletedCalendar(true);
            return result;
          })
        );
        syncTypes.push("calendar");
      }

      if (promises.length === 0) {
        setError("Please select at least one service to sync");
        setIsLoading(false);
        return;
      }

      const results = await Promise.all(promises);
      console.log("Sync results:", results);

      // Invalidate queries so TanStack refetches the fresh database data
      await queryClient.invalidateQueries();

      // Close dialog after a 5 second delay to let background db writes finish
      setTimeout(() => {
        onOpenChange(false);
      }, 5000);
    } catch (err) {
      console.error("Sync error:", err);
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sync Your Data</DialogTitle>
          <DialogDescription>
            Select which services you want to sync
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Gmail Option */}
          <div
            className={`flex items-center space-x-3 p-4 border rounded-lg transition-colors ${
              isLoading && syncMail ? "bg-secondary/30" : "hover:bg-secondary/50 cursor-pointer"
            }`}
            onClick={() => !isLoading && setSyncMail(!syncMail)}
          >
            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
              completedMail
                ? "bg-green-500 border-green-500"
                : syncMail
                  ? "bg-primary border-primary"
                  : "border-muted-foreground"
            }`}>
              {(completedMail || syncMail) && (
                <Check className={`h-3 w-3 ${completedMail ? "text-white" : "text-primary-foreground"}`} />
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <Mail className="h-4 w-4" />
                <span className="font-semibold">Gmail</span>
                {completedMail && isLoading && (
                  <span className="text-xs text-green-600 font-medium">✓ Synced</span>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Sync your 15 most recent emails
              </p>
            </div>
          </div>

          {/* Calendar Option */}
          <div
            className={`flex items-center space-x-3 p-4 border rounded-lg transition-colors ${
              isLoading && syncCalendar ? "bg-secondary/30" : "hover:bg-secondary/50 cursor-pointer"
            }`}
            onClick={() => !isLoading && setSyncCalendar(!syncCalendar)}
          >
            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
              completedCalendar
                ? "bg-green-500 border-green-500"
                : syncCalendar
                  ? "bg-primary border-primary"
                  : "border-muted-foreground"
            }`}>
              {(completedCalendar || syncCalendar) && (
                <Check className={`h-3 w-3 ${completedCalendar ? "text-white" : "text-primary-foreground"}`} />
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <Calendar className="h-4 w-4" />
                <span className="font-semibold">Google Calendar</span>
                {completedCalendar && isLoading && (
                  <span className="text-xs text-green-600 font-medium">✓ Synced</span>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Sync all events from your primary calendar
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="text-sm text-destructive bg-destructive/10 p-3 rounded">
            {error}
          </div>
        )}

        <div className="flex gap-3 justify-end">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSync}
            disabled={isLoading || (!syncMail && !syncCalendar)}
          >
            {isLoading ? "Syncing..." : "Sync"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
