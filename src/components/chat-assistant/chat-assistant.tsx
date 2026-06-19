"use client";

import {
    Conversation,
    ConversationContent,
    ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { RiAttachment2 } from "react-icons/ri";
import {
    Message,
    MessageContent,
    MessageResponse,
    MessageBranch,
    MessageBranchContent,
} from "@/components/ai-elements/message";
import type { PromptInputMessage } from "@/components/ai-elements/prompt-input";
import { Sparkles, Check, Loader2, Mail, Calendar, Search, Plus, X } from "lucide-react";
import {
    Attachment,
    AttachmentPreview,
    AttachmentRemove,
    Attachments,
} from "@/components/ai-elements/attachments";
import {
    PromptInput,
    PromptInputBody,
    PromptInputSubmit,
    PromptInputTextarea,
    PromptInputFooter,
    PromptInputTools,
    PromptInputHeader,
    usePromptInputAttachments,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { UIMessage as AiMessage, useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useCallback, useMemo, useState } from "react";
import React from "react";
import { toast } from "sonner";
import { cn, generateUUID } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { mailKeys } from "@/tanstack/queries/mail.query";
import { calendarKeys } from "@/tanstack/queries/calendar.query";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Suggestions, Suggestion } from "@/components/ai-elements/suggestion";
import { renderAIMessageComponent } from "@/lib/ai-message-renderer";
import { Logo } from "../logo";

interface ChatAssistantProps {
    initialMessages?: AiMessage[];
    onRefresh?: () => void;
    projectId: string;
    isOpen?: boolean;
    setIsOpen?: (open: boolean) => void;
    context?: any;
    generationId?: string;
    className?: string;
}

const CHAT_MESSAGE_CHAR_LIMIT = 4000;

const quickStartSuggestions = [
    {
        icon: Mail,
        title: "Show unread emails",
        description: "View my unread messages",
    },
    {
        icon: Search,
        title: "Search emails",
        description: "Find emails by sender or subject",
    },
    {
        icon: Calendar,
        title: "List calendar events",
        description: "View my upcoming events",
    },
    {
        icon: Plus,
        title: "Create event",
        description: "Schedule a new meeting",
    },
];

function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
}

const AttachmentItem = ({
    attachment,
    onRemove,
}: {
    attachment: any & { id: string };
    onRemove: (id: string) => void;
}) => {
    const handleRemove = useCallback(() => onRemove(attachment.id), [onRemove, attachment.id]);

    return (
        <TooltipProvider delayDuration={0}>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Attachment data={attachment} onRemove={handleRemove}>
                        <AttachmentPreview className="rounded-full border border-border" />
                        <AttachmentRemove />
                    </Attachment>
                </TooltipTrigger>
                <TooltipContent side="top" className="px-2 py-1 text-xs max-w-[200px] truncate">
                    {attachment.filename}
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};

const PromptInputAttachmentsDisplay = () => {
    const attachments = usePromptInputAttachments();
    const handleRemove = useCallback((id: string) => attachments.remove(id), [attachments]);

    if (attachments.files.length === 0) return null;

    return (
        <Attachments variant="inline" className="p-2 gap-1.5 flex items-center">
            {attachments.files.map((attachment) => (
                <AttachmentItem key={attachment.id} attachment={attachment} onRemove={handleRemove} />
            ))}
        </Attachments>
    );
};

const DirectAddAttachment = () => {
    const { openFileDialog } = usePromptInputAttachments();
    return (
        <TooltipProvider delayDuration={400}>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-lg" onClick={() => openFileDialog()}>
                        <RiAttachment2 className="h-4 w-4" />
                    </Button>
                </TooltipTrigger>
                <TooltipContent side="top" className="px-2 py-1 text-xs">
                    Add photos or files (e.g., .csv, .json)
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};

const EmptyChatState = ({ onSuggestionClick }: { onSuggestionClick: (s: string) => void }) => {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] py-10 px-2 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <Logo />
            <br />
            <div className="text-center  mb-8 space-y-1.5 max-w-sm">
                <h1 className="text-xl font-semibold tracking-tight text-foreground">
                    {getGreeting()}
                </h1>
                <p className="text-sm text-muted-foreground leading-normal">
                    Manage your emails and calendar with dynamic AI workspace pipelines.
                </p>
            </div>
            <Suggestions className="w-full grid grid-cols-2 gap-2.5">
                {quickStartSuggestions.map((suggestion) => (
                    <Suggestion
                        key={suggestion.title}
                        suggestion={suggestion.description}
                        onClick={onSuggestionClick}
                        className="h-auto p-3.5 rounded-xl flex flex-col items-start gap-2.5 bg-card border-border hover:border-primary/30 hover:bg-accent/40 transition-all text-left"
                        variant="outline"
                    >
                        <div className="bg-primary/5 p-2 rounded-lg border border-primary/10">
                            <suggestion.icon className="h-4 w-4 text-primary shrink-0" />
                        </div>
                        <div className="space-y-0.5">
                            <h3 className="font-medium text-xs text-foreground tracking-tight">{suggestion.title}</h3>
                        </div>
                    </Suggestion>
                ))}
            </Suggestions>
        </div>
    );
};

