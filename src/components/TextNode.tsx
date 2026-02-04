import { memo, useState, useRef, useEffect } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';

interface TextNodeData {
  label: string;
  description?: string;
  color?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  textAlign?: 'left' | 'center' | 'right';
  backgroundColor?: string;
  width?: number;
  onLabelChange?: (newLabel: string) => void;
  onDescriptionChange?: (newDescription: string) => void;
  onStyleChange?: (style: Partial<TextNodeData>) => void;
}

const TextNode = ({ data, selected }: NodeProps<TextNodeData>) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(data.description || data.label || '');
  const [showToolbar, setShowToolbar] = useState(false);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const textDisplayRef = useRef<HTMLDivElement>(null);
  
  // Local style state for immediate feedback
  const [localFontSize, setLocalFontSize] = useState(data.fontSize || 14);
  const [localFontWeight, setLocalFontWeight] = useState(data.fontWeight || 'normal');
  const [localTextAlign, setLocalTextAlign] = useState(data.textAlign || 'left');
  const [localBgColor, setLocalBgColor] = useState(data.backgroundColor || 'transparent');
  const [localTextColor, setLocalTextColor] = useState(data.color || '#e2e8f0');

  // Sync with props
  useEffect(() => {
    setLocalFontSize(data.fontSize || 14);
    setLocalFontWeight(data.fontWeight || 'normal');
    setLocalTextAlign(data.textAlign || 'left');
    setLocalBgColor(data.backgroundColor || 'transparent');
    setLocalTextColor(data.color || '#e2e8f0');
  }, [data.fontSize, data.fontWeight, data.textAlign, data.backgroundColor, data.color]);
  
  // Sync edit text when data changes externally
  useEffect(() => {
    if (!isEditing) {
      setEditText(data.description || data.label || '');
    }
  }, [data.description, data.label, isEditing]);

  // Show toolbar when selected
  useEffect(() => {
    setShowToolbar(selected);
  }, [selected]);

  // Focus textarea when entering edit mode - don't select all
  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      // Don't select all - let user continue editing at cursor position
    }
  }, [isEditing]);

  // Auto-resize textarea - maintain minimum size from original text
  useEffect(() => {
    if (textareaRef.current && isEditing) {
      textareaRef.current.style.height = 'auto';
      const newHeight = Math.max(textareaRef.current.scrollHeight, containerSize.height);
      textareaRef.current.style.height = newHeight + 'px';
    }
  }, [editText, isEditing, containerSize.height]);

  // Capture size before entering edit mode
  const enterEditMode = () => {
    if (textDisplayRef.current) {
      const rect = textDisplayRef.current.getBoundingClientRect();
      setContainerSize({ 
        width: Math.max(rect.width, width), 
        height: Math.max(rect.height, 30) 
      });
    }
    setIsEditing(true);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    enterEditMode();
  };

  // Single click to edit when already selected
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selected && !isEditing) {
      enterEditMode();
    }
  };

  // Handle toolbar click events to prevent bubbling
  const handleToolbarClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
  };

  const handleBlur = (e: React.FocusEvent) => {
    // Don't blur if clicking on toolbar
    if (e.relatedTarget && (e.relatedTarget as Element).closest('[data-toolbar]')) {
      return;
    }
    setIsEditing(false);
    if (editText !== (data.description || data.label)) {
      data.onDescriptionChange?.(editText);
      data.onLabelChange?.(editText.slice(0, 50) + (editText.length > 50 ? '...' : ''));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setEditText(data.description || data.label || '');
      setIsEditing(false);
    }
  };

  // Style change handlers with immediate feedback
  const handleStyleChange = (newStyle: Partial<TextNodeData>) => {
    // Update local state for immediate visual feedback
    if (newStyle.fontSize !== undefined) setLocalFontSize(newStyle.fontSize);
    if (newStyle.fontWeight !== undefined) setLocalFontWeight(newStyle.fontWeight);
    if (newStyle.textAlign !== undefined) setLocalTextAlign(newStyle.textAlign);
    if (newStyle.backgroundColor !== undefined) setLocalBgColor(newStyle.backgroundColor);
    if (newStyle.color !== undefined) setLocalTextColor(newStyle.color);
    
    // Notify parent to persist
    data.onStyleChange?.(newStyle);
  };

  const width = data.width || 200;
  const displayText = data.description || data.label || 'Double-click to edit...';

  return (
    <div 
      ref={containerRef}
      className="relative group"
      style={{ minWidth: width }}
    >
      {/* Floating Toolbar - Canva style */}
      {showToolbar && !isEditing && (
        <div 
          data-toolbar="true"
          className="absolute -top-12 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-1.5 bg-slate-800 border border-slate-600 rounded-lg shadow-xl z-50"
          onClick={handleToolbarClick}
          onMouseDown={(e) => e.preventDefault()} // Prevent losing focus
        >
          {/* Font Size */}
          <select
            data-toolbar="true"
            value={localFontSize}
            onChange={(e) => handleStyleChange({ fontSize: Number(e.target.value) })}
            onMouseDown={(e) => e.stopPropagation()}
            className="px-1.5 py-1 bg-slate-700 border border-slate-600 rounded text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
            title="Font Size"
          >
            <option value={12}>12</option>
            <option value={14}>14</option>
            <option value={16}>16</option>
            <option value={20}>20</option>
            <option value={24}>24</option>
            <option value={32}>32</option>
            <option value={48}>48</option>
          </select>

          <div className="w-px h-5 bg-slate-600 mx-1" />

          {/* Bold */}
          <button
            data-toolbar="true"
            onMouseDown={(e) => { e.preventDefault(); handleStyleChange({ fontWeight: localFontWeight === 'bold' ? 'normal' : 'bold' }); }}
            className={`w-7 h-7 flex items-center justify-center rounded text-sm font-bold transition-colors ${
              localFontWeight === 'bold' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-700'
            }`}
            title="Bold"
          >
            B
          </button>

          <div className="w-px h-5 bg-slate-600 mx-1" />

          {/* Text Align */}
          <button
            data-toolbar="true"
            onMouseDown={(e) => { e.preventDefault(); handleStyleChange({ textAlign: 'left' }); }}
            className={`w-7 h-7 flex items-center justify-center rounded transition-colors ${
              localTextAlign === 'left' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-700'
            }`}
            title="Align Left"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 4.5A.5.5 0 012.5 4h15a.5.5 0 010 1h-15a.5.5 0 01-.5-.5zm0 4A.5.5 0 012.5 8h10a.5.5 0 010 1h-10a.5.5 0 01-.5-.5zm0 4a.5.5 0 01.5-.5h15a.5.5 0 010 1h-15a.5.5 0 01-.5-.5zm0 4a.5.5 0 01.5-.5h10a.5.5 0 010 1h-10a.5.5 0 01-.5-.5z"/>
            </svg>
          </button>
          <button
            data-toolbar="true"
            onMouseDown={(e) => { e.preventDefault(); handleStyleChange({ textAlign: 'center' }); }}
            className={`w-7 h-7 flex items-center justify-center rounded transition-colors ${
              localTextAlign === 'center' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-700'
            }`}
            title="Align Center"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 4.5A.5.5 0 012.5 4h15a.5.5 0 010 1h-15a.5.5 0 01-.5-.5zm2.5 4a.5.5 0 000 1h10a.5.5 0 000-1h-10zm-2.5 4a.5.5 0 01.5-.5h15a.5.5 0 010 1h-15a.5.5 0 01-.5-.5zm2.5 4a.5.5 0 000 1h10a.5.5 0 000-1h-10z"/>
            </svg>
          </button>
          <button
            data-toolbar="true"
            onMouseDown={(e) => { e.preventDefault(); handleStyleChange({ textAlign: 'right' }); }}
            className={`w-7 h-7 flex items-center justify-center rounded transition-colors ${
              localTextAlign === 'right' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-700'
            }`}
            title="Align Right"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 4.5A.5.5 0 012.5 4h15a.5.5 0 010 1h-15a.5.5 0 01-.5-.5zm5 4a.5.5 0 000 1h10a.5.5 0 000-1h-10zm-5 4a.5.5 0 01.5-.5h15a.5.5 0 010 1h-15a.5.5 0 01-.5-.5zm5 4a.5.5 0 000 1h10a.5.5 0 000-1h-10z"/>
            </svg>
          </button>

          <div className="w-px h-5 bg-slate-600 mx-1" />

          {/* Text Color */}
          <div className="relative">
            <input
              data-toolbar="true"
              type="color"
              value={localTextColor}
              onChange={(e) => handleStyleChange({ color: e.target.value })}
              onMouseDown={(e) => e.stopPropagation()}
              className="w-7 h-7 rounded cursor-pointer border border-slate-600 bg-transparent"
              title="Text Color"
            />
          </div>

          {/* Background Color */}
          <select
            data-toolbar="true"
            value={localBgColor}
            onChange={(e) => handleStyleChange({ backgroundColor: e.target.value })}
            onMouseDown={(e) => e.stopPropagation()}
            className="px-1.5 py-1 bg-slate-700 border border-slate-600 rounded text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
            title="Background"
          >
            <option value="transparent">No BG</option>
            <option value="#1e293b">Dark</option>
            <option value="#334155">Gray</option>
            <option value="#1e3a8a">Blue</option>
            <option value="#14532d">Green</option>
            <option value="#7c2d12">Orange</option>
            <option value="#581c87">Purple</option>
            <option value="#7f1d1d">Red</option>
            <option value="#fef3c7">Yellow</option>
          </select>
        </div>
      )}

      {/* Handles - invisible but interactive */}
      <Handle type="target" position={Position.Top} className="!w-2 !h-2 !bg-blue-500 !border-0 opacity-0 group-hover:opacity-100 transition-opacity" />
      <Handle type="source" position={Position.Top} className="!w-2 !h-2 !bg-blue-500 !border-0 opacity-0 group-hover:opacity-100 transition-opacity" />
      <Handle type="target" position={Position.Right} className="!w-2 !h-2 !bg-blue-500 !border-0 opacity-0 group-hover:opacity-100 transition-opacity" />
      <Handle type="source" position={Position.Right} className="!w-2 !h-2 !bg-blue-500 !border-0 opacity-0 group-hover:opacity-100 transition-opacity" />
      <Handle type="target" position={Position.Bottom} className="!w-2 !h-2 !bg-blue-500 !border-0 opacity-0 group-hover:opacity-100 transition-opacity" />
      <Handle type="source" position={Position.Bottom} className="!w-2 !h-2 !bg-blue-500 !border-0 opacity-0 group-hover:opacity-100 transition-opacity" />
      <Handle type="target" position={Position.Left} className="!w-2 !h-2 !bg-blue-500 !border-0 opacity-0 group-hover:opacity-100 transition-opacity" />
      <Handle type="source" position={Position.Left} className="!w-2 !h-2 !bg-blue-500 !border-0 opacity-0 group-hover:opacity-100 transition-opacity" />

      {/* Text Container */}
      <div
        className={`relative px-3 py-2 rounded-lg transition-all duration-200 ${
          selected 
            ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-slate-900' 
            : 'hover:ring-1 hover:ring-slate-500'
        } ${localBgColor === 'transparent' ? '' : 'shadow-lg'}`}
        style={{
          backgroundColor: localBgColor === 'transparent' ? 'rgba(30, 41, 59, 0.5)' : localBgColor,
          minWidth: isEditing ? Math.max(width, containerSize.width) : width,
          maxWidth: 600,
        }}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
      >
        {isEditing ? (
          <textarea
            ref={textareaRef}
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent border-none outline-none resize-none"
            style={{
              fontSize: localFontSize,
              fontWeight: localFontWeight,
              textAlign: localTextAlign,
              color: localTextColor,
              minHeight: containerSize.height || '1.5em',
              minWidth: containerSize.width || 'auto',
              lineHeight: 1.5,
            }}
            placeholder="Enter text..."
          />
        ) : (
          <div
            ref={textDisplayRef}
            className="whitespace-pre-wrap break-words cursor-text"
            style={{
              fontSize: localFontSize,
              fontWeight: localFontWeight,
              textAlign: localTextAlign,
              color: localTextColor,
              minHeight: '1.5em',
              lineHeight: 1.5,
            }}
          >
            {displayText}
          </div>
        )}
      </div>

      {/* Edit hint */}
      {selected && !isEditing && (
        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] text-slate-500 whitespace-nowrap">
          Double-click to edit
        </div>
      )}
    </div>
  );
};

export default memo(TextNode);
