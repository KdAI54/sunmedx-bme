import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): State {
    const raw = error instanceof Error ? error.message : String(error || 'Unexpected error');
    let friendly = raw;
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error) {
        friendly = `Permission or data error (${parsed.operationType || 'read'} on ${parsed.path || 'workspace'}): ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: friendly };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 font-body text-[#0F172A]">
          <div className="w-full max-w-lg rounded-sm border border-[#E2E8F0] bg-white p-6">
            <div className="flex items-center gap-2.5 text-red-700">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h1 className="font-heading text-[18px] font-bold">Workspace error</h1>
            </div>
            <p className="mt-3 text-[13.5px] leading-[1.6] text-slate-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#0369A1] px-4 text-[13px] font-medium text-white hover:bg-[#075985]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reload workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
