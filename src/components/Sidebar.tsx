import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useFlowStore } from '../store/flowStore';
import { useToast } from './Toast';
import {
  FolderIcon,
  FolderOpenIcon,
  PlusIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  DocumentIcon,
  TrashIcon,
  PencilIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

interface ContextMenu {
  type: 'folder' | 'canvas';
  id: string;
  folderId?: string;
  x: number;
  y: number;
}

const Sidebar: React.FC = () => {
  const {
    folders,
    activeCanvasId,
    addFolder,
    renameFolder,
    deleteFolder,
    toggleFolder,
    addCanvas,
    renameCanvas,
    deleteCanvas,
    setActiveCanvas,
  } = useFlowStore();

  const { addToast } = useToast();

  const [newFolderName, setNewFolderName] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [addingCanvasToFolder, setAddingCanvasToFolder] = useState<string | null>(null);
  const [newCanvasName, setNewCanvasName] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [selectedCanvas, setSelectedCanvas] = useState<string | null>(null);
  const [renamingFolder, setRenamingFolder] = useState<string | null>(null);
  const [renamingCanvas, setRenamingCanvas] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [contextMenu, setContextMenu] = useState<ContextMenu | null>(null);
  
  const newFolderInputRef = useRef<HTMLInputElement>(null);
  const newCanvasInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Memoized filtered folders/canvases - MUST be before all useEffect hooks
  const filteredFolders = useMemo(() => {
    if (!searchTerm.trim()) return folders;
    const term = searchTerm.trim().toLowerCase();
    return folders
      .map(folder => {
        // Lọc canvas theo searchTerm
        const filteredCanvases = folder.canvases.filter(c => c.name.toLowerCase().includes(term));
        // Nếu folder hoặc canvas con khớp thì giữ lại
        if (folder.name.toLowerCase().includes(term) || filteredCanvases.length > 0) {
          return { 
            ...folder, 
            canvases: filteredCanvases,
            // Auto-expand folder nếu có canvas match
            isExpanded: filteredCanvases.length > 0 ? true : folder.isExpanded
          };
        }
        return null;
      })
      .filter(Boolean);
  }, [folders, searchTerm]);

  const handleAddFolder = () => {
    const name = newFolderName.trim();
    if (!name) return;
    
    // Check for duplicate folder name
    if (folders.some(f => f.name.toLowerCase() === name.toLowerCase())) {
      addToast({ type: 'error', title: 'Error', message: 'Folder name already exists' });
      return;
    }
    
    addFolder(name);
    setNewFolderName('');
    setShowNewFolder(false);
  };

  const handleAddCanvas = (folderId: string) => {
    const name = newCanvasName.trim();
    if (!name) return;
    
    // Check for duplicate canvas name in same folder
    const folder = folders.find(f => f.id === folderId);
    if (folder?.canvases.some(c => c.name.toLowerCase() === name.toLowerCase())) {
      addToast({ type: 'error', title: 'Error', message: 'Canvas name already exists in this folder' });
      return;
    }
    
    addCanvas(folderId, name);
    setNewCanvasName('');
    setAddingCanvasToFolder(null);
  };

  const handleRenameFolder = (folderId: string) => {
    const name = renameValue.trim();
    if (!name) return;
    
    // Check for duplicate folder name (excluding self)
    if (folders.some(f => f.id !== folderId && f.name.toLowerCase() === name.toLowerCase())) {
      addToast({ type: 'error', title: 'Error', message: 'Folder name already exists' });
      return;
    }
    
    renameFolder(folderId, name);
    setRenamingFolder(null);
    setRenameValue('');
  };

  const handleRenameCanvas = (folderId: string, canvasId: string) => {
    const name = renameValue.trim();
    if (!name) return;
    
    // Check for duplicate canvas name in same folder (excluding self)
    const folder = folders.find(f => f.id === folderId);
    if (folder?.canvases.some(c => c.id !== canvasId && c.name.toLowerCase() === name.toLowerCase())) {
      addToast({ type: 'error', title: 'Error', message: 'Canvas name already exists in this folder' });
      return;
    }
    
    renameCanvas(folderId, canvasId, name);
    setRenamingCanvas(null);
    setRenameValue('');
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in input or textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      // Ignore if focus is on ReactFlow canvas (user is working with nodes)
      const target = e.target as HTMLElement;
      if (target.classList.contains('react-flow__pane') || 
          target.closest('.react-flow')) {
        return;
      }

      // Ctrl+K - Focus search
      if (e.ctrlKey && e.key === 'k') {
        e.preventDefault();
        e.stopPropagation();
        searchInputRef.current?.focus();
        return;
      }

      // N - New folder
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setShowNewFolder(true);
      }
      
      // C - New canvas (if folder selected)
      if ((e.key === 'c' || e.key === 'C') && selectedFolder) {
        e.preventDefault();
        setAddingCanvasToFolder(selectedFolder);
      }

      // Delete - Delete selected item (only if sidebar item is selected)
      if (e.key === 'Delete') {
        e.preventDefault();
        if (selectedCanvas && selectedFolder) {
          const folder = folders.find(f => f.id === selectedFolder);
          const canvas = folder?.canvases.find(c => c.id === selectedCanvas);
          if (canvas && confirm(`Delete canvas "${canvas.name}"?`)) {
            deleteCanvas(selectedFolder, selectedCanvas);
            setSelectedCanvas(null);
          }
        } else if (selectedFolder) {
          const folder = folders.find(f => f.id === selectedFolder);
          if (folder && confirm(`Delete folder "${folder.name}"?`)) {
            deleteFolder(selectedFolder);
            setSelectedFolder(null);
          }
        }
      }

      // F2 - Rename selected item
      if (e.key === 'F2') {
        e.preventDefault();
        if (selectedCanvas && selectedFolder) {
          const folder = folders.find(f => f.id === selectedFolder);
          const canvas = folder?.canvases.find(c => c.id === selectedCanvas);
          if (canvas) {
            setRenamingCanvas(selectedCanvas);
            setRenameValue(canvas.name);
          }
        } else if (selectedFolder) {
          const folder = folders.find(f => f.id === selectedFolder);
          if (folder) {
            setRenamingFolder(selectedFolder);
            setRenameValue(folder.name);
          }
        }
      }

      // ESC - Cancel all actions or clear search
      if (e.key === 'Escape') {
        if (searchTerm.trim()) {
          setSearchTerm('');
          searchInputRef.current?.blur();
        } else {
          setShowNewFolder(false);
          setAddingCanvasToFolder(null);
          setRenamingFolder(null);
          setRenamingCanvas(null);
          setContextMenu(null);
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedFolder, selectedCanvas, folders, deleteFolder, deleteCanvas, searchTerm]);

  // Close context menu on click outside
  useEffect(() => {
    const handleClick = () => setContextMenu(null);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  // Auto-focus inputs
  useEffect(() => {
    if (showNewFolder && newFolderInputRef.current) {
      setTimeout(() => {
        newFolderInputRef.current?.focus();
      }, 0);
    }
  }, [showNewFolder]);

  useEffect(() => {
    if (addingCanvasToFolder && newCanvasInputRef.current) {
      setTimeout(() => {
        newCanvasInputRef.current?.focus();
      }, 0);
    }
  }, [addingCanvasToFolder]);

  useEffect(() => {
    if ((renamingFolder || renamingCanvas) && renameInputRef.current) {
      setTimeout(() => {
        renameInputRef.current?.focus();
        renameInputRef.current?.select();
      }, 0);
    }
  }, [renamingFolder, renamingCanvas]);

  return (
    <div className="w-64 bg-slate-900 border-r border-slate-700 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-slate-700">
        <h1 className="text-lg font-bold text-white">FlowNetwork2</h1>
      </div>

      {/* Folders Section */}
      <div className="flex-1 overflow-hidden p-2 flex flex-col">
        <div className="flex items-center justify-between px-2 py-1 mb-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Folders
          </span>
          <button
            onClick={() => setShowNewFolder(true)}
            className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
            title="New Folder (N)"
          >
            <PlusIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Search box */}
        <div className="px-2 mb-3">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
              <MagnifyingGlassIcon className="h-4 w-4 text-slate-500" />
            </div>
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              onFocus={() => {
                // Ensure caret is visible when focused
                setTimeout(() => {
                  if (searchInputRef.current) {
                    searchInputRef.current.style.caretColor = 'white';
                  }
                }, 0);
              }}
              placeholder="Search folders & canvases..."
              className="w-full pl-8 pr-8 py-2 bg-slate-800 border border-slate-600 rounded-lg text-sm text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition-all duration-200"
              style={{ caretColor: 'white' }}
            />
            {searchTerm && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  searchInputRef.current?.focus();
                }}
                className="absolute inset-y-0 right-0 pr-2 flex items-center text-slate-500 hover:text-slate-300 transition-colors"
                title="Clear search (ESC)"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            )}
          </div>
          {searchTerm && (
            <div className="mt-1 text-xs text-slate-400 px-1">
              {filteredFolders.length} folder(s) found
            </div>
          )}
        </div>

        {/* Keyboard shortcuts hint */}
        <div className="px-2 mb-2 text-xs text-slate-500">
          <div className="flex items-center gap-2 flex-wrap">
            <span><kbd className="px-1 py-0.5 bg-slate-800 rounded text-[10px]">Ctrl+K</kbd> Search</span>
            <span><kbd className="px-1 py-0.5 bg-slate-800 rounded text-[10px]">N</kbd> New</span>
            <span><kbd className="px-1 py-0.5 bg-slate-800 rounded text-[10px]">C</kbd> Canvas</span>
            <span><kbd className="px-1 py-0.5 bg-slate-800 rounded text-[10px]">F2</kbd> Rename</span>
            <span><kbd className="px-1 py-0.5 bg-slate-800 rounded text-[10px]">Del</kbd> Delete</span>
          </div>
        </div>

        {/* New Folder Input */}
        {showNewFolder && (
          <div className="px-2 mb-2">
            <input
              ref={newFolderInputRef}
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddFolder();
                if (e.key === 'Escape') {
                  setShowNewFolder(false);
                  setNewFolderName('');
                }
              }}
              placeholder="Folder name..."
              className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        )}

        {/* Tree View */}
        <div className="flex-1 overflow-y-auto">
          {/* Empty State */}
          {folders.length === 0 && !showNewFolder && (
            <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
              <FolderIcon className="w-12 h-12 text-slate-600 mb-3" />
              <p className="text-slate-400 text-sm mb-3">No folders yet</p>
              <button
                onClick={() => setShowNewFolder(true)}
                className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg"
              >
                <PlusIcon className="w-4 h-4" />
                Create your first folder
              </button>
            </div>
          )}

          {/* Folder List */}
          <div className="space-y-1">
            {filteredFolders.length === 0 && searchTerm.trim() ? (
              <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
                <MagnifyingGlassIcon className="w-8 h-8 text-slate-600 mb-2" />
                <p className="text-slate-500 text-sm">No results found</p>
                <p className="text-slate-600 text-xs mt-1">Try a different search term</p>
              </div>
            ) : null}
            {filteredFolders.map((folderLike) => {
              const folder = folderLike as typeof folders[number];
              return (
                <div key={folder.id}>
                {/* Folder Header */}
                <div
                  className={`group flex items-center gap-1 px-2 py-1.5 rounded-lg cursor-pointer ${
                    selectedFolder === folder.id ? 'bg-slate-800' : 'hover:bg-slate-800'
                  }`}
                  onClick={(e) => {
                    if (e.detail === 1) {
                      // Single click - toggle and select
                      toggleFolder(folder.id);
                      setSelectedFolder(folder.id);
                      setSelectedCanvas(null);
                    }
                  }}
                  onDoubleClick={() => {
                    // Double click - rename
                    setRenamingFolder(folder.id);
                    setRenameValue(folder.name);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setContextMenu({
                      type: 'folder',
                      id: folder.id,
                      x: e.clientX,
                      y: e.clientY,
                    });
                    setSelectedFolder(folder.id);
                  }}
                >
                  {folder.isExpanded ? (
                    <ChevronDownIcon className="w-4 h-4 text-slate-500" />
                  ) : (
                    <ChevronRightIcon className="w-4 h-4 text-slate-500" />
                  )}
                  {folder.isExpanded ? (
                    <FolderOpenIcon className="w-4 h-4 text-yellow-500" />
                  ) : (
                    <FolderIcon className="w-4 h-4 text-yellow-500" />
                  )}
                  
                  {renamingFolder === folder.id ? (
                    <input
                      ref={renameInputRef}
                      type="text"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Enter') handleRenameFolder(folder.id);
                        if (e.key === 'Escape') {
                          setRenamingFolder(null);
                          setRenameValue('');
                        }
                      }}
                      onBlur={() => {
                        if (renameValue.trim()) handleRenameFolder(folder.id);
                        else {
                          setRenamingFolder(null);
                          setRenameValue('');
                        }
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="flex-1 px-1 py-0 bg-slate-700 border border-blue-500 rounded text-sm text-white focus:outline-none"
                    />
                  ) : (
                    <span className="flex-1 text-sm text-slate-300 truncate">
                      {folder.name}
                    </span>
                  )}
                  
                  <span className="text-xs text-slate-500">
                    {folder.canvases.length}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setAddingCanvasToFolder(folder.id);
                      setSelectedFolder(folder.id);
                      setNewCanvasName('');
                    }}
                    className="p-1 opacity-0 group-hover:opacity-100 hover:bg-slate-700 rounded"
                    title="Add Canvas (C)"
                  >
                    <PlusIcon className="w-3 h-3 text-slate-400" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`Delete folder "${folder.name}"?`)) {
                        deleteFolder(folder.id);
                      }
                    }}
                    className="p-1 opacity-0 group-hover:opacity-100 hover:bg-red-900/50 rounded"
                    title="Delete (Del)"
                  >
                    <TrashIcon className="w-3 h-3 text-red-400" />
                  </button>
                </div>

                {/* Canvases */}
                {folder.isExpanded && (
                  <div className="ml-4 space-y-0.5">
                    {/* New Canvas Input */}
                    {addingCanvasToFolder === folder.id && (
                      <div className="px-2 py-1">
                        <input
                          ref={newCanvasInputRef}
                          type="text"
                          value={newCanvasName}
                          onChange={(e) => setNewCanvasName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleAddCanvas(folder.id);
                            if (e.key === 'Escape') {
                              setAddingCanvasToFolder(null);
                              setNewCanvasName('');
                            }
                          }}
                          placeholder="Canvas name..."
                          className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    )}

                    {folder.canvases.map((canvas) => (
                      <div
                        key={canvas.id}
                        className={`group flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer ${
                          activeCanvasId === canvas.id
                            ? 'bg-blue-600/20 text-blue-400'
                            : selectedCanvas === canvas.id
                            ? 'bg-slate-800 text-slate-300'
                            : 'hover:bg-slate-800 text-slate-400'
                        }`}
                        onClick={() => {
                          setActiveCanvas(canvas.id);
                          setSelectedCanvas(canvas.id);
                          setSelectedFolder(folder.id);
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setRenamingCanvas(canvas.id);
                          setRenameValue(canvas.name);
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setContextMenu({
                            type: 'canvas',
                            id: canvas.id,
                            folderId: folder.id,
                            x: e.clientX,
                            y: e.clientY,
                          });
                          setSelectedCanvas(canvas.id);
                          setSelectedFolder(folder.id);
                        }}
                      >
                        <DocumentIcon className="w-4 h-4" />
                        
                        {renamingCanvas === canvas.id ? (
                          <input
                            ref={renameInputRef}
                            type="text"
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onKeyDown={(e) => {
                              e.stopPropagation();
                              if (e.key === 'Enter') handleRenameCanvas(folder.id, canvas.id);
                              if (e.key === 'Escape') {
                                setRenamingCanvas(null);
                                setRenameValue('');
                              }
                            }}
                            onBlur={() => {
                              if (renameValue.trim()) handleRenameCanvas(folder.id, canvas.id);
                              else {
                                setRenamingCanvas(null);
                                setRenameValue('');
                              }
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="flex-1 px-1 py-0 bg-slate-700 border border-blue-500 rounded text-sm text-white focus:outline-none"
                          />
                        ) : (
                          <span className="flex-1 text-sm truncate">{canvas.name}</span>
                        )}
                        
                        <span className="text-xs opacity-60">
                          {canvas.nodes.length}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm(`Delete canvas "${canvas.name}"?`)) {
                              deleteCanvas(folder.id, canvas.id);
                            }
                          }}
                          className="p-1 opacity-0 group-hover:opacity-100 hover:bg-red-900/50 rounded"
                          title="Delete (Del)"
                        >
                          <TrashIcon className="w-3 h-3 text-red-400" />
                        </button>
                      </div>
                    ))}

                    {folder.canvases.length === 0 && addingCanvasToFolder !== folder.id && (
                      <div className="px-2 py-2 text-xs text-slate-500 italic">
                        No canvases
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
            })}
          </div>
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="fixed z-50 bg-slate-800 border border-slate-700 rounded-lg shadow-xl py-1 min-w-[160px]"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.type === 'folder' ? (
            <>
              <button
                onClick={() => {
                  setAddingCanvasToFolder(contextMenu.id);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
              >
                <PlusIcon className="w-4 h-4" />
                New Canvas
              </button>
              <button
                onClick={() => {
                  const folder = folders.find(f => f.id === contextMenu.id);
                  if (folder) {
                    setRenamingFolder(contextMenu.id);
                    setRenameValue(folder.name);
                  }
                  setContextMenu(null);
                }}
                className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
              >
                <PencilIcon className="w-4 h-4" />
                Rename
              </button>
              <div className="h-px bg-slate-700 my-1" />
              <button
                onClick={() => {
                  const folder = folders.find(f => f.id === contextMenu.id);
                  if (folder && confirm(`Delete folder "${folder.name}"?`)) {
                    deleteFolder(contextMenu.id);
                  }
                  setContextMenu(null);
                }}
                className="w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-slate-700 flex items-center gap-2"
              >
                <TrashIcon className="w-4 h-4" />
                Delete
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  const folder = folders.find(f => f.id === contextMenu.folderId);
                  const canvas = folder?.canvases.find(c => c.id === contextMenu.id);
                  if (canvas) {
                    setRenamingCanvas(contextMenu.id);
                    setRenameValue(canvas.name);
                  }
                  setContextMenu(null);
                }}
                className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
              >
                <PencilIcon className="w-4 h-4" />
                Rename
              </button>
              <div className="h-px bg-slate-700 my-1" />
              <button
                onClick={() => {
                  const folder = folders.find(f => f.id === contextMenu.folderId);
                  const canvas = folder?.canvases.find(c => c.id === contextMenu.id);
                  if (canvas && confirm(`Delete canvas "${canvas.name}"?`)) {
                    deleteCanvas(contextMenu.folderId!, contextMenu.id);
                  }
                  setContextMenu(null);
                }}
                className="w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-slate-700 flex items-center gap-2"
              >
                <TrashIcon className="w-4 h-4" />
                Delete
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default Sidebar;
