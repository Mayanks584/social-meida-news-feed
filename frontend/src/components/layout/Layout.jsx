import React from 'react';
import { Sidebar } from './Sidebar';
import { RightSidebar } from './RightSidebar';
import { BottomNav } from './BottomNav';

// ponytail: Twitter/X standard desktop proportions (275px + 600px + 350px = 1225px)
export function Layout({ children }) {
  return (
    <div className="min-h-screen bg-black text-neutral-100 flex justify-center selection:bg-neutral-800 selection:text-white">
      <div className="flex w-full max-w-[1265px] justify-between">
        {/* Left Column (Sticky Sidebar: 88px tablet, 275px desktop) */}
        <header className="w-[88px] xl:w-[275px] shrink-0 sticky top-0 h-screen hidden sm:flex flex-col justify-between z-30">
          <Sidebar />
        </header>

        {/* Center Column (Feed / Main View: locked 600px, border-x) */}
        <main className="w-full max-w-[600px] shrink-0 border-x border-neutral-800 min-h-screen pb-20 sm:pb-8">
          {children}
        </main>

        {/* Right Column (Sidebar: 350px desktop) */}
        <aside className="w-[350px] shrink-0 hidden lg:block">
          <RightSidebar />
        </aside>
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav />
    </div>
  );
}



