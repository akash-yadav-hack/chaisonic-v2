"use client";

import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

interface DownloadButtonProps {
  url: string;
  fileName: string;
  className?: string;
}

export function DownloadButton({
  url,
  fileName,
  className = "",
}: DownloadButtonProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (isDownloading) return;

    setIsDownloading(true);
    try {
      // Strip any query/resize parameters to query the raw high-resolution original asset
      const originalUrl = url.split("?")[0];
      const response = await fetch(originalUrl);
      if (!response.ok) throw new Error("Failed to fetch image");

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Failed to download image:", err);
      window.open(url, "_blank");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Button
      size={"sm"}
      variant={"secondary"}
      onClick={handleDownload}
      disabled={isDownloading}
      className={`flex items-center gap-1 hover:bg-secondary/80 disabled:opacity-80 cursor-pointer ${className}`}
    >
      {isDownloading ? (
        <>
          <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />
          <span className="text-xs font-medium text-foreground">Saving...</span>
        </>
      ) : (
        <>
          <Download className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-medium text-foreground">Download</span>
        </>
      )}
    </Button>
  );
}

export default DownloadButton;
