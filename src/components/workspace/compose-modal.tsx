"use client";

import { Send, X, Paperclip, MoreVertical, File, Trash2, Loader2 } from "lucide-react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import { useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app.store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EditorToolbar } from "./editor-toolbar";

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB total
const MAX_SINGLE_FILE = 20 * 1024 * 1024; // 20MB per file

interface AttachmentFile {
  id: string;
  file: File;
  preview?: string;
}

export function ComposeModal() {
  const isComposeOpen = useAppStore((state) => state.isComposeOpen);
  const setIsComposeOpen = useAppStore((state) => state.setIsComposeOpen);

  const [toEmail, setToEmail] = useState("");
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [subject, setSubject] = useState("");
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const [totalAttachmentSize, setTotalAttachmentSize] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [hasContent, setHasContent] = useState(false);
  const toInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [StarterKit, Link.configure({ openOnClick: false })],
    content: "",
    onUpdate: ({ editor }) => {
      setHasContent(editor.getText().trim().length > 0);
    },
  });

  useEffect(() => {
    if (isComposeOpen && toInputRef.current) {
      setTimeout(() => toInputRef.current?.focus(), 100);
    }
  }, [isComposeOpen]);

  useEffect(() => {
    const size = attachments.reduce((sum, att) => sum + att.file.size, 0);
    setTotalAttachmentSize(size);
  }, [attachments]);

  const handleClose = () => {
    setIsComposeOpen(false);
    setToEmail("");
    setCc("");
    setBcc("");
    setSubject("");
    editor?.commands.clearContent();
    setAttachments([]);
    setShowCc(false);
    setShowBcc(false);
    setHasContent(false);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    for (const file of files) {
      if (file.size > MAX_SINGLE_FILE) {
        toast.error(`File "${file.name}" exceeds 20MB limit`);
        continue;
      }

      if (totalAttachmentSize + file.size > MAX_FILE_SIZE) {
        toast.error("Total attachment size exceeds 25MB limit");
        break;
      }

      const isImage = file.type.startsWith("image/");
      let preview: string | undefined;

      if (isImage) {
        preview = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      }

      const attachment: AttachmentFile = {
        id: `${Date.now()}-${Math.random()}`,
        file,
        preview,
      };

      setAttachments((prev) => [...prev, attachment]);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((att) => att.id !== id));
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!toEmail.trim()) {
      toast.error("Recipient email is required");
      return;
    }

    if (!subject.trim()) {
      toast.error("Subject is required");
      return;
    }

    const body = editor?.getHTML() || "";
    if (!body.trim() || body === "<p></p>") {
      toast.error("Email body cannot be empty");
      return;
    }

    setIsLoading(true);

    try {
      const payload = {
        to: toEmail.trim(),
        subject: subject.trim(),
        body,
        ...(cc.trim() && { cc: cc.trim() }),
        ...(bcc.trim() && { bcc: bcc.trim() }),
      };

      const response = await fetch("/api/mail/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send email");
      }

      toast.success("Email sent successfully!");
      handleClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to send email";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const canSend = hasContent && toEmail.trim().length > 0 && subject.trim().length > 0;

  return (
    <Dialog open={isComposeOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-2xl gap-0 p-0 overflow-hidden border-border bg-background shadow-2xl flex flex-col max-h-[85vh]">

        {/* Header */}
        <DialogHeader className="px-6 py-4 flex flex-row items-center justify-between border-b border-border/60 shrink-0">
          <DialogTitle className="text-base font-semibold text-foreground">
            Compose Email
          </DialogTitle>
        </DialogHeader>

        {/* Form Body Wrap */}
        <form onSubmit={handleSend} className="flex flex-col flex-1 overflow-hidden">

          {/* Recipients Section */}
          <div className="px-6 py-3 space-y-2 border-b border-border/50 shrink-0">
            {/* To Field */}
            <div className="flex items-center gap-3 h-9">
              <label className="text-sm font-medium text-muted-foreground w-12">To</label>
              <Input
                ref={toInputRef}
                type="email"
                disabled={isLoading}
                placeholder="recipient@example.com"
                value={toEmail}
                onChange={(e) => setToEmail(e.target.value)}
                className="flex-1 h-8 bg-transparent border-none shadow-none px-0 focus-visible:ring-0 text-sm placeholder:text-muted-foreground/60 text-foreground"
              />
            </div>

            {/* Cc Field */}
            {showCc && (
              <div className="flex items-center gap-3 h-9 border-t border-border/30 pt-1">
                <label className="text-sm font-medium text-muted-foreground w-12">Cc</label>
                <Input
                  type="email"
                  disabled={isLoading}
                  placeholder="cc@example.com"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                  className="flex-1 h-8 bg-transparent border-none shadow-none px-0 focus-visible:ring-0 text-sm placeholder:text-muted-foreground/60 text-foreground"
                />
              </div>
            )}

            {/* Bcc Field */}
            {showBcc && (
              <div className="flex items-center gap-3 h-9 border-t border-border/30 pt-1">
                <label className="text-sm font-medium text-muted-foreground w-12">Bcc</label>
                <Input
                  type="email"
                  disabled={isLoading}
                  placeholder="bcc@example.com"
                  value={bcc}
                  onChange={(e) => setBcc(e.target.value)}
                  className="flex-1 h-8 bg-transparent border-none shadow-none px-0 focus-visible:ring-0 text-sm placeholder:text-muted-foreground/60 text-foreground"
                />
              </div>
            )}

            {/* Field Toggles */}
            {(!showCc || !showBcc) && (
              <div className="flex gap-3 pl-15 text-xs text-muted-foreground/80">
                {!showCc && (
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => setShowCc(true)}
                    className="hover:text-foreground transition-colors font-medium"
                  >
                    + Cc
                  </button>
                )}
                {!showBcc && (
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => setShowBcc(true)}
                    className="hover:text-foreground transition-colors font-medium"
                  >
                    + Bcc
                  </button>
                )}
              </div>
            )}

            {/* Subject Field */}
            <div className="flex items-center gap-3 h-9 border-t border-border/50 pt-1">
              <label className="text-sm font-medium text-muted-foreground w-12">Subject</label>
              <Input
                type="text"
                disabled={isLoading}
                placeholder="Subject line"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="flex-1 h-8 bg-transparent border-none shadow-none px-0 focus-visible:ring-0 text-sm placeholder:text-muted-foreground/60 text-foreground"
              />
            </div>
          </div>

          {/* Editor Toolbar Option */}
          <div className="shrink-0 border-b border-border/50 px-4 py-1.5 bg-muted/20">
            <EditorToolbar editor={editor} />
          </div>

          {/* Editor Content Display Canvas */}
          <div className="flex-1 overflow-y-auto px-6 py-4 bg-background">
            <div className="min-h-[220px] focus-within:outline-none">
              <EditorContent editor={editor} className="tiptap-compose-area [&_.ProseMirror]:outline-none text-sm text-foreground leading-relaxed" />
            </div>
          </div>

          {/* Attachments Section Drawer */}
          {attachments.length > 0 && (
            <div className="border-t border-border/50 px-6 py-3 shrink-0 bg-muted/20 max-h-44 overflow-y-auto">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-foreground tracking-tight">Attachments ({attachments.length})</h4>
                  <span className="text-[11px] text-muted-foreground font-medium">
                    {formatFileSize(totalAttachmentSize)} / 25MB
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="relative group bg-card border border-border rounded-lg p-2 flex items-center gap-2.5 hover:border-border/80 transition-all pr-8"
                    >
                      {att.preview ? (
                        <img
                          src={att.preview}
                          alt={att.file.name}
                          className="w-8 h-8 object-cover rounded-md shrink-0 border border-border/50"
                        />
                      ) : (
                        <div className="w-8 h-8 bg-muted rounded-md shrink-0 flex items-center justify-center border border-border/50">
                          <File className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium truncate text-foreground" title={att.file.name}>
                          {att.file.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground font-medium">
                          {formatFileSize(att.file.size)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeAttachment(att.id)}
                        className="absolute right-1 h-6 w-6 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Action Footer Drawer */}
          <div className="border-t border-border/60 px-6 py-3 flex items-center justify-between shrink-0 bg-muted/30">
            <div className="flex items-center gap-1">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                disabled={isLoading}
                onChange={handleFileSelect}
                className="hidden"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isLoading}
                onClick={() => fileInputRef.current?.click()}
                className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-md"
                title="Attach files"
              >
                <Paperclip className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isLoading}
                className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-md"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isLoading}
                onClick={handleClose}
                className="text-muted-foreground hover:text-foreground h-8 text-xs font-medium"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isLoading || !canSend}
                className="gap-2 h-8 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-primary-foreground" />
                    <span className="font-semibold">Sending...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 text-primary-foreground" />
                    <span>Send</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}