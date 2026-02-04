import React, { useState, useRef, useEffect, useCallback } from 'react';
import { TextOverlayData } from '../types';

// Font families available
const FONT_FAMILIES = [
  { name: 'Sans Serif', value: 'system-ui, -apple-system, sans-serif' },
  { name: 'Serif', value: 'Georgia, serif' },
  { name: 'Monospace', value: 'Consolas, monospace' },
  { name: 'Arial', value: 'Arial, sans-serif' },
  { name: 'Times New Roman', value: '"Times New Roman", serif' },
  { name: 'Courier New', value: '"Courier New", monospace' },
  { name: 'Georgia', value: 'Georgia, serif' },
  { name: 'Verdana', value: 'Verdana, sans-serif' },
  { name: 'Comic Sans', value: '"Comic Sans MS", cursive' },
  { name: 'Impact', value: 'Impact, sans-serif' },
];

interface TextStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  textAlign: 'left' | 'center' | 'right';
  color: string;
  backgroundColor: string;
  letterSpacing: number;
  lineHeight: number;
}

interface HistoryState {
  text: string;
  style: TextStyle;
  dimensions: { width: number; height: number };
  rotation: number;
}

interface TextOverlayProps {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  fontWeight: string;
  rotation: number;
  width: number;
  height: number;
  color?: string;
  backgroundColor?: string;
  selected: boolean;
  zoom?: number;
  onSelect: () => void;
  onUpdate: (updates: Partial<TextOverlayData>) => void;
  onDelete: () => void;
}

