/**
 * Purpose:
 *   Catches render errors and shows a retry card (reads the saved language itself, as it sits above the provider).
 *
 * Changes:
 *   2026-12-22: Visible text moved to the i18n layer (src/i18n/en/flow.ts).
 */
import React, { Component, ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DE, EN, type MessageKey } from "@/i18n";

// The boundary sits above <LanguageProvider>, so it cannot use useI18n().
// It reads the same choice (?lang=, then the saved one) straight from the browser.
function isDe(): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    return (q === "de" || q === "en" ? q : window.localStorage.getItem("mdr-lang")) === "de";
  } catch { return false; }
}

function tr(key: MessageKey): string {
  let lang = "en";
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    lang = q === "de" || q === "en" ? q : window.localStorage.getItem("mdr-lang") || "en";
  } catch { /* storage blocked: English */ }
  return ((lang === "de" && DE[key]) || EN[key]) as string;
}

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Error caught by ErrorBoundary:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return <>{this.props.fallback}</>;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="max-w-md w-full p-6 bg-white rounded-lg shadow-lg">
            <div className="flex items-center justify-center w-16 h-16 mx-auto bg-red-100 rounded-full">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-center text-gray-900">
              {tr('flow.error.title')}
            </h2>
            <p className="mt-2 text-center text-gray-600">
              {(!isDe() && this.state.error?.message) || tr('flow.error.fallback')}
            </p>
            <Button
              onClick={this.handleReset}
              className="mt-6 w-full"
              variant="default"
            >
              {tr('flow.error.retry')}
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}