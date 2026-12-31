'use client';

import { MotionConfig } from 'motion/react';
import { QuoteListProvider } from './QuoteListProvider';
import QuoteListDrawer from './QuoteListDrawer';
import OfflineIndicator from './OfflineIndicator';
import LiveChatWidget from './LiveChatWidget';

export default function AppShellProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <QuoteListProvider>
        {children}
        <QuoteListDrawer />
        <LiveChatWidget />
        <OfflineIndicator />
      </QuoteListProvider>
    </MotionConfig>
  );
}