const UserMessage = ({ message }: { message: any }) => {
    const rendered: React.ReactNode[] = [];
    let gallery: any[] = [];

    const flushGallery = (key: string) => {
        if (gallery.length === 0) return;
        rendered.push(
            <div key={key} className="flex flex-wrap justify-end gap-1.5 max-w-[85%]">
                {gallery.map((p, i) => (
                    <Attachment key={i} data={p} className="h-16 w-16 shrink-0">
                        <AttachmentPreview className="rounded-xl bg-muted" />
                    </Attachment>
                ))}
            </div>
        );
        gallery = [];
    };

    if (message.parts && message.parts.length > 0) {
        message.parts.forEach((part: any, idx: number) => {
            if (part.type === "image" || part.type === "file") {
                gallery.push(part);
            } else {
                flushGallery(`gallery-${idx}`);
                if (part.type === "text") {
                    rendered.push(
                        <MessageContent
                            key={idx}
                            className="text-sm leading-relaxed bg-primary text-primary-foreground p-3 px-4 rounded-2xl rounded-tr-sm shadow-sm max-w-[85%]"
                        >
                            <MessageResponse className="bg-transparent border-0 p-0 text-inherit leading-relaxed">
                                {part.text}
                            </MessageResponse>
                        </MessageContent>
                    );
                }
            }
        });
        flushGallery("gallery-end");
    } else if (message.content) {
        rendered.push(
            <MessageContent
                key="text-content"
                className="text-sm leading-relaxed bg-primary text-primary-foreground p-3 px-4 rounded-2xl rounded-tr-sm shadow-sm max-w-[85%]"
            >
                <MessageResponse className="bg-transparent border-0 p-0 text-inherit leading-relaxed">
                    {message.content}
                </MessageResponse>
            </MessageContent>
        );
    }

    return (
        <div className="flex flex-col items-end gap-2 w-full animate-in fade-in slide-in-from-right-2 duration-300">
            {rendered}
        </div>
    );
};

