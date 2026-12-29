import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

export interface SlideTabItem {
  id: string;
  label: string;
}

interface CursorPosition {
  left: number;
  width: number;
  opacity: number;
}

export interface SlideTabsProps {
  tabs: SlideTabItem[];
  activeId: string;
  onSelect: (id: string) => void;
  className?: string;
}

export function SlideTabs({ tabs, activeId, onSelect, className = '' }: SlideTabsProps) {
  const [position, setPosition] = useState<CursorPosition>({
    left: 0,
    width: 0,
    opacity: 0,
  });
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const tabsRef = useRef<(HTMLLIElement | null)[]>([]);
  const selectedIndex = tabs.findIndex((t) => t.id === activeId);

  const moveCursorToIndex = useCallback((idx: number) => {
    if (idx < 0) {
      setPosition((prev) => ({ ...prev, opacity: 0 }));
      return;
    }
    const targetTab = tabsRef.current[idx];
    if (targetTab) {
      const { width } = targetTab.getBoundingClientRect();
      setPosition({
        left: targetTab.offsetLeft,
        width,
        opacity: 1,
      });
    }
  }, []);

  const snapToSelected = useCallback(() => {
    setHoveredIndex(null);
    moveCursorToIndex(selectedIndex);
  }, [selectedIndex, moveCursorToIndex]);

  useEffect(() => {
    tabsRef.current = tabsRef.current.slice(0, tabs.length);
    snapToSelected();
  }, [snapToSelected, tabs]);

  useEffect(() => {
    window.addEventListener('resize', snapToSelected);
    return () => window.removeEventListener('resize', snapToSelected);
  }, [snapToSelected]);

  const highlightedIndex = hoveredIndex !== null ? hoveredIndex : selectedIndex;

  return (
    <ul
      role="tablist"
      onMouseLeave={snapToSelected}
      className={`relative flex w-fit items-center rounded-full border border-[#E2E8F0] bg-[#F1F5F9]/80 p-1 ${className}`}
    >
      {tabs.map((tab, i) => {
        const isSelected = selectedIndex === i;
        const isHighlighted = highlightedIndex === i;
        return (
          <Tab
            key={tab.id}
            selected={isSelected}
            highlighted={isHighlighted}
            setRef={(el) => {
              tabsRef.current[i] = el;
            }}
            onHover={() => {
              setHoveredIndex(i);
              moveCursorToIndex(i);
            }}
            onClick={() => onSelect(tab.id)}
          >
            {tab.label}
          </Tab>
        );
      })}

      <Cursor position={position} />
    </ul>
  );
}

interface TabProps {
  children: React.ReactNode;
  selected: boolean;
  highlighted: boolean;
  setRef: (el: HTMLLIElement | null) => void;
  onHover: () => void;
  onClick: () => void;
}

function Tab({ children, selected, highlighted, setRef, onHover, onClick }: TabProps) {
  return (
    <li ref={setRef} onMouseEnter={onHover} className="relative z-10 shrink-0">
      <button
        type="button"
        role="tab"
        aria-selected={selected}
        onClick={onClick}
        className={`block cursor-pointer whitespace-nowrap px-3.5 py-1.5 text-xs sm:text-sm rounded-full transition-colors duration-150 focus:outline-none ${
          selected
            ? 'font-semibold text-[#0F172A]'
            : highlighted
            ? 'font-medium text-[#0F172A]'
            : 'font-medium text-[#64748B] hover:text-[#0F172A]'
        }`}
      >
        {children}
      </button>
    </li>
  );
}

function Cursor({ position }: { position: CursorPosition }) {
  return (
    <motion.li
      aria-hidden="true"
      animate={{
        left: position.left,
        width: position.width,
        opacity: position.opacity,
      }}
      transition={{
        type: 'spring',
        stiffness: 420,
        damping: 34,
      }}
      className="pointer-events-none absolute top-1 bottom-1 z-0 rounded-full bg-white shadow-sm ring-1 ring-[#E2E8F0]"
    />
  );
}
