import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Nunito_Sans, Poppins } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/providers/app-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { cn } from "@/lib/utils";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

const secondaryFont = Nunito_Sans({
  variable: "--font-nunito-sans",
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: "Chai Sonic | AI-Powered Email & Calendar Management",
  description:
    "Experience the future of productivity. Chai Sonic combines AI intelligence with blazing-fast keyboard shortcuts to transform how you manage email and calendar. One-sentence commands. Instant execution.",
  keywords: [
    "email management",
    "calendar management",
    "AI assistant",
    "productivity tools",
    "keyboard shortcuts",
    "Gmail management",
    "Google Calendar",
    "AI-powered workflow",
    "email automation",
    "calendar automation",
  ],
  authors: [{ name: "Chai Sonic" }],
  creator: "Chai Sonic",
  openGraph: {
    title: "Chai Sonic | AI-Powered Email & Calendar Management",
    description:
      "AI that understands your workflow. Execute complex email and calendar tasks with natural language commands. Built for speed, focus, and deep work.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Chai Sonic | AI-Powered Email & Calendar Management",
    description:
      "Command your day in seconds. Natural language AI automation for email and calendar. Keyboard-first. Lightning fast.",
  },
  viewport: "width=device-width, initial-scale=1, maximum-scale=5",
  robots: "index, follow",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("font-sans", geist.variable)}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "Chai Sonic",
              description:
                "AI-powered email and calendar management for deep work. Command your workflow with natural language. Execute complex tasks instantly.",
              url: "https://chaisonic.com",
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web-based",
              offers: {
                "@type": "Offer",
                price: "0",
                priceCurrency: "USD",
              },
              author: {
                "@type": "Organization",
                name: "Chai Sonic",
              },
            }),
          }}
        />
      </head>
      <body
        className={`${geist.variable} ${secondaryFont.variable} min-h-screen bg-sidebar font-sans antialiased`}
      >
        <QueryProvider>
          <AppProvider>{children}</AppProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
