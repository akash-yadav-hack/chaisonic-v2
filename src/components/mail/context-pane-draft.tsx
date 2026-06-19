"use client";

import { Check, Copy, Loader, Send, Sparkles } from "lucide-react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { Thread } from "@/types";
import { useSendEmailMutation } from "@/tanstack/queries/mail.query";
import { Button } from "../ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../ui/accordion";
import { RiReplyAllFill } from "react-icons/ri";

interface ContextPaneDraftProps {
  thread: Thread;
  fullMessage?: any;
  onSmartReply: (reply: string) => void;
}

function prepareDraftEmail(editor: any, thread: Thread): { to: string; subject: string; body: string; threadId: string } | null {
  const body = editor?.getText() || "";
  if (!body.trim()) {
    toast.error("Email body cannot be empty");
    return null;
  }
  // Extract email from "Name <email@domain.com>" format
  const fromMatch = thread.from?.match(/<([^>]+)>/) || [];
  const recipientEmail = fromMatch[1] || thread.from || "";
  return {
    to: recipientEmail,
    subject: `Re: ${thread.subject}`,
    body,
    threadId: thread.threadId,
  };
}

export function ContextPaneDraft({
  thread,
  fullMessage,
  onSmartReply,
}: ContextPaneDraftProps) {
  const [copied, setCopied] = useState(false);
  const [hasContent, setHasContent] = useState(false);

  const suggestedReplies = fullMessage?.metadata?.suggestedReplies || [];
  const aiDraft = fullMessage?.metadata?.aiDraft || "";

  const editor = useEditor({
    extensions: [StarterKit, Link.configure({ openOnClick: false })],
    content: aiDraft,
    onUpdate: ({ editor }) => {
      setHasContent(editor.getText().trim().length > 0);
    },
  });

  const sendMutation = useSendEmailMutation();

  useEffect(() => {
    if (editor && aiDraft) {
      editor.commands.setContent(aiDraft);
    } else if (editor) {
      editor.commands.clearContent();
    }
  }, [thread?.threadId, editor, aiDraft]);

  useEffect(() => {
    if (sendMutation.isSuccess) {
      toast.success("Email sent successfully!");
      editor?.commands.clearContent();
    }
  }, [sendMutation.isSuccess, editor]);

  useEffect(() => {
    if (sendMutation.isError) {
      const message =
        sendMutation.error instanceof Error
          ? sendMutation.error.message
          : "Failed to send email";
      toast.error(message);
    }
  }, [sendMutation.isError, sendMutation.error]);

  const handleCopy = async () => {
    try {
      const text = editor?.getText() || "";
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Draft copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch (_err) {
      toast.error("Failed to copy draft");
    }
  };

  const handleSmartReplyClick = (reply: string) => {
    if (editor) {
      const currentContent = editor.getHTML();
      const newContent = currentContent
        ? `${currentContent}<p><br></p><p>Thanks, ${reply}</p>`
        : `<p>Thanks, ${reply}</p>`;
      editor.commands.setContent(newContent);
      toast.info(`Added: "${reply}"`);
    }
  };

  return (
    <div className="flex-none border-t border-border backdrop-blur-sm bg-card">
      <Accordion type="single" collapsible defaultValue="">
        <AccordionItem value="draft" className="border-none">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">
              <RiReplyAllFill className="size-5" />
              <span>Send Reply</span>
              {hasContent && (
                <span className="text-xs text-primary">●</span>
              )}
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4 space-y-4 border-t border-border/60">
            {/* TipTap Editor */}
            <div className="bg-muted rounded-lg border border-input/40 overflow-hidden">
              <EditorContent editor={editor} className="tiptap-draft" />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <Button
                variant="default"
                onClick={() => {
                  const payload = prepareDraftEmail(editor, thread);
                  if (payload) {
                    sendMutation.mutate(payload);
                  }
                }}
                disabled={sendMutation.isPending || !hasContent}
                className="flex-1"
              >
                {sendMutation.isPending ? (
                  <>
                    <Loader className="animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    <span>Send</span>
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                onClick={handleCopy}
                className="flex-1"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 mr-2 text-primary" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-2" />
                    <span>Copy</span>
                  </>
                )}
              </Button>
            </div>

            {/* Quick Reply Chips */}
            {suggestedReplies && suggestedReplies.length > 0 && (
              <div className="pt-2 border-t border-border/40 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                  Quick Replies
                </span>
                <div className="flex flex-wrap gap-2">
                  {suggestedReplies.map((reply: string) => (
                    <Button
                      key={reply}
                      variant="outline"
                      size="sm"
                      title={reply}
                      className="w-fit max-w-[220px]"
                      onClick={() => handleSmartReplyClick(reply)}
                    >
                      <span className="truncate">+ {reply}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <style>{`
        .tiptap-draft {
          min-height: 150px;
          max-height: 250px;
          overflow-y: auto;
          padding: 11px;
        }
        .tiptap-draft .ProseMirror {
          outline: none;
          font-size: 15px;
          line-height: 1.6;
          color: inherit;
        }
        .tiptap-draft .ProseMirror p {
          margin: 8px 0;
        }
      `}</style>
    </div>
  );
}
