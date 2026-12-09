import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AgentStoreProvider } from "@/lib/agent-store";
import AgentShell from "@/components/AgentShell";

export const metadata: Metadata = {
  title: "amAIze — AI Social Media Agent Layer",
  description:
    "Multi-company AI agent orchestration layer for content scripting, AI video generation, multi-platform publishing, and approval-first engagement.",
  icons: {
    icon: [{ url: "/icon.png", sizes: "512x512", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <AgentStoreProvider>
            <AgentShell>{children}</AgentShell>
          </AgentStoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
