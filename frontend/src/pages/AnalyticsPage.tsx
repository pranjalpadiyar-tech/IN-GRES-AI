import React, { useState } from 'react';
import { AppSidebar } from '../components/layout/AppSidebar';
import { TopNav } from '../components/layout/TopNav';
import { GroundwaterAnalytics } from '../components/groundwater/GroundwaterAnalytics';

export const AnalyticsPage: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      <AppSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <div className="flex-1 flex flex-col h-screen overflow-y-auto scrollbar-thin">
        <TopNav onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)} />
        <GroundwaterAnalytics />
      </div>
    </div>
  );
};
