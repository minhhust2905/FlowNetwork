import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ImageOverlayData } from '../types';

interface HistoryState {
  dimensions: { width: number; height: number };
  position: { x: number; y: number };
  rotation: number;
  opacity: number;
}

interface ImageOverlayProps {
  id: string;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity?: number;
  selected: boolean;
  zoom?: number;
  onSelect: () => void;
  onUpdate: (updates: Partial<ImageOverlayData>) => void;
  onDelete: () => void;
}

const ImageOverlay: React.FC<ImageOverlayProps> = ({
  src,
  x,
  y,
  width,
  height,
  rotation,
  opacity = 1,
  selected,
  onSelect,
  onUpdate,
  onDelete
}) => {
  const [dimensions, setDimensions] = useState({ width, height });
  const [position, setPosition] = useState({ x, y });
  const [currentRotation, setCurrentRotation] = useState(rotation);
  const [currentOpacity, setCurrentOpacity] = useState(opacity);
  const [showToolbar, setShowToolbar] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  
  // History management
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isInitialMount = useRef(true);
  
  const elementRef = useRef<HTMLDivElement>(null);

  // Initialize history on mount
  useEffect(() => {
    if (isInitialMount.current) {
      const initialState: HistoryState = {
        dimensions: { ...dimensions },
        position: { ...position },
        rotation: currentRotation,
        opacity: currentOpacity
      };
      setHistory([initialState]);
      setHistoryIndex(0);
      isInitialMount.current = false;
    }
  }, []);

  const saveToHistory = useCallback(() => {
    const newState: HistoryState = {
      dimensions: { ...dimensions },
      position: { ...position },
      rotation: currentRotation,
      opacity: currentOpacity
    };
    
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newState);
    
    // Limit history to 50 states
    if (newHistory.length > 50) {
      newHistory.shift();
    }
    
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [dimensions, position, currentRotation, currentOpacity, history, historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevState = history[historyIndex - 1];
      setDimensions(prevState.dimensions);
      setPosition(prevState.position);
      setCurrentRotation(prevState.rotation);
      setCurrentOpacity(prevState.opacity);
      setHistoryIndex(historyIndex - 1);
      
      onUpdate({
        width: prevState.dimensions.width,
        height: prevState.dimensions.height,
        x: prevState.position.x,
        y: prevState.position.y,
        rotation: prevState.rotation,
        opacity: prevState.opacity
      });
    }
  }, [historyIndex, history, onUpdate]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1];
      setDimensions(nextState.dimensions);
      setPosition(nextState.position);
      setCurrentRotation(nextState.rotation);
      setCurrentOpacity(nextState.opacity);
      setHistoryIndex(historyIndex + 1);
      
      onUpdate({
        width: nextState.dimensions.width,
        height: nextState.dimensions.height,
        x: nextState.position.x,
        y: nextState.position.y,
        rotation: nextState.rotation,
        opacity: nextState.opacity
      });
    }
  }, [historyIndex, history, onUpdate]);

  // Show toolbar when selected (but not when dragging)
  useEffect(() => {
    setShowToolbar(selected && !isDragging);
  }, [selected, isDragging]);

  // Sync props with local state
  useEffect(() => {
    setDimensions({ width, height });
    setPosition({ x, y });
    setCurrentRotation(rotation);
    setCurrentOpacity(opacity);
  }, [width, height, x, y, rotation, opacity]);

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
    }

    if (e.key === 'Delete' && selected) {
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
        newWidth = Math.max(50, startWidth + deltaX);
      }
      if (direction.includes('w')) {
        newWidth = Math.max(50, startWidth - deltaX);
        newX = startPosX + (startWidth - newWidth);
      }
      
      // Handle vertical resize
      if (direction.includes('s')) {
        newHeight = Math.max(50, startHeight + deltaY);
      }
      if (direction.includes('n')) {
        newHeight = Math.max(50, startHeight - deltaY);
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
      
      setTimeout(() => {
        setIsDragging(false);
      }, 100);
      
      saveToHistory();
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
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
      className={`absolute pointer-events-auto ${selected ? 'z-20' : 'z-10'}`}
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
      {/* Main image */}
      <div 
        className={`
          relative rounded-lg overflow-hidden transition-all cursor-move
          ${selected ? 'ring-2 ring-blue-500 shadow-xl' : 'hover:ring-2 hover:ring-blue-200'}
        `}
        style={{ 
          width: '100%', 
          height: '100%',
          opacity: currentOpacity
        }}
        onMouseDown={handleDrag}
      >
        <img
          src={src}
          alt="Image overlay"
          className="w-full h-full object-contain pointer-events-none select-none"
          draggable={false}
        />
      </div>

      {/* Toolbar */}
      {showToolbar && (
        <div 
          className="absolute -top-16 left-1/2 transform -translate-x-1/2 
                     bg-slate-800 text-white rounded-xl px-3 py-2 flex items-center gap-1 shadow-2xl
                     border border-slate-600 z-30"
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

          {/* Opacity */}
          <div className="flex items-center gap-1" title="Opacity">
            <span className="text-[10px] text-slate-400">OP</span>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.1}
              value={currentOpacity}
              onChange={(e) => {
                const newOpacity = parseFloat(e.target.value);
                setCurrentOpacity(newOpacity);
                onUpdate({ opacity: newOpacity });
              }}
              onMouseUp={() => saveToHistory()}
              className="w-16 h-1 accent-blue-500"
            />
            <span className="text-[10px] text-slate-400 w-8">
              {Math.round(currentOpacity * 100)}%
            </span>
          </div>

          <div className="w-px h-6 bg-slate-600 mx-1" />

          {/* Rotation */}
          <div className="flex items-center gap-1" title="Rotation">
            <button
              onClick={() => {
                const newRotation = (currentRotation - 15 + 360) % 360;
                setCurrentRotation(newRotation);
                onUpdate({ rotation: newRotation });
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

      {/* Resize Handles */}
      {selected && (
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

export default ImageOverlay;