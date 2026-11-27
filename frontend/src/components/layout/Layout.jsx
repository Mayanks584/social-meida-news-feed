import React from 'react';
import { Sidebar } from './Sidebar';
import { RightSidebar } from './RightSidebar';
import { BottomNav } from './BottomNav';

// Full-bleed responsive 3-column layout filling the entire viewport
export function Layout({ children }) {
  return (
    <div className="min-h-screen w-full bg-black text-neutral-100 selection:bg-neutral-800 selection:text-white">
      <div className="flex w-full min-h-screen">
        {/* Left Column (Sticky Sidebar: 88px tablet, 275px desktop) */}
        <header className="w-[88px] xl:w-[275px] shrink-0 sticky top-0 h-screen hidden sm:flex flex-col justify-between z-30 border-r border-neutral-800">
          <Sidebar />
        </header>

        {/* Center Column (Fluid Feed / Main View filling remaining screen width) */}
        <main className="flex-1 min-w-0 min-h-screen pb-20 sm:pb-8">
          {children}
        </main>

        {/* Right Column (Sidebar: 300px lg, 350px xl) */}
        <aside className="w-[300px] xl:w-[350px] shrink-0 hidden lg:block border-l border-neutral-800">
          <RightSidebar />
        </aside>
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav />
    </div>
  );
}



