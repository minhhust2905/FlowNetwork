import { memo } from 'react';
import { Handle, Position, NodeProps, useStore } from 'reactflow';
import {
  DocumentIcon,
  FolderIcon,
  GlobeAltIcon,
  CommandLineIcon,
  CpuChipIcon,
} from '@heroicons/react/24/outline';
import { FileIcon } from './FileIcon';
import { getIconColor } from '../utils/getFileIcon';

const connectionNodeIdSelector = (state: any) => state.connectionNodeId;

const DotNode = ({ data, selected }: NodeProps) => {
  // Use useStore to check if a connection is in progress
  const connectionNodeId = useStore(connectionNodeIdSelector);
  const isConnecting = !!connectionNodeId;

  // Render icon or thumbnail
  const renderContent = () => {
    const nodeSize = data.size || 40;
    
    // If custom thumbnail (base64 image or HTTP URL like favicon)
    if (data.thumbnail && (data.thumbnail.startsWith('data:') || data.thumbnail.startsWith('http'))) {
      return (
        <img 
          src={data.thumbnail} 
          alt={data.label}
          className="w-full h-full object-cover"
          style={{ width: nodeSize, height: nodeSize }}
          onError={(e) => {
            // Fallback if image fails to load
            (e.target as HTMLImageElement).style.display = 'none';
          }}
        />
      );
    }
    
    // If thumbnail is icon identifier (like 'pdf', 'word', 'image', etc.)
    if (data.thumbnail && typeof data.thumbnail === 'string') {
      const iconColor = getIconColor(data.thumbnail);
      return (
        <div className="w-full h-full flex items-center justify-center" style={{ color: iconColor }}>
          <FileIcon type={data.thumbnail} size={nodeSize * 0.6} className="text-current" />
        </div>
      );
    }
    
    // Fallback to old icon rendering for backwards compatibility
    const iconClass = "w-full h-full p-2 text-white";
    switch (data.type) {
      case 'file': return <DocumentIcon className={iconClass} />;
      case 'folder': return <FolderIcon className={iconClass} />;
      case 'url': return <GlobeAltIcon className={iconClass} />;
      case 'application': return <CpuChipIcon className={iconClass} />;
      case 'command': return <CommandLineIcon className={iconClass} />;
      case 'text': return <DocumentIcon className={iconClass} />;
      default: return <div className="w-3 h-3 rounded-full bg-slate-400" />;
    }
  };

  // Determine color
  const getColor = () => {
    if (data.color) return data.color;
    switch (data.type) {
      case 'file': return '#3b82f6'; // blue
      case 'folder': return '#f59e0b'; // amber
      case 'url': return '#22c55e'; // green
      case 'application': return '#a855f7'; // purple
      case 'command': return '#ef4444'; // red
      case 'text': return '#8b5cf6'; // violet
      default: return '#6b7280'; // gray
    }
  };

  const bgColor = getColor();
  const glowShadow = selected 
    ? `0 0 20px 4px ${bgColor}90, 0 0 40px 8px ${bgColor}40` // Enhanced glow when selected
    : `0 0 0 0 transparent`;

  // Truncate label for display below node
  const truncateLabel = (label: string, maxLength: number = 12) => {
    if (!label) return '';
    return label.length > maxLength ? label.slice(0, maxLength) + '…' : label;
  };

  return (
    <div className="relative group flex flex-col items-center">
      {/* 
        Handles:
        We place handles on all 4 sides but make them invisible (opacity-0).
        They are still interactive, allowing connections from/to any direction.
        The 'w-full h-full' overlay technique ensures the user can drag from the node.
      */}
      <Handle type="target" position={Position.Top} className="!w-3 !h-3 !bg-transparent !border-0 -top-1.5 opacity-0" />
      <Handle type="source" position={Position.Top} className="!w-3 !h-3 !bg-transparent !border-0 -top-1.5 opacity-0" />
      
      <Handle type="target" position={Position.Right} className="!w-3 !h-3 !bg-transparent !border-0 -right-1.5 opacity-0" />
      <Handle type="source" position={Position.Right} className="!w-3 !h-3 !bg-transparent !border-0 -right-1.5 opacity-0" />
      
      <Handle type="target" position={Position.Bottom} className="!w-3 !h-3 !bg-transparent !border-0 -bottom-1.5 opacity-0" />
      <Handle type="source" position={Position.Bottom} className="!w-3 !h-3 !bg-transparent !border-0 -bottom-1.5 opacity-0" />

      <Handle type="target" position={Position.Left} className="!w-3 !h-3 !bg-transparent !border-0 -left-1.5 opacity-0" />
      <Handle type="source" position={Position.Left} className="!w-3 !h-3 !bg-transparent !border-0 -left-1.5 opacity-0" />

      {/* Main Node Circle */}
      <div 
        className={`rounded-full flex items-center justify-center transition-all duration-200 ease-out border-2 overflow-hidden ${
          selected 
            ? 'border-blue-400 shadow-lg' 
            : 'border-slate-700/50 hover:border-slate-500'
        }`}
        style={{
          width: data.size || 40,
          height: data.size || 40,
          backgroundColor: (data.thumbnail && (data.thumbnail.startsWith('data:') || data.thumbnail.startsWith('http'))) ? '#1e293b' : bgColor,
          boxShadow: glowShadow,
          transform: selected ? 'scale(1.15)' : 'scale(1)',
        }}
      >
        {renderContent()}
        {/* Selection checkmark overlay */}
        {selected && (
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center shadow-md">
            <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}
      </div>

      {/* Node Label below */}
      <div 
        className={`mt-1 text-[10px] text-center max-w-[80px] truncate select-none pointer-events-none transition-all duration-200 ${
          selected ? 'text-blue-300 font-medium' : 'text-slate-400'
        }`}
        style={{ opacity: selected ? 1 : 0.7 }}
      >
        {truncateLabel(data.label)}
      </div>
      
      {/* Description tooltip - only when selected */}
      {selected && data.description && !isConnecting && (
        <div className="absolute left-1/2 -translate-x-1/2 top-full mt-[6px] px-2 py-1 bg-slate-800/95 text-slate-300 text-[10px] rounded pointer-events-none z-50 shadow-lg border border-slate-600 max-w-[200px] text-center break-words">
          {data.description}
        </div>
      )}
    </div>
  );
};

export default memo(DotNode);