export function ChatAssistant({
    projectId,
    isOpen,
    setIsOpen,
    className
}: ChatAssistantProps) {
    const [input, setInput] = useState("");
    const queryClient = useQueryClient();

    const transport = useMemo(
        () =>
            new DefaultChatTransport({
                api: `/api/assistant`,
                prepareSendMessagesRequest: ({ id, messages }) => ({
                    body: { id: projectId, messages },
                }),
            }),
        [projectId]
    );

    const { messages, status: chatStatus, sendMessage } = useChat({
        id: projectId || "",
        transport,
        generateId: generateUUID,
        onError: (error) => {
            console.error("Chat error:", error);
            toast.error("An error occurred during generation.");
        },
        onFinish: () => {
            // 🚀 Invalidate mail and calendar queries when chat finishes
            queryClient.invalidateQueries({ queryKey: mailKeys.allThreads });
            queryClient.invalidateQueries({ queryKey: calendarKeys.allEvents });
            console.log("[Chat] Generation finished, invalidated mail and calendar queries");
        }
    });

    const handleSubmit = useCallback(
        async (message: PromptInputMessage) => {
            const text = message.text || input;
            if (!text?.trim()) return;

            sendMessage({
                parts: [{ type: "text", text }]
            });
            setInput("");
        },
        [sendMessage, input]
    );

    const isSubmitDisabled = useMemo(
        () => !input || chatStatus === "streaming" || input.length > CHAT_MESSAGE_CHAR_LIMIT,
        [input, chatStatus]
    );

    if (!isOpen) return null;

    return (
        <div className={cn("flex flex-col h-full shrink-0 relative overflow-hidden w-[400px] border-t-3  border-l border-accent bg-background/50 border-t-primary/80 backdrop-blur-md animate-in fade-in slide-in-from-right-4 duration-300", className)}>
            {/* Header with close button */}
            <div className="flex items-center justify-between px-4 py-1 border-b border-border/50 shrink-0 bg-card/30">
                <div className="flex items-center gap-2">
                    <Logo className="size-6 text-primary" />
                    <span className="font-semibold text-sm text-foreground">Chai Sonic</span>
                </div>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-lg"
                    onClick={() => setIsOpen?.(false)}
                >
                    <X className="h-4 w-4" />
                </Button>
            </div>

            <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative">

                {/* Subtle Outstanding Premium Background Ambient Glow */}
                <div className="absolute inset-0 z-0 bg-gradient-to-b from-secondary/70 via-transparent to-secondary/10 pointer-events-none" />
                <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-primary/[0.03] blur-[80px] rounded-full pointer-events-none" />

                <Conversation className="flex-1 bg-transparent relative z-10">
                    <ConversationContent className="p-4 w-full mx-auto space-y-5 conversation-content">

                        {messages.length === 0 && <EmptyChatState onSuggestionClick={(text) => setInput(text)} />}

                        {messages.map((message) => (
                            <MessageBranch defaultBranch={0} key={message.id}>
                                <MessageBranchContent>
                                    <Message from={message.role}>
                                        <div className="max-w-full w-full">
                                            {message.role === "assistant" ? (
                                                <div className="bg-card/70 border border-border/80 shadow-sm rounded-2xl rounded-tl-sm p-3.5 space-y-3">
                                                    <MessageContent className="text-sm leading-relaxed text-foreground">
                                                        {message.parts && message.parts.map((part: any, idx) => {
                                                            if (part.type === "text") {
                                                                return (
                                                                    <MessageResponse key={`text-${idx}`} className="bg-transparent border-0 p-0 text-inherit leading-relaxed">
                                                                        {part.text}
                                                                    </MessageResponse>
                                                                );
                                                            }

                                                            const toolName = part.toolName ?? (part.type?.startsWith("tool-") ? part.type.replace("tool-", "") : null);

                                                            if (toolName) {
                                                                const isResult = part.state === "output-available" || part.type === "tool-output-available";

                                                                if (toolName === "render_email_preview" && isResult) {
                                                                    const toolResult = part.result || part.output || {};
                                                                    const emailData = toolResult?.data || toolResult;

                                                                    if (emailData && typeof emailData === "object") {
                                                                        const component = renderAIMessageComponent(emailData);
                                                                        if (component) return <div key={`email-tool-${idx}`} className="w-full my-2">{component}</div>;
                                                                    }
                                                                }

                                                                if (toolName === "render_event_preview" && isResult) {
                                                                    const toolResult = part.result || part.output || {};
                                                                    const eventData = toolResult?.data || toolResult;

                                                                    if (eventData && typeof eventData === "object") {
                                                                        const component = renderAIMessageComponent(eventData);
                                                                        if (component) return <div key={`event-tool-${idx}`} className="w-full my-2">{component}</div>;
                                                                    }
                                                                }

                                                                return (
                                                                    <div key={`tool-${idx}`} className="text-xs text-muted-foreground inline-flex items-center gap-1.5 bg-muted/40 border border-border/40 px-2.5 py-1 rounded-md mt-2">
                                                                        {isResult ? <Check className="h-3 w-3 text-emerald-500" /> : <Loader2 className="h-3 w-3 animate-spin text-primary" />}
                                                                        <span className="capitalize">{toolName.replace(/_/g, " ")}</span>
                                                                    </div>
                                                                );
                                                            }
                                                            return null;
                                                        })}
                                                    </MessageContent>
                                                </div>
                                            ) : (
                                                <UserMessage message={message} />
                                            )}
                                        </div>
                                    </Message>
                                </MessageBranchContent>
                            </MessageBranch>
                        ))}

                        {chatStatus === "submitted" && (
                            <div className="flex items-center gap-2.5 p-3 px-4 bg-muted/30 border border-border/40 rounded-xl w-max animate-pulse">
                                <Sparkles className="text-primary h-4 w-4 shrink-0" />
                                <Shimmer className="text-xs font-medium tracking-tight text-foreground">Analyzing pipeline content...</Shimmer>
                            </div>
                        )}

                    </ConversationContent>
                    <ConversationScrollButton className="right-4 bottom-4 bg-primary text-primary-foreground shadow-lg hover:bg-primary/90" />
                </Conversation>
            </div>

            {/* Input Form Wrapper Area */}
            <div className="w-full p-3  elative z-20">
                <PromptInput
                    globalDrop
                    multiple
                    maxFiles={3}
                    maxFileSize={1024 * 1024}
                    onError={(err) => {
                        if (err.code === "max_files") toast.error("Max 3 attachments allowed.");
                        if (err.code === "max_file_size") toast.error("File size limit is 1MB.");
                    }}
                    onSubmit={handleSubmit}
                    className="rounded-xl bg-secondary w-full border-2 border-accent shadow-none"
                >
                    <PromptInputBody className="rounded-xl!">
                        <PromptInputTextarea
                            className="min-h-9 p-3 text-sm focus-visible:ring-0 placeholder:text-muted-foreground/60"
                            onChange={(e) => setInput(e.target.value)}
                            value={input}
                            maxLength={CHAT_MESSAGE_CHAR_LIMIT}
                            placeholder="Search emails, manage calendar, or ask anything..."

                        />
                    </PromptInputBody>
                    <PromptInputFooter className="px-2 pb-2 pt-0 flex items-center justify-between">
                        <PromptInputTools className="flex items-center gap-1">
                            {input.length > 100 && (
                                <div className={cn(
                                    "text-[10px] font-medium px-2 py-0.5 rounded-md bg-muted text-muted-foreground transition-all",
                                    input.length > CHAT_MESSAGE_CHAR_LIMIT * 0.95 && "text-destructive bg-destructive/10 font-bold"
                                )}>
                                    {input.length} / {CHAT_MESSAGE_CHAR_LIMIT}
                                </div>
                            )}
                        </PromptInputTools>
                        <PromptInputSubmit className="h-7 w-7 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors" disabled={isSubmitDisabled} status={chatStatus} />
                    </PromptInputFooter>
                </PromptInput>
            </div>
        </div>
    );
}