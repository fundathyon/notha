"use client";

import { useState, useEffect, useRef } from "react";
import { Inbox, Search, Settings, FileText, Plus, ChevronRight, ChevronsUpDown, LogOut, Languages, Moon, Sun, FileQuestion, User, Monitor, Loader2 } from "lucide-react";

import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarHeader,
    SidebarFooter,
    SidebarMenuAction
} from "@/components/ui/sidebar";

import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { nanoid } from "nanoid";

import { usePages, type PageNode } from "@/contexts/PageContext";
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@/components/ui/avatar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    DropdownMenuSub,
    DropdownMenuSubTrigger,
    DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "next-themes";

// Menu items
const coreItems = [
    { title: "Search", url: "#", icon: Search },
    { title: "Updates", url: "#", icon: Inbox },
    { title: "Settings & members", url: "#", icon: Settings },
];

export function AppSidebar() {
    const { theme, setTheme } = useTheme();
    const sidebarRef = useRef<HTMLDivElement>(null);

    // Block Yoopta's SelectionBox native document listeners from catching sidebar interactions
    useEffect(() => {
        const el = sidebarRef.current;
        if (!el) return;
        const blockYooptaBox = (e: MouseEvent | TouchEvent | PointerEvent) => {
            const target = e.target as HTMLElement;
            // Let interactive elements (like the DropdownMenu Trigger or inputs) receive events naturally
            if (target.closest('button, input, [role="menuitem"], a, [data-sidebar="menu-button"]')) return;
            e.stopPropagation();
        };
        el.addEventListener("mousedown", blockYooptaBox);
        el.addEventListener("pointerdown", blockYooptaBox);
        return () => {
            el.removeEventListener("mousedown", blockYooptaBox);
            el.removeEventListener("pointerdown", blockYooptaBox);
        };
    }, []);

    const [hoveredPageId, setHoveredPageId] = useState<string | null>(null);
    const [editingPageId, setEditingPageId] = useState<string | null>(null);
    const [editingTitle, setEditingTitle] = useState("");
    const [dragOverPageId, setDragOverPageId] = useState<string | null>(null);
    const [dropPosition, setDropPosition] = useState<"top" | "bottom" | null>(null);
    const { pages, setPages, activePageId, setActivePageId } = usePages();

    // Recursively add a child page
    const addSubpage = (parentId: string, currentNodes: PageNode[]): PageNode[] => {
        return currentNodes.map((node) => {
            if (node.id === parentId) {
                return {
                    ...node,
                    children: [
                        ...node.children,
                        { id: nanoid(6), title: "Untitled", children: [] },
                    ],
                };
            }
            if (node.children.length > 0) {
                return {
                    ...node,
                    children: addSubpage(parentId, node.children),
                };
            }
            return node;
        });
    };

    const handleCreateTopLevelPage = () => {
        const newId = nanoid(6);
        setPages((prev) => [
            ...prev,
            { id: newId, title: "Untitled", children: [] },
        ]);
        setActivePageId(newId);
    };

    const handleCreateSubpage = (e: React.MouseEvent, parentId: string) => {
        e.preventDefault();
        e.stopPropagation();
        setPages((prev) => addSubpage(parentId, prev));
    };

    const handleRenamePage = (id: string, newTitle: string, currentNodes: PageNode[]): PageNode[] => {
        return currentNodes.map((node) => {
            if (node.id === id) {
                return { ...node, title: newTitle };
            }
            if (node.children.length > 0) {
                return { ...node, children: handleRenamePage(id, newTitle, node.children) };
            }
            return node;
        });
    };

    // Helper to remove a node and get its detached data
    const removeAndGetNode = (id: string, currentNodes: PageNode[]): { newNodes: PageNode[], extractedNode: PageNode | null } => {
        let extractedNode: PageNode | null = null;
        const newNodes = currentNodes.filter((node) => {
            if (node.id === id) {
                extractedNode = node;
                return false;
            }
            return true;
        }).map((node) => {
            const res = removeAndGetNode(id, node.children);
            if (res.extractedNode) {
                extractedNode = res.extractedNode;
            }
            return { ...node, children: res.newNodes };
        });
        return { newNodes, extractedNode };
    };

    // Helper to insert a node relative to target
    const insertNode = (targetId: string, nodeToInsert: PageNode, currentNodes: PageNode[], position: "top" | "bottom"): PageNode[] => {
        return currentNodes.flatMap((node) => {
            if (node.id === targetId) {
                return position === "top" ? [nodeToInsert, node] : [node, nodeToInsert];
            }
            return [{ ...node, children: insertNode(targetId, nodeToInsert, node.children, position) }];
        });
    };

    const handleDragStart = (e: React.DragEvent, id: string) => {
        window.getSelection()?.removeAllRanges();
        e.dataTransfer.setData("text/plain", id);
        e.stopPropagation();

        // Also fire a native event stop
        e.nativeEvent.stopImmediatePropagation();
    };

    const handleDragOver = (e: React.DragEvent, id: string) => {
        e.preventDefault();
        e.stopPropagation();
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const offset = e.clientY - rect.top;
        const position = offset < rect.height / 2 ? "top" : "bottom";
        setDragOverPageId(id);
        setDropPosition(position);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragOverPageId(null);
        setDropPosition(null);
    };

    const handleDrop = (e: React.DragEvent, targetId: string) => {
        e.preventDefault();
        e.stopPropagation();
        e.nativeEvent.stopImmediatePropagation();

        // Final clearing of selection just in case Yoopta box stays stuck
        window.getSelection()?.removeAllRanges();

        const sourceId = e.dataTransfer.getData("text/plain");
        if (!sourceId || sourceId === targetId) {
            setDragOverPageId(null);
            setDropPosition(null);
            return;
        }

        const position = dropPosition || "bottom";

        setPages((prev) => {
            const { newNodes, extractedNode } = removeAndGetNode(sourceId, prev);
            if (!extractedNode) return prev;
            return insertNode(targetId, extractedNode, newNodes, position);
        });

        setDragOverPageId(null);
        setDropPosition(null);
    };

    const handleDoubleClick = (e: React.MouseEvent, page: PageNode) => {
        e.stopPropagation();
        setEditingPageId(page.id);
        setEditingTitle(page.title);
    };

    const saveTitle = (id: string) => {
        if (editingTitle.trim()) {
            setPages(prev => handleRenamePage(id, editingTitle.trim(), prev));
        }
        setEditingPageId(null);
    };

    return (
        <div ref={sidebarRef} className="h-full">
            <Sidebar
                className="border-r border-sidebar-border bg-sidebar h-full pb-0 flex flex-col select-none"
                onMouseDown={(e) => {
                    e.stopPropagation();
                    e.nativeEvent.stopImmediatePropagation();
                }}
            >
                <SidebarHeader className="border-b border-sidebar-border px-4 py-3 flex justify-between items-center text-sm font-semibold text-sidebar-foreground">
                    <div className="flex items-center gap-2">
                        <div className="h-5 w-5 bg-black dark:bg-white text-white dark:text-black rounded-sm flex items-center justify-center text-xs font-bold">N</div>
                        <span className="font-bold tracking-tight">Notha</span>
                    </div>
                </SidebarHeader>

                <SidebarContent className="flex-1 overflow-y-auto mt-2">
                    <SidebarGroup>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {coreItems.map((item) => (
                                    <SidebarMenuItem key={item.title}>
                                        <SidebarMenuButton asChild>
                                            <a href={item.url} className="text-sidebar-foreground">
                                                <item.icon className="h-4 w-4 text-sidebar-foreground/70" />
                                                <span>{item.title}</span>
                                            </a>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                ))}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>

                    <SidebarGroup className="mt-4">
                        <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 mb-1 px-4 flex justify-between items-center group/label">
                            <span>Páginas privadas</span>
                            <button
                                onClick={handleCreateTopLevelPage}
                                className="opacity-0 group-hover/label:opacity-100 hover:bg-sidebar-accent p-1 rounded-sm transition-opacity"
                            >
                                <Plus className="h-3 w-3" />
                            </button>
                        </SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu className="px-2">
                                <PageTree
                                    nodes={pages}
                                    level={0}
                                    hoveredPageId={hoveredPageId}
                                    setHoveredPageId={setHoveredPageId}
                                    editingPageId={editingPageId}
                                    setEditingPageId={setEditingPageId}
                                    editingTitle={editingTitle}
                                    setEditingTitle={setEditingTitle}
                                    handleDoubleClick={handleDoubleClick}
                                    saveTitle={saveTitle}
                                    handleDragStart={handleDragStart}
                                    handleDragOver={handleDragOver}
                                    handleDragLeave={handleDragLeave}
                                    handleDrop={handleDrop}
                                    handleCreateSubpage={handleCreateSubpage}
                                    dragOverPageId={dragOverPageId}
                                    dropPosition={dropPosition}
                                    activePageId={activePageId}
                                    setActivePageId={setActivePageId}
                                />
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                </SidebarContent>

                <SidebarFooter>
                    <SidebarMenu tabIndex={-1}>
                        <SidebarMenuItem>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <SidebarMenuButton
                                        size="lg"
                                        className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                                    >
                                        <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground font-semibold text-xs">
                                            A
                                        </div>

                                        <div className="grid min-w-0 flex-1 text-left text-sm leading-tight truncate group-data-[state=collapsed]/sidebar-wrapper:hidden">
                                            <span className="truncate font-medium">admin</span>
                                            <span className="truncate text-xs text-muted-foreground">admin@admin</span>
                                        </div>

                                        <ChevronsUpDown className="ml-auto size-4 shrink-0 group-data-[state=collapsed]/sidebar-wrapper:hidden opacity-50" />
                                    </SidebarMenuButton>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    className="w-(--radix-dropdown-menu-trigger-width) min-w-56"
                                    align="start"
                                    side="right"
                                    sideOffset={4}
                                >
                                    <DropdownMenuLabel className="font-normal">
                                        <div className="flex flex-col space-y-1">
                                            <p className="text-sm font-medium leading-none">admin</p>
                                            <p className="text-xs text-muted-foreground leading-none">admin@admin</p>
                                        </div>
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuGroup>
                                        <DropdownMenuItem className="cursor-pointer py-2 px-3">
                                            <Settings className="mr-2 size-4 text-muted-foreground" />
                                            <span>Settings</span>
                                        </DropdownMenuItem>

                                        <DropdownMenuSub>
                                            <DropdownMenuSubTrigger className="cursor-pointer py-2 px-3">
                                                <Languages className="mr-2 size-4 text-muted-foreground" />
                                                <span>Language</span>
                                            </DropdownMenuSubTrigger>
                                            <DropdownMenuSubContent>
                                                <DropdownMenuItem className="cursor-pointer">English</DropdownMenuItem>
                                                <DropdownMenuItem className="cursor-pointer">Español</DropdownMenuItem>
                                            </DropdownMenuSubContent>
                                        </DropdownMenuSub>

                                        <DropdownMenuSub>
                                            <DropdownMenuSubTrigger className="cursor-pointer py-2 px-3">
                                                {theme === 'dark' ? (
                                                    <Moon className="mr-2 size-4 text-muted-foreground" />
                                                ) : (
                                                    <Sun className="mr-2 size-4 text-muted-foreground" />
                                                )}
                                                <span>Theme</span>
                                            </DropdownMenuSubTrigger>
                                            <DropdownMenuSubContent>
                                                <DropdownMenuItem className="cursor-pointer" onClick={() => setTheme("light")}>
                                                    Light
                                                </DropdownMenuItem>
                                                <DropdownMenuItem className="cursor-pointer" onClick={() => setTheme("dark")}>
                                                    Dark
                                                </DropdownMenuItem>
                                                <DropdownMenuItem className="cursor-pointer" onClick={() => setTheme("system")}>
                                                    System
                                                </DropdownMenuItem>
                                            </DropdownMenuSubContent>
                                        </DropdownMenuSub>

                                        <DropdownMenuItem className="cursor-pointer py-2 px-3">
                                            <FileQuestion className="mr-2 size-4 text-muted-foreground" />
                                            <span>Documentation</span>
                                        </DropdownMenuItem>
                                    </DropdownMenuGroup>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem className="text-muted-foreground focus:text-destructive cursor-pointer">
                                        <LogOut className="mr-2 size-4" />
                                        Logout
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </SidebarMenuItem>
                    </SidebarMenu>
                    <div className="px-2 py-3 border-t border-sidebar-border group-data-[state=collapsed]/sidebar-wrapper:hidden">
                        <p className="text-[10px] text-muted-foreground truncate">
                            v0.1.0 · Powered by Foundathyon
                        </p>
                    </div>
                </SidebarFooter>
            </Sidebar>
        </div>
    );
}

