"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import { useEffect, useState } from "react";

interface RichTextViewerProps {
  content: string | undefined;
}

export function RichTextViewer({ content }: RichTextViewerProps) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const editor = useEditor(
    {
      extensions: [
        StarterKit,
        Link.configure({
          openOnClick: false,
          autolink: true,
        }),
        Image.configure({
          allowBase64: true,
          inline: false,
        }),
      ],
      content: content || "",
      editable: false,
      immediatelyRender: false,
    },
    []
  );


  if (!isClient) {
    return null;
  }

  if (!content) {
    return (
      <div className="text-xs text-muted-foreground italic">
        No content available
      </div>
    );
  }

  return (
    <EditorContent
      editor={editor}
    />
  );
}
