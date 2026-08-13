"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // Log the real error server-side for diagnosis; never surface raw internal
    // text/stack to the user.
    console.error("ErrorBoundary caught:", error, info?.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="sl-card mx-auto max-w-md mt-8 p-6 text-center">
          <div className="w-12 h-12 rounded-none bg-destructive/10 flex items-center justify-center text-destructive mx-auto mb-4">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold font-sans text-foreground mb-2">
            Something went wrong
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            We hit an unexpected error. Your work is safe — try reloading, or continue from where you were.
          </p>
          <div className="flex items-center justify-center gap-2">
            <button
              className="px-4 py-2 rounded-none border border-border text-foreground hover:bg-secondary text-sm font-medium"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
            <button
              className="px-4 py-2 rounded-none bg-primary text-primary-foreground text-sm font-medium"
              onClick={this.handleReset}
            >
              Try again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
