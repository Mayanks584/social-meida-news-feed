import React from 'react';
import { Sidebar } from './Sidebar';
import { RightSidebar } from './RightSidebar';
import { BottomNav } from './BottomNav';

export function Layout({ children }) {
  return (
    <div className="min-h-screen w-full bg-black text-zinc-100 selection:bg-sky-500/30 selection:text-white">
      <div className="max-w-[1280px] mx-auto flex justify-center min-h-screen">
        {/* Left Navigation Sidebar */}
        <header className="hidden sm:flex flex-col justify-between w-[76px] xl:w-[260px] shrink-0 sticky top-0 h-screen z-30">
          <Sidebar />
        </header>

        {/* Center Main Column */}
        <main className="flex-1 min-w-0 max-w-[620px] min-h-screen border-x border-zinc-800 pb-20 sm:pb-8">
          {children}
        </main>

        {/* Right Discovery Sidebar */}
        <aside className="hidden lg:block w-[320px] xl:w-[350px] shrink-0">
          <RightSidebar />
        </aside>
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
