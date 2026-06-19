"use client";

import { useEffect } from "react";
import { useUserStore } from "@/stores/user.store";
import { TooltipProvider } from "../ui/tooltip";
import { ThemeProvider } from "./theme-provider";

function UserInitializer({ children }: { children: React.ReactNode }) {
  const initializeUser = useUserStore((state) => state.initializeUser);

  useEffect(() => {
    initializeUser();
  }, [initializeUser]);

  return children;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  return (
    <UserInitializer>
      <TooltipProvider>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </TooltipProvider>
    </UserInitializer>
  );
}
