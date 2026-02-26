"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";
import { nanoid } from "nanoid";
import { demoPages, demoPageContents } from "@/lib/demoContent";

export type PageNode = {
    id: string;
    title: string;
    children: PageNode[];
};

type PageContextType = {
    pages: PageNode[];
    setPages: React.Dispatch<React.SetStateAction<PageNode[]>>;
    activePageId: string | null;
    setActivePageId: (id: string | null) => void;
    pageContents: Record<string, any>;
    setPageContent: (id: string, content: any) => void;
};

const PageContext = createContext<PageContextType | undefined>(undefined);

export function PageProvider({ children }: { children: ReactNode }) {
    const [pages, setPages] = useState<PageNode[]>(demoPages);
    const [activePageId, setActivePageId] = useState<string | null>("welcome");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [pageContents, setPageContents] = useState<Record<string, any>>(demoPageContents);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const setPageContent = (id: string, content: any) => {
        setPageContents(prev => ({ ...prev, [id]: content }));
    };

    return (
        <PageContext.Provider value={{ pages, setPages, activePageId, setActivePageId, pageContents, setPageContent }}>
            {children}
        </PageContext.Provider>
    );
}

export function usePages() {
    const context = useContext(PageContext);
    if (context === undefined) {
        throw new Error("usePages must be used within a PageProvider");
    }
    return context;
}
