"use client";

import dynamic from "next/dynamic";
import { SidebarTrigger } from "@/components/ui/sidebar";

const Editor = dynamic(() => import("@/components/editor"), {
  ssr: false,
});

export default function Home() {
  return (
    <main className="flex flex-col flex-1 h-screen p-4 transition-colors duration-200">
      <div className="flex items-center mb-8">
        <SidebarTrigger />
      </div>

      <div className="w-full h-full flex justify-center">
        <Editor />
      </div>
    </main>
  );
}
