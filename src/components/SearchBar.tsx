import React, { useState, useMemo } from 'react';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useFlowStore } from '../store/flowStore';

interface SearchResult {
  nodeId: string;
  canvasId: string;
  canvasName: string;
  folderId: string;
  folderName: string;
  nodeName: string;
  nodeType: string;
  nodeDescription?: string;
  link?: string;
}

interface SearchBarProps {
  onResultClick: (folderId: string, canvasId: string, nodeId: string) => void;
}

const SearchBar: React.FC<SearchBarProps> = ({ onResultClick }) => {
  const { folders } = useFlowStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [showResults, setShowResults] = useState(false);

  // Search across all folders/canvases/nodes
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];

    const query = searchQuery.toLowerCase();
    const results: SearchResult[] = [];

    folders.forEach((folder) => {
      folder.canvases.forEach((canvas) => {
        canvas.nodes.forEach((node) => {
          // Search in: name, type, description, path, url, command
          const searchableFields = [
            node.label,
            node.type,
            node.data.description || '',
            node.data.path || '',
            node.data.url || '',
            node.data.command || '',
          ].join(' ').toLowerCase();

          if (searchableFields.includes(query)) {
            results.push({
              nodeId: node.id,
              canvasId: canvas.id,
              canvasName: canvas.name,
              folderId: folder.id,
              folderName: folder.name,
              nodeName: node.label,
              nodeType: node.type,
              nodeDescription: node.data.description,
              link: node.data.path || node.data.url || node.data.command,
            });
          }
        });
      });
    });

    return results.slice(0, 20); // Limit to 20 results
  }, [searchQuery, folders]);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'file': return '📄';
      case 'folder': return '📁';
      case 'url': return '🌐';
      case 'application': return '⚡';
      case 'command': return '💻';
      case 'text': return '📝';
      default: return '•';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'file': return 'text-blue-400';
      case 'folder': return 'text-amber-400';
      case 'url': return 'text-green-400';
      case 'application': return 'text-purple-400';
      case 'command': return 'text-red-400';
      case 'text': return 'text-violet-400';
      default: return 'text-slate-400';
    }
  };

  return (
    <div className="relative">
      {/* Search Input */}
      <div className="relative">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setShowResults(true);
          }}
          onFocus={() => setShowResults(true)}
          placeholder="Search nodes..."
          className="w-64 pl-9 pr-9 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
        />
        {searchQuery && (
          <button
            onClick={() => {
              setSearchQuery('');
              setShowResults(false);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Search Results Dropdown */}
      {showResults && searchQuery && searchResults.length > 0 && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowResults(false)}
          />
          
          {/* Results */}
          <div className="absolute top-full mt-2 w-96 max-h-96 overflow-y-auto bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-50">
            <div className="p-2 border-b border-slate-700 text-xs text-slate-400">
              {searchResults.length} result{searchResults.length !== 1 ? 's' : ''}
            </div>
            <div className="py-1">
              {searchResults.map((result, index) => (
                <button
                  key={`${result.canvasId}-${result.nodeId}-${index}`}
                  onClick={() => {
                    onResultClick(result.folderId, result.canvasId, result.nodeId);
                    setShowResults(false);
                    setSearchQuery('');
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-slate-700 transition-colors"
                >
                  <div className="flex items-start gap-2">
                    <span className="text-lg mt-0.5">{getTypeIcon(result.nodeType)}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-white truncate">{result.nodeName}</span>
                        <span className={`text-xs ${getTypeColor(result.nodeType)}`}>
                          {result.nodeType}
                        </span>
                      </div>
                      {result.link && (
                        <div className="text-xs text-slate-400 truncate mt-0.5">
                          {result.link}
                        </div>
                      )}
                      {result.nodeDescription && (
                        <div className="text-xs text-slate-500 truncate mt-0.5">
                          {result.nodeDescription}
                        </div>
                      )}
                      <div className="text-xs text-slate-500 mt-1">
                        📁 {result.folderName} → 📄 {result.canvasName}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* No Results */}
      {showResults && searchQuery && searchResults.length === 0 && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowResults(false)}
          />
          <div className="absolute top-full mt-2 w-96 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-50 p-4 text-center text-slate-500 text-sm">
            No nodes found
          </div>
        </>
      )}
    </div>
  );
};

export default SearchBar;
