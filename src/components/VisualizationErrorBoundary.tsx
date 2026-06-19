import React, { Component, ReactNode, ErrorInfo } from "react";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackText?: string;
  isStreaming?: boolean;
  componentName?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorCount: number;
  lastErrorTime: number;
  showDetails: boolean;
}

const ERROR_RESET_TIME = 2000;
const MAX_ERROR_COUNT = 3;

class VisualizationErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorCount: 0,
      lastErrorTime: 0,
      showDetails: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Visualization Error:", error, errorInfo);

    const now = Date.now();
    const timeSinceLastError = now - this.state.lastErrorTime;

    this.setState((prevState) => {
      const isRapidError = timeSinceLastError < ERROR_RESET_TIME;
      return {
        errorInfo,
        errorCount: isRapidError ? prevState.errorCount + 1 : 1,
        lastErrorTime: now,
      };
    });
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorCount: 0,
      showDetails: false,
    });
  };

  toggleDetails = () => {
    this.setState(prev => ({ showDetails: !prev.showDetails }));
  };

  override render() {
    if (this.state.hasError) {
      const { error, errorInfo, showDetails } = this.state;
      const { isStreaming, componentName = "visual" } = this.props;

      const isInfiniteLoopError = error?.message?.includes("Maximum update depth exceeded");

      // Case 1: Active Streaming & Recoverable Error
      if (isStreaming && isInfiniteLoopError && this.state.errorCount < MAX_ERROR_COUNT) {
        return (
          <div className="w-full min-h-[300px] flex items-center justify-center border border-dashed rounded-xl bg-muted/5 animate-pulse">
            <div className="flex flex-col items-center gap-3 text-muted-foreground/50">
              <RefreshCw className="h-5 w-5 animate-spin" />
              <span className="text-xs font-medium uppercase tracking-widest">Optimizing View...</span>
            </div>
          </div>
        );
      }

      // Case 2: Clean Error State for Normal User
      return (
        <Card className="border-border/40 bg-card/30 backdrop-blur-sm shadow-none w-full overflow-hidden transition-all duration-300">
          <CardContent className="p-0">
            <div className="min-h-[300px] flex flex-col items-center justify-center p-8 space-y-6">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-3 rounded-full bg-muted/20 text-muted-foreground/60">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-foreground/80">Unable to display {componentName.toLowerCase()} view</h3>
                  <p className="text-xs text-muted-foreground/60 max-w-[240px] leading-relaxed">
                    There was a problem rendering this {componentName.toLowerCase()}.
                    Refresh the page or try again in a few moments.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={this.handleReset}
                  className="h-9 px-4 rounded-full border-border/60 hover:bg-muted/50 transition-colors gap-2"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Try Again
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={this.toggleDetails}
                  className="h-9 px-3 rounded-full text-muted-foreground/40 hover:text-muted-foreground/80 hover:bg-transparent transition-colors text-[10px] uppercase tracking-widest font-bold"
                >
                  {showDetails ? (
                    <>Hide Details <ChevronUp className="h-3 w-3 ml-1" /></>
                  ) : (
                    <>Technical Details <ChevronDown className="h-3 w-3 ml-1" /></>
                  )}
                </Button>
              </div>
            </div>

            {showDetails && (
              <div className="px-6 pb-6 animate-in slide-in-from-top-1 duration-200">
                <div className="p-4 rounded-xl bg-muted/20 border border-border/10 font-mono text-[10px] leading-relaxed text-muted-foreground/80 space-y-3">
                  <div className="flex items-center gap-2 border-b border-border/5 pb-2 uppercase tracking-tighter opacity-50">
                    <span className="font-bold">Error Info:</span>
                    <span>{error?.message || "Render exception"}</span>
                  </div>
                  <div className="opacity-40 overflow-hidden line-clamp-3">
                    {errorInfo?.componentStack}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

export default VisualizationErrorBoundary;
