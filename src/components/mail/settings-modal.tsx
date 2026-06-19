"use client";

import { Plus, Trash2, Settings, Tag, X, Edit2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  useCreateLabelMutation,
  useLabels,
  useUpdateLabelMutation,
} from "@/tanstack/queries/mail.query";
import { usePreferences, useUpdatePreferences } from "@/tanstack/queries";
import type { GmailLabel } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type SettingsTab = "general" | "labels";

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelListVisibility, setNewLabelListVisibility] = useState<
    "labelShow" | "labelHide" | "labelShowIfUnread"
  >("labelShow");
  const [newMessageListVisibility, setNewMessageListVisibility] = useState<
    "show" | "hide"
  >("show");
  const [editingLabel, setEditingLabel] = useState<GmailLabel | null>(null);
  const [editLabelName, setEditLabelName] = useState("");
  const [editLabelListVisibility, setEditLabelListVisibility] = useState<
    "labelShow" | "labelHide" | "labelShowIfUnread"
  >("labelShow");
  const [editMessageListVisibility, setEditMessageListVisibility] = useState<
    "show" | "hide"
  >("show");

  const {
    data: labels = [],
    isLoading: isLoadingLabels,
    refetch: refetchLabels,
  } = useLabels();
  const { data: preferences } = usePreferences();

  const createLabelMutation = useCreateLabelMutation();
  const updateLabelMutation = useUpdateLabelMutation();
  const updatePreferencesMutation = useUpdatePreferences();

  const [autoDraft, setAutoDraft] = useState(
    preferences?.isAutoDraftEnabled ?? true,
  );
  const [autoTriage, setAutoTriage] = useState(
    preferences?.isAutoTriageEnabled ?? true,
  );
  const [autoReply, setAutoReply] = useState(
    preferences?.isAutoReplyEnabled ?? false,
  );
  const [snoozeHour, setSnoozeHour] = useState(
    preferences?.defaultSnoozeHour ?? "09:00",
  );
  const [reminderDays, setReminderDays] = useState(
    preferences?.followUpReminderDays ?? "3",
  );

  const handleCreateLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabelName.trim()) {
      toast.error("Label name is required");
      return;
    }

    createLabelMutation.mutate(
      {
        name: newLabelName.trim(),
        labelListVisibility: newLabelListVisibility,
        messageListVisibility: newMessageListVisibility,
      },
      {
        onSuccess: () => {
          setNewLabelName("");
          setNewLabelListVisibility("labelShow");
          setNewMessageListVisibility("show");
          refetchLabels();
          toast.success("Label created successfully!");
        },
        onError: (error) => {
          const message =
            error instanceof Error ? error.message : "Failed to create label";
          toast.error(message);
        },
      },
    );
  };

  const isSystemLabel = (label: GmailLabel) =>
    label.data.id === "INBOX" ||
    label.data.id === "SENT" ||
    label.data.id === "SPAM" ||
    label.data.id === "TRASH" ||
    label.data.id === "DRAFT" ||
    label.data.id === "IMPORTANT" ||
    label.data.id === "STARRED" ||
    label.data.id === "UNREAD" ||
    label.data.id === "SNOOZE";

  const handleEditLabel = (label: GmailLabel) => {
    if (isSystemLabel(label)) {
      toast.error("System labels cannot be edited");
      return;
    }
    setEditingLabel(label);
    setEditLabelName(label.data.name);
    setEditLabelListVisibility(
      (label.data.labelListVisibility || "labelShow") as any,
    );
    setEditMessageListVisibility(
      (label.data.messageListVisibility || "show") as any,
    );
  };

  const handleSaveEditLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLabel) return;
    if (!editLabelName.trim()) {
      toast.error("Label name is required");
      return;
    }

    updateLabelMutation.mutate(
      {
        id: editingLabel.id,
        name: editLabelName.trim(),
        labelListVisibility: editLabelListVisibility,
        messageListVisibility: editMessageListVisibility,
      },
      {
        onSuccess: () => {
          setEditingLabel(null);
          refetchLabels();
          toast.success("Label updated successfully!");
        },
        onError: (error) => {
          const message =
            error instanceof Error ? error.message : "Failed to update label";
          toast.error(message);
        },
      },
    );
  };

  const handleTogglePref = async (
    key: "isAutoDraftEnabled" | "isAutoTriageEnabled" | "isAutoReplyEnabled",
    value: boolean,
  ) => {
    try {
      await updatePreferencesMutation.mutateAsync({
        [key]: value,
      });
      toast.success("Preference updated");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update";
      toast.error(message);
    }
  };

  const handleUpdateTime = async (
    key: "defaultSnoozeHour" | "followUpReminderDays",
    value: string,
  ) => {
    try {
      await updatePreferencesMutation.mutateAsync({
        [key]: value,
      });
      toast.success("Preference updated");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update";
      toast.error(message);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:min-w-4xl h-[600px] p-0 flex gap-0">
        {/* Sidebar Navigation */}
        <div className="w-64 border-r border-border/60 bg-muted/30 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Settings
            </h2>
            <button
              onClick={onClose}
              className="p-1 hover:bg-muted rounded transition-all"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-1 flex-1">
            <button
              onClick={() => setActiveTab("general")}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all ${
                activeTab === "general"
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              <Settings className="h-4 w-4" />
              <span>General</span>
            </button>

            <button
              onClick={() => setActiveTab("labels")}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all ${
                activeTab === "labels"
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              <Tag className="h-4 w-4" />
              <span>Labels</span>
            </button>
          </nav>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-6 overflow-y-auto">
          {activeTab === "general" && (
            <div className="space-y-6">
              {/* Autopilot Preferences Section */}
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-foreground mb-1">
                    Autopilot Settings
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Configure how your email is automatically processed
                  </p>
                </div>

                <div className="space-y-3">
                  {/* Auto Draft Toggle */}
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border border-border/60">
                    <div className="flex flex-col gap-0.5">
                      <label className="text-sm font-medium text-foreground">
                        AI Draft Generation
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Auto-generate draft replies
                      </p>
                    </div>
                    <Checkbox
                      checked={autoDraft}
                      onCheckedChange={(checked) => {
                        setAutoDraft(checked as boolean);
                        handleTogglePref(
                          "isAutoDraftEnabled",
                          checked as boolean,
                        );
                      }}
                    />
                  </div>

                  {/* Auto Triage Toggle */}
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border border-border/60">
                    <div className="flex flex-col gap-0.5">
                      <label className="text-sm font-medium text-foreground">
                        Auto Triage
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Automatic email categorization
                      </p>
                    </div>
                    <Checkbox
                      checked={autoTriage}
                      onCheckedChange={(checked) => {
                        setAutoTriage(checked as boolean);
                        handleTogglePref(
                          "isAutoTriageEnabled",
                          checked as boolean,
                        );
                      }}
                    />
                  </div>

                  {/* Auto Reply Toggle */}
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border border-border/60">
                    <div className="flex flex-col gap-0.5">
                      <label className="text-sm font-medium text-foreground">
                        Auto Reply
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Send auto-replies when away
                      </p>
                    </div>
                    <Checkbox
                      checked={autoReply}
                      onCheckedChange={(checked) => {
                        setAutoReply(checked as boolean);
                        handleTogglePref(
                          "isAutoReplyEnabled",
                          checked as boolean,
                        );
                      }}
                    />
                  </div>

                  {/* Default Snooze Hour */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="snooze-hour"
                      className="text-sm font-medium"
                    >
                      Default Snooze Time
                    </Label>
                    <Input
                      id="snooze-hour"
                      type="time"
                      value={snoozeHour}
                      onChange={(e) => {
                        setSnoozeHour(e.target.value);
                        handleUpdateTime("defaultSnoozeHour", e.target.value);
                      }}
                      className="h-9"
                    />
                  </div>

                  {/* Follow-up Reminder Days */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="reminder-days"
                      className="text-sm font-medium"
                    >
                      Follow-up Reminder (days)
                    </Label>
                    <Input
                      id="reminder-days"
                      type="number"
                      min="1"
                      max="30"
                      value={reminderDays}
                      onChange={(e) => {
                        setReminderDays(e.target.value);
                        handleUpdateTime(
                          "followUpReminderDays",
                          e.target.value,
                        );
                      }}
                      className="h-9"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "labels" && (
            <div className="space-y-6">
              {/* Gmail Labels Section */}
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-foreground mb-1">
                    Gmail Labels
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Create and manage Gmail labels for organizing your emails
                  </p>
                </div>

                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {isLoadingLabels ? (
                    <div className="space-y-2 p-1">
                      <div className="h-12 w-full animate-pulse rounded bg-muted/40 border border-border/40" />
                      <div className="h-12 w-full animate-pulse rounded bg-muted/40 border border-border/40" />
                      <div className="h-12 w-full animate-pulse rounded bg-muted/40 border border-border/40" />
                    </div>
                  ) : labels.length > 0 ? (
                    labels.map((label: any) => (
                      <div
                        key={label.id}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 border border-border/60 hover:bg-muted/60 transition-all"
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          {label.data?.color?.backgroundColor && (
                            <div
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{
                                backgroundColor:
                                  label.data.color.backgroundColor,
                              }}
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-foreground truncate block">
                                {label.data?.name}
                              </span>
                              {label.data?.type === "system" && (
                                <span className="text-[10px] font-mono bg-muted text-muted-foreground px-1.5 py-0.5 rounded shrink-0">
                                  System
                                </span>
                              )}
                            </div>
                            {label.data?.threadsUnread > 0 && (
                              <span className="text-xs text-muted-foreground">
                                {label.data?.threadsUnread} unread
                              </span>
                            )}
                          </div>
                        </div>
                        {!isSystemLabel(label) && (
                          <button
                            onClick={() => handleEditLabel(label)}
                            className="p-1 hover:bg-primary/10 hover:text-primary rounded transition-all ml-2"
                            title="Edit label"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground text-center py-3">
                      No labels found. Create one below to get started.
                    </p>
                  )}
                </div>

                {/* Create Label Form */}
                <form
                  onSubmit={handleCreateLabel}
                  className="space-y-3 pt-4 border-t border-border/60"
                >
                  <div className="space-y-2">
                    <Label htmlFor="label-name">Label Name</Label>
                    <Input
                      id="label-name"
                      placeholder="e.g., Work/Projects, Follow-up, Urgent"
                      value={newLabelName}
                      onChange={(e) => setNewLabelName(e.target.value)}
                      autoFocus
                    />
                    <p className="text-xs text-muted-foreground">
                      Use "/" to create nested labels (e.g., "Work/Projects/Q1")
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="label-list-vis">Sidebar Visibility</Label>
                    <select
                      id="label-list-vis"
                      value={newLabelListVisibility}
                      onChange={(e) =>
                        setNewLabelListVisibility(e.target.value as any)
                      }
                      className="w-full bg-background rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary/50"
                    >
                      <option value="labelShow">
                        Show - Always visible in sidebar
                      </option>
                      <option value="labelHide">
                        Hide - Hidden in "More" dropdown
                      </option>
                      <option value="labelShowIfUnread">
                        Show if Unread - Only visible when unread
                      </option>
                    </select>
                    <p className="text-xs text-muted-foreground">
                      Decide if your Left Sidebar Menu Item should be hidden or
                      visible.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="msg-list-vis">
                      Thread Badge Visibility
                    </Label>
                    <select
                      id="msg-list-vis"
                      value={newMessageListVisibility}
                      onChange={(e) =>
                        setNewMessageListVisibility(e.target.value as any)
                      }
                      className="w-full bg-background rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary/50"
                    >
                      <option value="show">
                        Show - Display colorful badge on emails
                      </option>
                      <option value="hide">
                        Hide - Don't show badge on emails
                      </option>
                    </select>
                    <p className="text-xs text-muted-foreground">
                      Decide if your Thread Stream Card should draw a colorful
                      badge pill next to the email's subject line!
                    </p>
                  </div>

                  <Button
                    type="submit"
                    disabled={
                      !newLabelName.trim() || createLabelMutation.isPending
                    }
                    className="w-full"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {createLabelMutation.isPending
                      ? "Creating..."
                      : "Create Label"}
                  </Button>
                </form>
              </div>
            </div>
          )}
        </div>
      </DialogContent>

      {/* Edit Label Dialog */}
      <Dialog
        open={!!editingLabel}
        onOpenChange={(open) => !open && setEditingLabel(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Label</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveEditLabel} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-label-name">Label Name</Label>
              <Input
                id="edit-label-name"
                value={editLabelName}
                onChange={(e) => setEditLabelName(e.target.value)}
                placeholder="e.g., Work/Projects, Follow-up"
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                Use "/" to organize hierarchically
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-label-list-vis">Sidebar Visibility</Label>
              <select
                id="edit-label-list-vis"
                value={editLabelListVisibility}
                onChange={(e) =>
                  setEditLabelListVisibility(e.target.value as any)
                }
                className="w-full bg-background rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary/50"
              >
                <option value="labelShow">
                  Show - Always visible in sidebar
                </option>
                <option value="labelHide">
                  Hide - Hidden in "More" dropdown
                </option>
                <option value="labelShowIfUnread">
                  Show if Unread - Only visible when unread
                </option>
              </select>
              <p className="text-xs text-muted-foreground">
                Decide if your Left Sidebar Menu Item should be hidden or
                visible.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-msg-list-vis">Thread Badge Visibility</Label>
              <select
                id="edit-msg-list-vis"
                value={editMessageListVisibility}
                onChange={(e) =>
                  setEditMessageListVisibility(e.target.value as any)
                }
                className="w-full bg-background rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary/50"
              >
                <option value="show">
                  Show - Display colorful badge on emails
                </option>
                <option value="hide">Hide - Don't show badge on emails</option>
              </select>
              <p className="text-xs text-muted-foreground">
                Decide if your Thread Stream Card should draw a colorful badge
                pill next to the email's subject line!
              </p>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingLabel(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  !editLabelName.trim() || updateLabelMutation.isPending
                }
              >
                {updateLabelMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
