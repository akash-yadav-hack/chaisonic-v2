import DOMPurify from "dompurify";

interface EmailContentProps {
  content: string | undefined;
}

export function EmailContent({ content }: EmailContentProps) {
  if (!content) {
    return (
      <div className="text-sm text-muted-foreground italic p-4">
        No content available
      </div>
    );
  }

  const sanitized = DOMPurify.sanitize(content);

  return (
    <div className="bg-white p-4 w-full h-full overflow-auto">
      <div
        dangerouslySetInnerHTML={{ __html: sanitized }}
        style={{
          fontSize: "15px",
          lineHeight: "1.7",
          color: "#333",
        }}
      />
    </div>
  );
}
