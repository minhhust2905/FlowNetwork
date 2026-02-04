import React, { useState, useRef, useEffect } from 'react';

interface QuickAddMenuProps {
  position: { x: number; y: number };
  onSelect: (type: 'file' | 'folder' | 'url' | 'application' | 'command' | 'text' | 'image') => void;
  onClose: () => void;
}

const menuItems = [
  { type: 'url' as const, icon: '🔗', label: 'URL / Link', shortcut: 'U' },
  { type: 'file' as const, icon: '📄', label: 'File', shortcut: 'F' },
  { type: 'folder' as const, icon: '📁', label: 'Folder', shortcut: 'D' },
  { type: 'application' as const, icon: '⚡', label: 'Application', shortcut: 'A' },
  { type: 'command' as const, icon: '⌘', label: 'Command', shortcut: 'C' },
  { type: 'text' as const, icon: '📝', label: 'Text Note', shortcut: 'T' },
  { type: 'image' as const, icon: '🖼️', label: 'Image', shortcut: 'I' },
];

const QuickAddMenu: React.FC<QuickAddMenuProps> = ({ position, onSelect, onClose }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) => (prev + 1) % menuItems.length);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => (prev - 1 + menuItems.length) % menuItems.length);
          break;
        case 'Enter':
          e.preventDefault();
          onSelect(menuItems[selectedIndex].type);
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
        default:
          // Check for shortcut keys
          const key = e.key.toUpperCase();
          const item = menuItems.find((m) => m.shortcut === key);
          if (item) {
            e.preventDefault();
            onSelect(item.type);
          }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, onSelect, onClose]);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    // Delay to prevent immediate close
    setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
    }, 100);

    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className="fixed z-50 bg-slate-800 border border-slate-600 rounded-xl shadow-2xl py-2 min-w-[180px] animate-in fade-in zoom-in-95 duration-100"
      style={{
        left: position.x,
        top: position.y,
        transform: 'translate(-50%, -50%)',
      }}
    >
      {/* Header */}
      <div className="px-3 pb-2 mb-1 border-b border-slate-700">
        <span className="text-xs text-slate-400 font-medium">Add to canvas</span>
      </div>

      {/* Menu Items */}
      {menuItems.map((item, index) => (
        <button
          key={item.type}
          onClick={() => onSelect(item.type)}
          onMouseEnter={() => setSelectedIndex(index)}
          className={`
            w-full px-3 py-2 flex items-center gap-3 text-left transition-colors
            ${selectedIndex === index ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-700'}
          `}
        >
          <span className="text-lg">{item.icon}</span>
          <span className="flex-1 text-sm font-medium">{item.label}</span>
          <kbd
            className={`
              text-[10px] px-1.5 py-0.5 rounded font-mono
              ${selectedIndex === index ? 'bg-blue-500 text-blue-100' : 'bg-slate-700 text-slate-400'}
            `}
          >
            {item.shortcut}
          </kbd>
        </button>
      ))}

      {/* Footer hint */}
      <div className="px-3 pt-2 mt-1 border-t border-slate-700">
        <span className="text-[10px] text-slate-500">
          ↑↓ navigate • Enter select • Esc close
        </span>
      </div>
    </div>
  );
};

export default QuickAddMenu;
