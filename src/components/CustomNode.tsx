import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import {
  DocumentIcon,
  FolderIcon,
  GlobeAltIcon,
  CommandLineIcon,
  RocketLaunchIcon,
  PlayIcon,
} from '@heroicons/react/24/outline';

interface CustomNodeProps {
  data: {
    label: string;
    type: 'file' | 'folder' | 'url' | 'application' | 'command' | 'text';
    description?: string;
    onExecute?: () => void;
    onEdit?: () => void;
  };
  selected?: boolean;
}

const getIcon = (type: string) => {
  switch (type) {
    case 'file':
      return <DocumentIcon className="w-5 h-5" />;
    case 'folder':
      return <FolderIcon className="w-5 h-5" />;
    case 'url':
      return <GlobeAltIcon className="w-5 h-5" />;
    case 'application':
      return <RocketLaunchIcon className="w-5 h-5" />;
    case 'command':
      return <CommandLineIcon className="w-5 h-5" />;
    case 'text':
      return <DocumentIcon className="w-5 h-5" />;
    default:
      return <DocumentIcon className="w-5 h-5" />;
  }
};

const getTypeColor = (type: string) => {
  switch (type) {
    case 'file':
      return 'bg-blue-500';
    case 'folder':
      return 'bg-yellow-500';
    case 'url':
      return 'bg-green-500';
    case 'application':
      return 'bg-purple-500';
    case 'command':
      return 'bg-red-500';
    case 'text':
      return 'bg-violet-500';
    default:
      return 'bg-gray-500';
  }
};

const CustomNode: React.FC<CustomNodeProps> = ({ data, selected }) => {
  return (
    <div className={`bg-white dark:bg-slate-800 border-2 rounded-lg shadow-lg min-w-[200px] transition-all ${
      selected ? 'border-blue-500 ring-2 ring-blue-500/50' : 'border-slate-700 dark:border-slate-600'
    }`}>
      <Handle type="target" position={Position.Top} className="!bg-blue-500" />
      
      <div className={`${getTypeColor(data.type)} text-white px-3 py-2 rounded-t-md flex items-center gap-2`}>
        {getIcon(data.type)}
        <span className="font-semibold text-sm uppercase">{data.type}</span>
      </div>
      
      <div className="p-3">
        <div className="font-semibold text-slate-900 dark:text-white mb-1">
          {data.label}
        </div>
        {data.description && (
          <div className="text-xs text-slate-600 dark:text-slate-400 mb-2">
            {data.description}
          </div>
        )}
        <div className="flex gap-2 mt-2">
          {data.onEdit && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                data.onEdit?.();
              }}
              className="flex-1 px-2 py-1.5 bg-slate-600 hover:bg-slate-700 text-white rounded text-sm font-medium transition-colors"
              title="Edit (E)"
            >
              Edit
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              data.onExecute?.();
            }}
            className="flex-1 px-2 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium flex items-center justify-center gap-1 transition-colors"
            title="Execute (Space)"
          >
            <PlayIcon className="w-4 h-4" />
            Run
          </button>
        </div>
      </div>
      
      <Handle type="source" position={Position.Bottom} className="!bg-blue-500" />
    </div>
  );
};

export default memo(CustomNode);
