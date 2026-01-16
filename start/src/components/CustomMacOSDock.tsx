'use client';

import MacOSDock from '@/components/ui/mac-os-dock';

type CustomMacOSDockProps = {
  apps: Array<{
    id: string;
    name: string;
    icon: string;
  }>;
  onAppClick: (appId: string) => void;
  openApps: string[];
  className?: string;
};

export function CustomMacOSDock({ apps, onAppClick, openApps, className }: CustomMacOSDockProps) {
  return (
    <MacOSDock
      apps={apps}
      onAppClick={onAppClick}
      openApps={openApps}
      className={className}
    />
  );
}
