import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-8 text-center text-white">
          <div className="bg-red-500/20 text-red-200 p-8 rounded-3xl max-w-2xl border border-red-500/30 shadow-2xl">
            <h1 className="text-4xl font-bold mb-4 flex items-center justify-center gap-3">
              <span>⚠️</span> Application Error
            </h1>
            <p className="text-xl mb-6 opacity-90">
              NexCura encountered an unexpected error.
            </p>
            <div className="bg-black/40 p-4 rounded-xl text-left font-mono text-sm overflow-auto mb-8 border border-white/10">
              {this.state.error?.toString()}
            </div>
            <button
              onClick={() => window.location.reload()}
              className="px-8 py-3 bg-white text-slate-900 font-bold rounded-full hover:bg-slate-200 transition-colors shadow-lg"
            >
              Restart Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
