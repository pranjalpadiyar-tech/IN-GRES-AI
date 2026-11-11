import React, { useState, Component, ErrorInfo, ReactNode } from 'react';
import { AppSidebar } from '../components/layout/AppSidebar';
import { TopNav } from '../components/layout/TopNav';
import { IndiaGroundwaterMap } from '../components/groundwater/IndiaGroundwaterMap';
import { RotateCcw, AlertTriangle } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class MapErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('MapErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#080909] text-[#e0e0d7] font-sans">
          <div className="max-w-md w-full bg-[#111312] border border-white/[0.08] rounded-2xl p-6 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6 text-amber-400" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">Map View Encountered an Issue</h3>
            <p className="text-xs text-[#a0a09b] mb-6 leading-relaxed">
              {this.state.error?.message || 'A temporary rendering conflict occurred while loading geographic telemetry.'}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false });
                window.location.reload();
              }}
              className="btn-tactile-primary px-4 py-2 rounded-full text-xs font-medium inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Map
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const MapPage: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#080909]">
      <AppSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <TopNav onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)} />
        <MapErrorBoundary>
          <IndiaGroundwaterMap />
        </MapErrorBoundary>
      </div>
    </div>
  );
};
