'use client';

import { MotionConfig } from 'motion/react';
import { QuoteListProvider } from './QuoteListProvider';
import QuoteListDrawer from './QuoteListDrawer';
import OfflineIndicator from './OfflineIndicator';

export default function AppShellProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <QuoteListProvider>
        {children}
        <QuoteListDrawer />
        <OfflineIndicator />
      </QuoteListProvider>
    </MotionConfig>
  );
}