// Recursive component for rendering the page tree moved outside to avoid remounts on parent state change
const PageTree = ({
    nodes,
    level = 0,
    hoveredPageId,
    setHoveredPageId,
    editingPageId,
    setEditingPageId,
    editingTitle,
    setEditingTitle,
    handleDoubleClick,
    saveTitle,
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleCreateSubpage,
    dragOverPageId,
    dropPosition,
    activePageId,
    setActivePageId
}: {
    nodes: PageNode[];
    level?: number;
    hoveredPageId: string | null;
    setHoveredPageId: (id: string | null) => void;
    editingPageId: string | null;
    setEditingPageId: (id: string | null) => void;
    editingTitle: string;
    setEditingTitle: (title: string) => void;
    handleDoubleClick: (e: React.MouseEvent, page: PageNode) => void;
    saveTitle: (id: string) => void;
    handleDragStart: (e: React.DragEvent, id: string) => void;
    handleDragOver: (e: React.DragEvent, id: string) => void;
    handleDragLeave: (e: React.DragEvent) => void;
    handleDrop: (e: React.DragEvent, targetId: string) => void;
    handleCreateSubpage: (e: React.MouseEvent, parentId: string) => void;
    dragOverPageId: string | null;
    dropPosition: "top" | "bottom" | null;
    activePageId: string | null;
    setActivePageId: (id: string | null) => void;
}) => {
    return (
        <>
            {nodes.map((page) => (
                <Collapsible key={page.id} className="group/collapsible" defaultOpen={true}>
                    <SidebarMenuItem
                        draggable
                        onDragStart={(e) => handleDragStart(e, page.id)}
                        onDragOver={(e) => handleDragOver(e, page.id)}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, page.id)}
                        onMouseOver={(e) => { e.stopPropagation(); setHoveredPageId(page.id); }}
                        onMouseLeave={(e) => { e.stopPropagation(); setHoveredPageId(null); }}
                        className="group/page-item select-none relative"
                    >
                        {/* Drag and Drop visual indicator line */}
                        {dragOverPageId === page.id && dropPosition && (
                            <div
                                className={`absolute left-0 right-0 h-0.5 bg-blue-500 z-50 pointer-events-none transition-all duration-75 ${dropPosition === "top" ? "top-0" : "bottom-0"
                                    }`}
                            />
                        )}

                        <div className="relative flex items-center w-full">
                            <CollapsibleTrigger asChild>
                                <SidebarMenuButton
                                    tooltip={page.title}
                                    className={`w-full select-none h-8 transition-colors ${activePageId === page.id ? "bg-sidebar-accent text-sidebar-foreground font-medium" : ""
                                        } ${editingPageId === page.id ? "bg-sidebar-accent/50" : ""}`}
                                    onDoubleClick={(e) => handleDoubleClick(e, page)}
                                    onClick={() => setActivePageId(page.id)}
                                    style={{ paddingLeft: `${level * 16 + 8}px` }}
                                >
                                    {page.children.length > 0 ? (
                                        <ChevronRight className="transition-transform group-data-[state=open]/collapsible:rotate-90 text-sidebar-foreground/50 h-4 w-4" />
                                    ) : (
                                        <FileText className="text-sidebar-foreground/50 h-4 w-4 shrink-0" />
                                    )}
                                    {editingPageId === page.id ? (
                                        <input
                                            autoFocus
                                            value={editingTitle}
                                            onChange={(e) => setEditingTitle(e.target.value)}
                                            onBlur={() => saveTitle(page.id)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') saveTitle(page.id);
                                                if (e.key === 'Escape') setEditingPageId(null);
                                            }}
                                            className="bg-sidebar-accent border border-sidebar-border rounded-sm px-2 -ml-1 ring-2 ring-sidebar-ring/30 w-full text-sm outline-hidden font-medium text-sidebar-foreground shadow-sm animate-in fade-in zoom-in-95"
                                            onClick={(e) => e.stopPropagation()}
                                        />
                                    ) : (
                                        <span className="truncate">{page.title}</span>
                                    )}
                                </SidebarMenuButton>
                            </CollapsibleTrigger>

                            {hoveredPageId === page.id && editingPageId !== page.id && (
                                <SidebarMenuAction
                                    onClick={(e) => {
                                        // Find the closest Collapsible trigger button and simulate a click to expand it if it's currently collapsed
                                        const collapsibleContent = e.currentTarget.closest('.group\\/collapsible');
                                        if (collapsibleContent && collapsibleContent.getAttribute('data-state') === 'closed') {
                                            const trigger = collapsibleContent.querySelector('button[aria-expanded="false"]') as HTMLButtonElement | null;
                                            if (trigger) {
                                                trigger.click();
                                            }
                                        }
                                        handleCreateSubpage(e, page.id);
                                    }}
                                    title="Add a page inside"
                                    className="right-2 bg-sidebar-accent/80 backdrop-blur-xs"
                                >
                                    <Plus className="h-4 w-4" />
                                </SidebarMenuAction>
                            )}
                        </div>

                        <CollapsibleContent>
                            {page.children.length > 0 ? (
                                <PageTree
                                    nodes={page.children}
                                    level={level + 1}
                                    hoveredPageId={hoveredPageId}
                                    setHoveredPageId={setHoveredPageId}
                                    editingPageId={editingPageId}
                                    setEditingPageId={setEditingPageId}
                                    editingTitle={editingTitle}
                                    setEditingTitle={setEditingTitle}
                                    handleDoubleClick={handleDoubleClick}
                                    saveTitle={saveTitle}
                                    handleDragStart={handleDragStart}
                                    handleDragOver={handleDragOver}
                                    handleDragLeave={handleDragLeave}
                                    handleDrop={handleDrop}
                                    handleCreateSubpage={handleCreateSubpage}
                                    dragOverPageId={dragOverPageId}
                                    dropPosition={dropPosition}
                                    activePageId={activePageId}
                                    setActivePageId={setActivePageId}
                                />
                            ) : null}
                        </CollapsibleContent>
                    </SidebarMenuItem>
                </Collapsible>
            ))}
        </>
    );
};
