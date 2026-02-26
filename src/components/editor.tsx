"use client";

import { useMemo, useState, useEffect, useRef } from 'react';
import YooptaEditor, { createYooptaEditor, type YooptaContentValue, deserializeHTML } from '@yoopta/editor';
import Paragraph from '@yoopta/paragraph';
import { HeadingOne, HeadingTwo, HeadingThree } from '@yoopta/headings';
import { NumberedList, BulletedList, TodoList } from '@yoopta/lists';
import Code from '@yoopta/code';
import { Bold, Italic } from '@yoopta/marks';
import ActionMenuList, { DefaultActionMenuRender } from '@yoopta/action-menu-list';
import MarkdownIt from 'markdown-it';
import { usePages, type PageNode } from '@/contexts/PageContext';

const md = new MarkdownIt();

const plugins = [
  Paragraph,
  HeadingOne,
  HeadingTwo,
  HeadingThree,
  NumberedList,
  BulletedList,
  TodoList,
  Code,
];

const TOOLS = {
  ActionMenu: {
    render: DefaultActionMenuRender,
    tool: ActionMenuList,
  },
};

const MARKS = [Bold, Italic];

const defaultContent: YooptaContentValue = {
  "1": {
    "id": "1",
    "type": "Paragraph",
    "value": [
      {
        "id": "1-1",
        "type": "paragraph",
        "children": [
          {
            "text": ""
          }
        ]
      }
    ],
    "meta": {
      "order": 0,
      "depth": 0
    }
  }
};