const TextOverlay: React.FC<TextOverlayProps> = ({
  text,
  x,
  y,
  fontSize,
  fontWeight,
  rotation,
  width,
  height,
  color: propColor,
  backgroundColor: propBgColor,
  selected,
  onSelect,
  onUpdate,
  onDelete
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [currentText, setCurrentText] = useState(text);
  const [showToolbar, setShowToolbar] = useState(false);
  const [dimensions, setDimensions] = useState({ width, height });
  const [position, setPosition] = useState({ x, y });
  const [currentRotation, setCurrentRotation] = useState(rotation);
  const [showFontMenu, setShowFontMenu] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  
  // Text style state
  const [style, setStyle] = useState<TextStyle>({
    fontFamily: FONT_FAMILIES[0].value,
    fontSize: fontSize,
    fontWeight: fontWeight,
    italic: false,
    underline: false,
    strikethrough: false,
    textAlign: 'center',
    color: propColor || '#333333',
    backgroundColor: propBgColor || 'transparent',
    letterSpacing: 0,
    lineHeight: 1.4,
  });
  
  // History management
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isInitialMount = useRef(true);
  
  const editableRef = useRef<HTMLDivElement>(null);
  const elementRef = useRef<HTMLDivElement>(null);
  const fontMenuRef = useRef<HTMLDivElement>(null);
  const styleRef = useRef(style);
  
  // Update style ref whenever style changes
  useEffect(() => {
    styleRef.current = style;
  }, [style]);

  // Initialize history on mount
  useEffect(() => {
    if (isInitialMount.current) {
      const initialState: HistoryState = {
        text: currentText,
        style: { ...style },
        dimensions: { ...dimensions },
        rotation: currentRotation
      };
      setHistory([initialState]);
      setHistoryIndex(0);
      isInitialMount.current = false;
    }
  }, []);

  // Close font menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (fontMenuRef.current && !fontMenuRef.current.contains(e.target as Node)) {
        setShowFontMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const saveToHistory = useCallback(() => {
    const newState: HistoryState = {
      text: currentText,
      style: { ...styleRef.current },
      dimensions: { ...dimensions },
      rotation: currentRotation
    };
    
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newState);
    
    // Limit history to 50 states
    if (newHistory.length > 50) {
      newHistory.shift();
    }
    
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [currentText, dimensions, currentRotation, history, historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevState = history[historyIndex - 1];
      setCurrentText(prevState.text);
      setStyle(prevState.style);
      styleRef.current = prevState.style; // Update ref immediately
      setDimensions(prevState.dimensions);
      setCurrentRotation(prevState.rotation);
      setHistoryIndex(historyIndex - 1);
      
      onUpdate({
        text: prevState.text,
        fontSize: prevState.style.fontSize,
        fontWeight: prevState.style.fontWeight,
        color: prevState.style.color,
        backgroundColor: prevState.style.backgroundColor,
        width: prevState.dimensions.width,
        height: prevState.dimensions.height,
        rotation: prevState.rotation
      });
    }
  }, [historyIndex, history, onUpdate]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1];
      setCurrentText(nextState.text);
      setStyle(nextState.style);
      styleRef.current = nextState.style; // Update ref immediately
      setDimensions(nextState.dimensions);
      setCurrentRotation(nextState.rotation);
      setHistoryIndex(historyIndex + 1);
      
      onUpdate({
        text: nextState.text,
        fontSize: nextState.style.fontSize,
        fontWeight: nextState.style.fontWeight,
        color: nextState.style.color,
        backgroundColor: nextState.style.backgroundColor,
        width: nextState.dimensions.width,
        height: nextState.dimensions.height,
        rotation: nextState.rotation
      });
    }
  }, [historyIndex, history, onUpdate]);

  const enterEditMode = () => {
    setIsEditing(true);
    setTimeout(() => {
      if (editableRef.current) {
        editableRef.current.focus();
        // Place cursor at end
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(editableRef.current);
        range.collapse(false);
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
    }, 50);
  };

  const exitEditMode = (newText?: string) => {
    if (newText !== undefined) {
      setCurrentText(newText);
      onUpdate({ text: newText });
    }
    setIsEditing(false);
    saveToHistory();
  };

  // Show toolbar when selected (but not when dragging)
  useEffect(() => {
    setShowToolbar(selected && !isDragging);
  }, [selected, isDragging]);

  // Sync props with local state
  useEffect(() => {
    setCurrentText(text);
    setStyle(prev => {
      const newStyle = { 
        ...prev, 
        fontSize, 
        fontWeight,
        color: propColor || prev.color,
        backgroundColor: propBgColor !== undefined ? propBgColor : prev.backgroundColor
      };
      styleRef.current = newStyle;
      return newStyle;
    });
    setCurrentRotation(rotation);
    setDimensions({ width, height });
    setPosition({ x, y });
  }, [text, fontSize, fontWeight, rotation, width, height, x, y, propColor, propBgColor]);

  const updateStyle = (updates: Partial<TextStyle>) => {
    setStyle(prev => {
      const newStyle = { ...prev, ...updates };
      styleRef.current = newStyle; // Update ref immediately inside setState
      return newStyle;
    });
    if (updates.fontSize) {
      onUpdate({ fontSize: updates.fontSize });
    }
    if (updates.fontWeight) {
      onUpdate({ fontWeight: updates.fontWeight });
    }
    if (updates.color) {
      onUpdate({ color: updates.color });
    }
    if (updates.backgroundColor !== undefined) {
      onUpdate({ backgroundColor: updates.backgroundColor });
    }
  };

  const updateStyleWithHistory = (updates: Partial<TextStyle>) => {
    updateStyle(updates);
    // Save to history after state updates
    setTimeout(() => saveToHistory(), 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey)) {
      if (e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
        return;
      }
      if ((e.key === 'y') || (e.key === 'z' && e.shiftKey)) {
        e.preventDefault();
        redo();
        return;
      }
      if (e.key === 'b') {
        e.preventDefault();
        updateStyleWithHistory({ fontWeight: style.fontWeight === 'bold' ? 'normal' : 'bold' });
        return;
      }
      if (e.key === 'i') {
        e.preventDefault();
        updateStyleWithHistory({ italic: !style.italic });
        return;
      }
      if (e.key === 'u') {
        e.preventDefault();
        updateStyleWithHistory({ underline: !style.underline });
        return;
      }
    }

    if (e.key === 'Escape') {
      if (isEditing && editableRef.current) {
        const newText = editableRef.current.textContent || '';
        exitEditMode(newText);
      } else {
        exitEditMode();
      }
    }
    if (e.key === 'Delete' && !isEditing) {
      e.preventDefault();
      onDelete();
    }
    e.stopPropagation();
  };

  // 8-direction resize
  const handleResize = (e: React.MouseEvent, direction: string) => {
    e.stopPropagation();
    e.preventDefault();
    
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = dimensions.width;
    const startHeight = dimensions.height;
    const startPosX = position.x;
    const startPosY = position.y;
    
    const handleMouseMove = (e: MouseEvent) => {
      let newWidth = startWidth;
      let newHeight = startHeight;
      let newX = startPosX;
      let newY = startPosY;
      
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      
      // Handle horizontal resize
      if (direction.includes('e')) {
        newWidth = Math.max(100, startWidth + deltaX);
      }
      if (direction.includes('w')) {
        newWidth = Math.max(100, startWidth - deltaX);
        newX = startPosX + (startWidth - newWidth);
      }
      
      // Handle vertical resize
      if (direction.includes('s')) {
        newHeight = Math.max(40, startHeight + deltaY);
      }
      if (direction.includes('n')) {
        newHeight = Math.max(40, startHeight - deltaY);
        newY = startPosY + (startHeight - newHeight);
      }
      
      setDimensions({ width: newWidth, height: newHeight });
      setPosition({ x: newX, y: newY });
      onUpdate({ width: newWidth, height: newHeight, x: newX, y: newY });
    };
    
    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      saveToHistory();
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // Rotation handle
  const handleRotate = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    
    const element = elementRef.current;
    if (!element) return;
    
    const rect = element.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    // Calculate initial angle
    const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
    const startRotation = currentRotation;
    
    const handleMouseMove = (e: MouseEvent) => {
      const currentAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
      const deltaAngle = currentAngle - startAngle;
      let newRotation = startRotation + deltaAngle;
      
      // Normalize to 0-360 range
      newRotation = ((newRotation % 360) + 360) % 360;
      
      // Optional: Snap to 15 degree increments when holding Shift
      if (e.shiftKey) {
        newRotation = Math.round(newRotation / 15) * 15;
      }
      
      setCurrentRotation(newRotation);
      onUpdate({ rotation: newRotation });
    };
    
    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      saveToHistory();
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleDrag = (e: React.MouseEvent) => {
    if (isEditing) return;
    
    e.stopPropagation();
    e.preventDefault();
    
    setIsDragging(true);
    
    const startX = e.clientX;
    const startY = e.clientY;
    const startPosX = position.x;
    const startPosY = position.y;
    
    const handleMouseMove = (e: MouseEvent) => {
      const newX = startPosX + (e.clientX - startX);
      const newY = startPosY + (e.clientY - startY);
      setPosition({ x: newX, y: newY });
      onUpdate({ x: newX, y: newY });
    };
    
    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      
      // Delay hiding drag state to prevent toolbar from showing immediately
      setTimeout(() => {
        setIsDragging(false);
      }, 100);
      
      saveToHistory();
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const textStyle: React.CSSProperties = {
    fontFamily: style.fontFamily,
    fontSize: `${style.fontSize}px`,
    fontWeight: style.fontWeight,
    fontStyle: style.italic ? 'italic' : 'normal',
    textDecoration: [
      style.underline ? 'underline' : '',
      style.strikethrough ? 'line-through' : ''
    ].filter(Boolean).join(' ') || 'none',
    color: style.color,
    backgroundColor: style.backgroundColor,
    textAlign: style.textAlign,
    letterSpacing: `${style.letterSpacing}px`,
    lineHeight: style.lineHeight,
    padding: '8px 12px',
    border: 'none',
    outline: 'none',
    resize: 'none',
    overflow: 'hidden',
    width: '100%',
    height: '100%',
    wordBreak: 'break-word',
    borderRadius: style.backgroundColor !== 'transparent' ? '6px' : '0',
  };

  // Resize handle positions
  const resizeHandles = [
    { position: 'nw', cursor: 'nw-resize', style: { top: -6, left: -6 } },
    { position: 'n', cursor: 'n-resize', style: { top: -6, left: '50%', transform: 'translateX(-50%)' } },
    { position: 'ne', cursor: 'ne-resize', style: { top: -6, right: -6 } },
    { position: 'e', cursor: 'e-resize', style: { top: '50%', right: -6, transform: 'translateY(-50%)' } },
    { position: 'se', cursor: 'se-resize', style: { bottom: -6, right: -6 } },
    { position: 's', cursor: 's-resize', style: { bottom: -6, left: '50%', transform: 'translateX(-50%)' } },
    { position: 'sw', cursor: 'sw-resize', style: { bottom: -6, left: -6 } },
    { position: 'w', cursor: 'w-resize', style: { top: '50%', left: -6, transform: 'translateY(-50%)' } },
  ];

  return (
    <div
      ref={elementRef}
      className={`absolute pointer-events-auto ${selected && !isEditing ? 'z-20' : 'z-10'}`}
      style={{
        left: position.x,
        top: position.y,
        width: dimensions.width,
        height: dimensions.height,
        transform: `rotate(${currentRotation}deg)`,
        transformOrigin: 'center center',
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      {/* Main content area */}
      <div 
        className={`
          relative backdrop-blur-sm border-2 rounded-lg transition-all cursor-move
          ${selected && !isEditing ? 'border-blue-500 shadow-xl ring-2 ring-blue-200' : 'border-transparent hover:border-blue-200'}
          ${isEditing ? 'border-green-500 ring-2 ring-green-200' : ''}
          ${style.backgroundColor === 'transparent' ? 'bg-white/95' : ''}
        `}
        style={{ 
          width: '100%', 
          height: '100%',
          backgroundColor: style.backgroundColor !== 'transparent' ? style.backgroundColor : undefined
        }}
        onDoubleClick={enterEditMode}
        onMouseDown={handleDrag}
      >
        {isEditing ? (
          <div
            ref={editableRef}
            contentEditable
            suppressContentEditableWarning
            onBlur={(e) => {
              const newText = e.currentTarget.textContent || '';
              exitEditMode(newText);
            }}
            onKeyDown={handleKeyDown}
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              ...textStyle,
              outline: 'none',
              minHeight: '20px',
              cursor: 'text'
            }}
            className="whitespace-pre-wrap"
            dangerouslySetInnerHTML={{ __html: currentText }}
          />
        ) : (
          <div style={textStyle} className="whitespace-pre-wrap select-none">
            {currentText}
          </div>
        )}
      </div>

      {/* Professional Toolbar */}
      {showToolbar && (
        <div 
          className="absolute -top-20 left-1/2 transform -translate-x-1/2 
                     bg-slate-800 text-white rounded-xl px-3 py-2 flex items-center gap-1 shadow-2xl
                     border border-slate-600 z-30"
          style={{ minWidth: 'max-content' }}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Undo/Redo */}
          <button
            onClick={undo}
            disabled={historyIndex <= 0}
            className={`p-1.5 hover:bg-slate-700 rounded-lg transition-colors ${
              historyIndex <= 0 ? 'opacity-30 cursor-not-allowed' : ''
            }`}
            title="Undo (Ctrl+Z)"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
            </svg>
          </button>
          
          <button
            onClick={redo}
            disabled={historyIndex >= history.length - 1}
            className={`p-1.5 hover:bg-slate-700 rounded-lg transition-colors ${
              historyIndex >= history.length - 1 ? 'opacity-30 cursor-not-allowed' : ''
            }`}
            title="Redo (Ctrl+Y)"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" />
            </svg>
          </button>
          
          <div className="w-px h-6 bg-slate-600 mx-1" />

          {/* Font Family Dropdown */}
          <div className="relative" ref={fontMenuRef}>
            <button
              onClick={() => setShowFontMenu(!showFontMenu)}
              className="px-2 py-1 hover:bg-slate-700 rounded-lg transition-colors text-xs flex items-center gap-1 min-w-[80px]"
              title="Font Family"
            >
              <span className="truncate max-w-[60px]">
                {FONT_FAMILIES.find(f => f.value === style.fontFamily)?.name || 'Font'}
              </span>
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            {showFontMenu && (
              <div className="absolute top-full left-0 mt-1 bg-slate-800 border border-slate-600 rounded-lg shadow-xl py-1 z-50 max-h-48 overflow-y-auto min-w-[150px]">
                {FONT_FAMILIES.map((font) => (
                  <button
                    key={font.value}
                    onClick={() => {
                      updateStyleWithHistory({ fontFamily: font.value });
                      setShowFontMenu(false);
                    }}
                    className={`w-full px-3 py-1.5 text-left text-sm hover:bg-slate-700 transition-colors ${
                      style.fontFamily === font.value ? 'bg-slate-700 text-blue-400' : ''
                    }`}
                    style={{ fontFamily: font.value }}
                  >
                    {font.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="w-px h-6 bg-slate-600 mx-1" />

          {/* Font Size */}
          <button
            onClick={() => updateStyleWithHistory({ fontSize: Math.max(8, style.fontSize - 2) })}
            className="p-1.5 hover:bg-slate-700 rounded-lg transition-colors"
            title="Decrease font size"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
            </svg>
          </button>
          
          <input
            type="number"
            value={style.fontSize}
            onChange={(e) => {
              const size = Math.max(8, Math.min(200, parseInt(e.target.value) || 16));
              updateStyle({ fontSize: size });
            }}
            onBlur={() => saveToHistory()}
            className="w-12 bg-slate-700 text-center text-xs rounded px-1 py-1 border border-slate-600 focus:border-blue-500 outline-none"
            min={8}
            max={200}
          />
          
          <button
            onClick={() => updateStyleWithHistory({ fontSize: Math.min(200, style.fontSize + 2) })}
            className="p-1.5 hover:bg-slate-700 rounded-lg transition-colors"
            title="Increase font size"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>

          <div className="w-px h-6 bg-slate-600 mx-1" />

          {/* Text Formatting */}
          <button
            onClick={() => updateStyleWithHistory({ fontWeight: style.fontWeight === 'bold' ? 'normal' : 'bold' })}
            className={`p-1.5 hover:bg-slate-700 rounded-lg transition-colors font-bold ${
              style.fontWeight === 'bold' ? 'bg-blue-600 text-white' : ''
            }`}
            title="Bold (Ctrl+B)"
          >
            B
          </button>

          <button
            onClick={() => updateStyleWithHistory({ italic: !style.italic })}
            className={`p-1.5 hover:bg-slate-700 rounded-lg transition-colors italic ${
              style.italic ? 'bg-blue-600 text-white' : ''
            }`}
            title="Italic (Ctrl+I)"
          >
            I
          </button>

          <button
            onClick={() => updateStyleWithHistory({ underline: !style.underline })}
            className={`p-1.5 hover:bg-slate-700 rounded-lg transition-colors underline ${
              style.underline ? 'bg-blue-600 text-white' : ''
            }`}
            title="Underline (Ctrl+U)"
          >
            U
          </button>

          <button
            onClick={() => updateStyleWithHistory({ strikethrough: !style.strikethrough })}
            className={`p-1.5 hover:bg-slate-700 rounded-lg transition-colors line-through ${
              style.strikethrough ? 'bg-blue-600 text-white' : ''
            }`}
            title="Strikethrough"
          >
            S
          </button>

          <div className="w-px h-6 bg-slate-600 mx-1" />

          {/* Text Alignment */}
          <button
            onClick={() => updateStyleWithHistory({ textAlign: 'left' })}
            className={`p-1.5 hover:bg-slate-700 rounded-lg transition-colors ${
              style.textAlign === 'left' ? 'bg-blue-600 text-white' : ''
            }`}
            title="Align Left"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h10M4 18h14" />
            </svg>
          </button>

          <button
            onClick={() => updateStyleWithHistory({ textAlign: 'center' })}
            className={`p-1.5 hover:bg-slate-700 rounded-lg transition-colors ${
              style.textAlign === 'center' ? 'bg-blue-600 text-white' : ''
            }`}
            title="Align Center"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M7 12h10M5 18h14" />
            </svg>
          </button>

          <button
            onClick={() => updateStyleWithHistory({ textAlign: 'right' })}
            className={`p-1.5 hover:bg-slate-700 rounded-lg transition-colors ${
              style.textAlign === 'right' ? 'bg-blue-600 text-white' : ''
            }`}
            title="Align Right"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M10 12h10M6 18h14" />
            </svg>
          </button>

          <div className="w-px h-6 bg-slate-600 mx-1" />

          {/* Text Color */}
          <div className="flex items-center gap-1" title="Text & Background Colors">
            <input
              type="color"
              value={style.color}
              onInput={(e) => updateStyle({ color: (e.target as HTMLInputElement).value })}
              onChange={(e) => {
                updateStyle({ color: e.target.value });
                setTimeout(() => saveToHistory(), 0);
              }}
              className="w-6 h-6 rounded cursor-pointer border border-slate-600 hover:border-blue-500 transition-colors"
              title="Text Color"
            />
            
            {/* Background Color with transparency option */}
            <div className="relative">
              <input
                type="color"
                value={style.backgroundColor === 'transparent' ? '#ffffff' : style.backgroundColor}
                onInput={(e) => updateStyle({ backgroundColor: (e.target as HTMLInputElement).value })}
                onChange={(e) => {
                  updateStyle({ backgroundColor: e.target.value });
                  setTimeout(() => saveToHistory(), 0);
                }}
                className="w-6 h-6 rounded cursor-pointer border border-slate-600 hover:border-blue-500 transition-colors"
                title="Background Color"
              />
              <button
                onClick={() => {
                  updateStyleWithHistory({ 
                    backgroundColor: style.backgroundColor === 'transparent' ? '#ffffff' : 'transparent' 
                  });
                }}
                className={`absolute -top-1 -right-1 w-3 h-3 rounded-full text-[8px] flex items-center justify-center transition-colors ${
                  style.backgroundColor === 'transparent' 
                    ? 'bg-red-500 text-white hover:bg-red-600' 
                    : 'bg-green-500 text-white hover:bg-green-600'
                }`}
                title={style.backgroundColor === 'transparent' ? 'Enable Background' : 'Transparent Background'}
              >
                {style.backgroundColor === 'transparent' ? '○' : '●'}
              </button>
            </div>
          </div>

          <div className="w-px h-6 bg-slate-600 mx-1" />

          {/* Letter Spacing */}
          <div className="flex items-center gap-1" title="Letter Spacing">
            <span className="text-[10px] text-slate-400">LS</span>
            <input
              type="range"
              min={-5}
              max={20}
              step={0.5}
              value={style.letterSpacing}
              onChange={(e) => updateStyle({ letterSpacing: parseFloat(e.target.value) })}
              onMouseUp={saveToHistory}
              className="w-12 h-1 accent-blue-500"
            />
          </div>

          {/* Line Height */}
          <div className="flex items-center gap-1" title="Line Height">
            <span className="text-[10px] text-slate-400">LH</span>
            <input
              type="range"
              min={0.8}
              max={3}
              step={0.1}
              value={style.lineHeight}
              onChange={(e) => updateStyle({ lineHeight: parseFloat(e.target.value) })}
              onMouseUp={saveToHistory}
              className="w-12 h-1 accent-blue-500"
            />
          </div>

          <div className="w-px h-6 bg-slate-600 mx-1" />

          {/* Rotation Controls */}
          <div className="flex items-center gap-1" title="Rotation">
            <button
              onClick={() => {
                const newRotation = (currentRotation - 15 + 360) % 360;
                setCurrentRotation(newRotation);
                onUpdate({ rotation: newRotation });
                // Save to history after state updates
                setTimeout(() => saveToHistory(), 0);
              }}
              className="p-1 hover:bg-slate-700 rounded transition-colors"
              title="Rotate Left 15°"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9" />
              </svg>
            </button>
            
            <span className="text-[9px] text-slate-400 px-1 min-w-[20px] text-center">
              {currentRotation}°
            </span>
            
            <button
              onClick={() => {
                const newRotation = (currentRotation + 15) % 360;
                setCurrentRotation(newRotation);
                onUpdate({ rotation: newRotation });
                // Save to history after state updates
                setTimeout(() => saveToHistory(), 0);
              }}
              className="p-1 hover:bg-slate-700 rounded transition-colors"
              title="Rotate Right 15°"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 4v5h-.582m-15.356 2A8.001 8.001 0 0119.418 9M15 9h5" />
              </svg>
            </button>
          </div>

          <div className="w-px h-6 bg-slate-600 mx-1" />

          {/* Delete */}
          <button
            onClick={onDelete}
            className="p-1.5 hover:bg-red-600 rounded-lg transition-colors text-red-400 hover:text-white"
            title="Delete"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      )}

      {/* 8-direction Resize Handles */}
      {selected && !isEditing && (
        <>
          {resizeHandles.map((handle) => (
            <div
              key={handle.position}
              className="absolute w-3 h-3 bg-white border-2 border-blue-500 rounded-full hover:bg-blue-100 hover:scale-125 transition-transform"
              style={{ 
                ...handle.style as React.CSSProperties, 
                cursor: handle.cursor,
                position: 'absolute'
              }}
              onMouseDown={(e) => handleResize(e, handle.position)}
            />
          ))}

          {/* Rotation Handle */}
          <div
            className="absolute w-5 h-5 bg-white border-2 border-green-500 rounded-full cursor-grab hover:bg-green-100 flex items-center justify-center hover:scale-110 transition-transform"
            style={{ bottom: -12, left: '50%', transform: 'translateX(-50%)' }}
            onMouseDown={handleRotate}
            title={`Rotation: ${currentRotation}°`}
          >
            <svg className="w-3 h-3 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </div>

          {/* Delete Button */}
          <div 
            className="absolute w-6 h-6 bg-red-500 text-white rounded-full cursor-pointer hover:bg-red-600 flex items-center justify-center text-xs"
            style={{ top: -8, right: -8 }}
            onClick={onDelete}
          >
            ×
          </div>
        </>
      )}
    </div>
  );
};

export default TextOverlay;