export default function EditorComponent() {
  const { pages, activePageId, pageContents, setPageContent } = usePages();

  const getPageTitle = (nodes: PageNode[], id: string): string | null => {
    for (const node of nodes) {
      if (node.id === id) return node.title;
      const childTitle = getPageTitle(node.children, id);
      if (childTitle) return childTitle;
    }
    return null;
  };

  const activePageTitle = activePageId ? getPageTitle(pages, activePageId) : 'Select a page';

  const editor = useMemo(() => createYooptaEditor(), [activePageId]);

  const [currentId, setCurrentId] = useState(activePageId);
  const [value, setValue] = useState<YooptaContentValue>(() =>
    activePageId && pageContents[activePageId] ? pageContents[activePageId] : defaultContent
  );

  // Synchronously reset state during render when page changes so that
  // YooptaEditor gets the exact correct `value` on mount instead of a stale one.
  if (activePageId !== currentId) {
    setCurrentId(activePageId);
    setValue(activePageId && pageContents[activePageId] ? pageContents[activePageId] : defaultContent);
  }

  // Use a ref to store the timeout ID for debouncing
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleChange = (val: YooptaContentValue) => {
    // 1. Update local editor state instantly for smooth typing
    setValue(val);

    // 2. Debounce the global context update so we don't re-render 
    // the whole app (Sidebar, PageTree) on every single keystroke.
    if (activePageId) {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }

      debounceTimeoutRef.current = setTimeout(() => {
        setPageContent(activePageId, val);
      }, 700); // 700ms debounce
    }
  };

  const [width, setWidth] = useState(800);
  const [isResizing, setIsResizing] = useState(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsResizing(true);
    e.preventDefault();
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      const center = window.innerWidth / 2;
      const distFromCenter = Math.abs(e.clientX - center);
      setWidth(Math.max(400, Math.min(1200, distFromCenter * 2)));
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
    } else {
      document.body.style.cursor = '';
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
    };
  }, [isResizing]);

  const handlePaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData('text/plain');
    const html = e.clipboardData.getData('text/html');

    // If there's already HTML (e.g. from Word/Web), let Yoopta's default parser handle it.
    if (html || !text) return;

    // Heuristics: check for Markdown structures
    const isMarkdown = /^(\s*([#*>-]|1\.) |\[.*\]\(.*\)|^\s*```|[*_]{1,3}.+[*_]{1,3})/.test(text.trim());

    if (isMarkdown) {
      e.preventDefault();
      const renderedHtml = md.render(text);
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = renderedHtml;

      const blocks = deserializeHTML(editor, tempDiv);
      if (blocks.length === 0) return;

      const currentPath = editor.path.current !== null ? editor.path.current : 0;
      const currentBlock = editor.getBlock({ at: currentPath });

      // Check if current block is a paragraph and is empty
      const isBlockEmpty = currentBlock &&
        currentBlock.type === 'Paragraph' &&
        currentBlock.value.length === 1 &&
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (currentBlock.value[0] as any).children?.[0]?.text === "";

      const startAt = isBlockEmpty ? currentPath : currentPath + 1;

      blocks.forEach((block, index) => {
        editor.insertBlock(block.type, {
          at: startAt + index,
          blockData: {
            value: block.value,
          },
          focus: index === blocks.length - 1,
        });
      });

      // If it was empty, delete the originally empty block (which has been pushed down)
      if (isBlockEmpty) {
        editor.deleteBlock({ at: startAt + blocks.length });
      }
    }
  };

  return (
    <div className="flex flex-col items-center w-full pb-20" style={{ userSelect: isResizing ? 'none' : 'auto' }}>
      {/* Active Page Header */}
      <div className="w-full flex justify-center mb-6" style={{ maxWidth: `${width}px` }}>
        <h1 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-[#EBEBEB] w-full text-left pl-16 transition-colors duration-200">
          {activePageTitle}
        </h1>
      </div>

      {/* Word-like Ruler */}
      <div
        className="relative h-6 bg-[#f9f9f9] dark:bg-[#1E1E1E] border border-gray-200 dark:border-white/10 border-b-0 rounded-t-sm flex items-end pb-1 select-none shadow-[inset_0_-1px_0_rgba(0,0,0,0.05)] dark:shadow-[inset_0_-1px_0_rgba(255,255,255,0.05)] mb-2 group/ruler transition-colors duration-200"
        style={{ width: `${width}px` }}
      >
        <div className="absolute inset-0 flex items-end justify-between px-4 pointer-events-none opacity-20 dark:opacity-30">
          {Array.from({ length: Math.floor(width / 20) }).map((_, i) => (
            <div
              key={i}
              className={`bg-black dark:bg-white ${i % 5 === 0 ? 'h-2.5 w-[1px]' : 'h-1 w-[1px]'}`}
            />
          ))}
        </div>

        {/* Right Margin Handle */}
        <div
          className="absolute right-0 top-0 bottom-0 w-4 cursor-col-resize flex flex-col items-center z-10 group"
          onMouseDown={handleMouseDown}
        >
          <div className="absolute top-0 w-full h-full bg-blue-500/0 group-hover:bg-blue-500/5 transition-colors" />
          {/* Draggable Triangle Icon */}
          <div className="absolute -bottom-1 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[8px] border-b-gray-600 dark:border-b-gray-400 shadow-sm" />
        </div>

        {/* Left Margin Handle (Static visual only for symmetry) */}
        <div className="absolute left-0 -bottom-1 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[8px] border-b-gray-600 dark:border-b-gray-400 opacity-50" />
      </div>

      <div
        className="relative shadow-2xl transition-all duration-200 bg-white dark:bg-[#191919] text-black dark:text-[#EBEBEB]"
        style={{ width: `${width}px`, transition: isResizing ? 'none' : 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1)' }}
        onPaste={handlePaste}
      >
        <div className="border border-gray-200 dark:border-white/10 rounded-b-sm p-16 min-h-[1000px]">
          <YooptaEditor
            key={activePageId || 'empty'}
            editor={editor}
            plugins={plugins}
            tools={TOOLS}
            marks={MARKS}
            placeholder="Escribe '/' para ver el menú de comandos o pega Markdown..."
            value={value}
            onChange={handleChange}
            autoFocus
            style={{ width: '100%' }}
          >
            <ActionMenuList render={DefaultActionMenuRender} />
          </YooptaEditor>
        </div>
      </div>
    </div>
  );
}
