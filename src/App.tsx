// Lấy thumbnail YouTube nếu là link YouTube
function getYoutubeThumbnail(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt && yt[1]) {
    return `https://img.youtube.com/vi/${yt[1]}/hqdefault.jpg`;
  }
  return null;
}

// Lấy og:image từ một trang web (bằng fetch, chỉ dùng cho link http/https)
async function fetchOgImage(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { method: 'GET', mode: 'cors' });
    const html = await res.text();
    const og = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"'>]+)["']/i);
    if (og && og[1]) return og[1];
  } catch {}
  return null;
}
// Tự động gắn giao thức cho URL nếu thiếu (ví dụ: 127.0.0.1:3000 => http://127.0.0.1:3000)
function normalizeUrl(url: string): string {
  let u = url.trim();
  // Nếu đã có protocol thì giữ nguyên
  if (/^[a-zA-Z][\w+.-]*:/.test(u)) return u;
  // Nếu là www.* thì thêm http://
  if (/^www\./i.test(u)) return 'http://' + u;
  // Nếu là IP:port hoặc localhost:port
  if (/^(localhost|\d{1,3}(?:\.\d{1,3}){3}|\[?[a-fA-F0-9:]+\]?)(:\d+)?(\/.*)?$/.test(u)) return 'http://' + u;
  return u;
}
import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  Connection,
  NodeChange,
  EdgeChange,
  applyNodeChanges,
  applyEdgeChanges,
  MarkerType,
  ConnectionLineType,
  useReactFlow,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useFlowStore } from './store/flowStore';
import { useToast } from './components/Toast';
import CustomNode from './components/CustomNode';
import DotNode from './components/DotNode';
import TextNode from './components/TextNode';
import TextOverlay from './components/TextOverlay';
import ImageOverlay from './components/ImageOverlay';
import { TextOverlayData, ImageOverlayData } from './types';
import NodeEditor from './components/NodeEditor';
import QuickAddMenu from './components/QuickAddMenu';
import Sidebar from './components/Sidebar';
import SearchBar from './components/SearchBar';
import InputDialog from './components/InputDialog';
import { getFileIcon } from './utils/getFileIcon';
import { loadImageThumbnail } from './utils/loadImageThumbnail';
import {
  PlusIcon,
  PlayIcon,
  ArrowDownTrayIcon,
  RectangleGroupIcon,
  ShareIcon,
  PencilIcon,
  TrashIcon,
  XMarkIcon,
  Squares2X2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowUturnLeftIcon,
  ArrowUturnRightIcon,
} from '@heroicons/react/24/outline';
import { FolderIcon, DocumentIcon } from '@heroicons/react/24/outline';

const nodeTypes = {
  custom: CustomNode,
  dot: DotNode,
  text: TextNode,
};

// Helper component to focus on node using useReactFlow
const FocusNodeHelper: React.FC<{ nodeId: string | null; onFocused: () => void }> = ({ nodeId, onFocused }) => {
  const { setCenter, getNode } = useReactFlow();

  useEffect(() => {
    if (nodeId) {
      const node = getNode(nodeId);
      if (node) {
        // Center and zoom to node
        setCenter(node.position.x, node.position.y, { zoom: 1.5, duration: 800 });
        onFocused();
      }
    }
  }, [nodeId, getNode, setCenter, onFocused]);

  return null;
};

const App: React.FC = () => {
  const {
    folders,
    activeCanvasId,
    getActiveCanvas,
    addEdge: storeAddEdge,
    executeNode,
    setActiveCanvas,
    addFolder,
    renameFolder,
    deleteFolder,
    addCanvas,
    renameCanvas,
    deleteCanvas,
    addTextOverlay,
    updateTextOverlay,
    deleteTextOverlay,
    addImageOverlay,
    updateImageOverlay,
    deleteImageOverlay,
  } = useFlowStore();

  const { addToast } = useToast();
  const [showEditor, setShowEditor] = useState(false);
  const [editingNode, setEditingNode] = useState<any>(null);
  // Persist viewMode to localStorage
  const [viewMode, setViewMode] = useState<'canvas' | 'network'>(() => {
    const saved = localStorage.getItem('viewMode');
    return saved === 'network' ? 'network' : 'canvas';
  });
  const [reactFlowNodes, setReactFlowNodes] = useState<any[]>([]);
  const [reactFlowEdges, setReactFlowEdges] = useState<any[]>([]);
  const [networkNodes, setNetworkNodes] = useState<any[]>([]);
  const [networkEdges, setNetworkEdges] = useState<any[]>([]);
  const [isExecuting, setIsExecuting] = useState(false);
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; nodeId: string } | null>(null);
  const [lastMousePosition, setLastMousePosition] = useState({ x: 0, y: 0 });
  const [quickAddMenu, setQuickAddMenu] = useState<{ x: number; y: number; canvasPos: { x: number; y: number } } | null>(null);
  const [edgeContextMenu, setEdgeContextMenu] = useState<{ x: number; y: number; edgeId: string } | null>(null);
  const [networkContextMenu, setNetworkContextMenu] = useState<{ x: number; y: number; nodeId: string; type: 'folder' | 'canvas'; folderId?: string } | null>(null);
  const clickTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [forceUpdate, setForceUpdate] = useState(0);
  const [currentViewport, setCurrentViewport] = useState<{ x: number; y: number; zoom: number }>({ x: 0, y: 0, zoom: 1 });
  const [networkViewport, setNetworkViewport] = useState<{ x: number; y: number; zoom: number }>({ x: 0, y: 0, zoom: 1 });
  const [focusNodeId, setFocusNodeId] = useState<string | null>(null);
  
  // Text and Image overlay systems - get from active canvas
  const activeCanvas = getActiveCanvas();
  const textElements = useMemo(() => activeCanvas?.textOverlays || [], [activeCanvas?.textOverlays]);
  const imageElements = useMemo(() => activeCanvas?.imageOverlays || [], [activeCanvas?.imageOverlays]);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  
  // Navigation history for back/forward functionality
  const [navigationHistory, setNavigationHistory] = useState<string[]>([]);
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState(-1);
  const isNavigatingRef = useRef(false); // Track if navigation is from back/forward
  
  // Input dialog state for replacing prompt()
  const [inputDialog, setInputDialog] = useState<{
    isOpen: boolean;
    title: string;
    placeholder?: string;
    defaultValue?: string;
    onConfirm: (value: string) => void;
  }>({ isOpen: false, title: '', onConfirm: () => {} });

  // Global undo/redo system
  const [globalHistory, setGlobalHistory] = useState<Array<{
    canvasId: string;
    nodes: any[];
    edges: any[];
    timestamp: number;
    action?: string;
  }>>([]);
  const [globalHistoryIndex, setGlobalHistoryIndex] = useState(-1);
  const isRedoingRef = useRef(false);

  // Save current state to history
  const saveToGlobalHistory = useCallback((action: string = 'change') => {
    if (isRedoingRef.current || !activeCanvasId) return;
    
    const canvas = getActiveCanvas();
    if (!canvas) return;

    setGlobalHistory(prev => {
      const newHistory = prev.slice(0, globalHistoryIndex + 1);
      const newState = {
        canvasId: activeCanvasId,
        nodes: JSON.parse(JSON.stringify(canvas.nodes)),
        edges: JSON.parse(JSON.stringify(canvas.edges)),
        timestamp: Date.now(),
        action
      };
      
      // Don't save if identical to previous state
      const lastState = newHistory[newHistory.length - 1];
      if (lastState && 
          JSON.stringify(lastState.nodes) === JSON.stringify(newState.nodes) &&
          JSON.stringify(lastState.edges) === JSON.stringify(newState.edges)) {
        return prev;
      }
      
      const updatedHistory = [...newHistory, newState].slice(-50); // Keep last 50 states
      setGlobalHistoryIndex(updatedHistory.length - 1);
      return updatedHistory;
    });
  }, [activeCanvasId, getActiveCanvas, globalHistoryIndex]);

  // Global undo function
  const globalUndo = useCallback(() => {
    if (globalHistoryIndex <= 0 || !activeCanvasId) return;
    
    const canvas = getActiveCanvas();
    if (!canvas) return;

    isRedoingRef.current = true;
    const previousState = globalHistory[globalHistoryIndex - 1];
    
    if (previousState && previousState.canvasId === activeCanvasId) {
      canvas.nodes = JSON.parse(JSON.stringify(previousState.nodes));
      canvas.edges = JSON.parse(JSON.stringify(previousState.edges));
      
      setGlobalHistoryIndex(globalHistoryIndex - 1);
      setForceUpdate(prev => prev + 1);
      addToast({ type: 'info', title: 'Undo', message: previousState.action || 'Previous action' });
    }
    
    setTimeout(() => { isRedoingRef.current = false; }, 100);
  }, [globalHistoryIndex, activeCanvasId, globalHistory, getActiveCanvas, addToast]);

  // Global redo function
  const globalRedo = useCallback(() => {
    if (globalHistoryIndex >= globalHistory.length - 1 || !activeCanvasId) return;
    
    const canvas = getActiveCanvas();
    if (!canvas) return;

    isRedoingRef.current = true;
    const nextState = globalHistory[globalHistoryIndex + 1];
    
    if (nextState && nextState.canvasId === activeCanvasId) {
      canvas.nodes = JSON.parse(JSON.stringify(nextState.nodes));
      canvas.edges = JSON.parse(JSON.stringify(nextState.edges));
      
      setGlobalHistoryIndex(globalHistoryIndex + 1);
      setForceUpdate(prev => prev + 1);
      addToast({ type: 'info', title: 'Redo', message: nextState.action || 'Next action' });
    }
    
    setTimeout(() => { isRedoingRef.current = false; }, 100);
  }, [globalHistoryIndex, globalHistory, activeCanvasId, getActiveCanvas, addToast]);

  // Initialize history when canvas changes
  useEffect(() => {
    if (activeCanvasId && !isNavigatingRef.current) {
      saveToGlobalHistory('canvas opened');
    }
  }, [activeCanvasId]);

  // Apply dark mode (always dark for MVP)
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  // Save viewMode to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('viewMode', viewMode);
  }, [viewMode]);

  // Navigation functions
  const addToNavigationHistory = useCallback((canvasId: string) => {
    // Don't add if navigating via back/forward
    if (isNavigatingRef.current) {
      isNavigatingRef.current = false;
      return;
    }
    
    setNavigationHistory(prev => {
      setCurrentHistoryIndex(currentIdx => {
        // Remove any items after current index (when navigating from middle of history)
        const newHistory = prev.slice(0, currentIdx + 1);
        
        // Don't add if it's the same as current canvas
        if (newHistory[newHistory.length - 1] === canvasId) {
          return currentIdx;
        }
        
        return newHistory.length; // New index will be at end
      });
      
      // Remove any items after current index
      const newHistory = prev.slice(0, currentHistoryIndex + 1);
      
      // Don't add if it's the same as last item
      if (newHistory[newHistory.length - 1] === canvasId) {
        return newHistory;
      }
      
      // Add new canvas and limit history to 50 items
      return [...newHistory, canvasId].slice(-50);
    });
  }, [currentHistoryIndex]);

  const canGoBack = currentHistoryIndex > 0;
  const canGoForward = currentHistoryIndex < navigationHistory.length - 1;

  const goBack = useCallback(() => {
    if (!canGoBack) return;
    
    const newIndex = currentHistoryIndex - 1;
    const canvasId = navigationHistory[newIndex];
    
    // Check if canvas still exists
    const canvasExists = folders.some(f => f.canvases.some(c => c.id === canvasId));
    if (canvasExists) {
      isNavigatingRef.current = true;
      setCurrentHistoryIndex(newIndex);
      setActiveCanvas(canvasId);
      if (viewMode === 'network') {
        setViewMode('canvas');
      }
    } else {
      // Remove invalid canvas from history and try again
      setNavigationHistory(prev => {
        const filtered = prev.filter(id => id !== canvasId);
        setCurrentHistoryIndex(Math.max(0, newIndex - 1));
        return filtered;
      });
    }
  }, [canGoBack, currentHistoryIndex, navigationHistory, folders, setActiveCanvas, viewMode, setViewMode]);

  const goForward = useCallback(() => {
    if (!canGoForward) return;
    
    const newIndex = currentHistoryIndex + 1;
    const canvasId = navigationHistory[newIndex];
    
    // Check if canvas still exists
    const canvasExists = folders.some(f => f.canvases.some(c => c.id === canvasId));
    if (canvasExists) {
      isNavigatingRef.current = true;
      setCurrentHistoryIndex(newIndex);
      setActiveCanvas(canvasId);
      if (viewMode === 'network') {
        setViewMode('canvas');
      }
    } else {
      // Remove invalid canvas from history
      setNavigationHistory(prev => {
        const filtered = prev.filter(id => id !== canvasId);
        setCurrentHistoryIndex(Math.min(currentHistoryIndex, filtered.length - 1));
        return filtered;
      });
    }
  }, [canGoForward, currentHistoryIndex, navigationHistory, folders, setActiveCanvas, viewMode, setViewMode]);

  // handleSave - defined early to be used in keyboard shortcuts
  const handleSave = useCallback(async () => {
    const flowData = {
      version: '2.0',
      folders,
      activeCanvasId,
      savedAt: new Date().toISOString(),
    };

    if (window.electronAPI) {
      const result = await window.electronAPI.showSaveDialog({
        defaultPath: `flownetwork-${Date.now()}.json`,
        filters: [{ name: 'Flow Files', extensions: ['json'] }],
      });

      if (!result.canceled && result.filePath) {
        const writeResult = await window.electronAPI.writeFile(
          result.filePath,
          JSON.stringify(flowData, null, 2)
        );
        if (writeResult.success) {
          addToast({ type: 'success', title: 'Saved', message: result.filePath });
        } else {
          addToast({ type: 'error', title: 'Error', message: writeResult.message });
        }
      }
    } else {
      const blob = new Blob([JSON.stringify(flowData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `flownetwork-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      addToast({ type: 'success', title: 'Downloaded', message: 'flow.json' });
    }
  }, [folders, activeCanvasId, addToast]);

  // Add current canvas to history when canvas changes (not from back/forward)
  useEffect(() => {
    if (activeCanvasId) {
      addToNavigationHistory(activeCanvasId);
    }
  }, [activeCanvasId]); // Only depend on activeCanvasId, addToNavigationHistory handles the logic

  // Delete selected folders/canvases in network view
  useEffect(() => {
    const handleDelete = (e: KeyboardEvent) => {
      if (viewMode === 'network' && e.key === 'Delete' && selectedNodeIds.length > 0) {
        // Confirm if multiple
        if (selectedNodeIds.length > 1 && !confirm(`Delete ${selectedNodeIds.length} items?`)) return;
        let deleted = 0;
        selectedNodeIds.forEach(id => {
          const folder = folders.find(f => f.id === id);
          if (folder) {
            deleteFolder(folder.id);
            deleted++;
            return;
          }
          const parent = folders.find(f => f.canvases.some(c => c.id === id));
          if (parent) {
            deleteCanvas(parent.id, id);
            deleted++;
          }
        });
        setSelectedNodeIds([]);
        if (deleted > 0) addToast({ type: 'success', title: 'Deleted', message: `${deleted} item(s)` });
      }
    };
    window.addEventListener('keydown', handleDelete);
    return () => window.removeEventListener('keydown', handleDelete);
  }, [viewMode, selectedNodeIds, folders, deleteFolder, deleteCanvas, addToast]);

  // Intelligence Paste for Creative Text and Images
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      // Only handle paste when in canvas view and canvas is active and not typing in input
      if (viewMode !== 'canvas' || !activeCanvasId || document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) {
        return;
      }

      // Check for images first
      const items = e.clipboardData?.items;
      if (items) {
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (item.type.indexOf('image') !== -1) {
            const file = item.getAsFile();
            if (file) {
              const reader = new FileReader();
              reader.onload = (event) => {
                const src = event.target?.result as string;
                if (src) {
                  // Get canvas position from viewport
                  const canvas = document.querySelector('.react-flow');
                  let position = { x: 400, y: 300 };
                  if (canvas) {
                    const rect = canvas.getBoundingClientRect();
                    position = {
                      x: (lastMousePosition.x || rect.width / 2) / (currentViewport.zoom || 1) - (currentViewport.x || 0) / (currentViewport.zoom || 1),
                      y: (lastMousePosition.y || rect.height / 2) / (currentViewport.zoom || 1) - (currentViewport.y || 0) / (currentViewport.zoom || 1),
                    };
                  }
                  const newImageElement: ImageOverlayData = {
                    id: `image-${Date.now()}`,
                    src: src,
                    x: position.x,
                    y: position.y,
                    width: 300, // Default size
                    height: 200,
                    rotation: 0,
                    opacity: 1,
                  };
                  addImageOverlay(newImageElement);
                  setTimeout(() => {
                    setSelectedImageId(newImageElement.id);
                  }, 50);
                  addToast({ type: 'success', title: 'Image Added', message: 'Image pasted as overlay!' });
                }
              };
              reader.readAsDataURL(file);
              return; // Exit early for image paste
            }
          }
        }
      }

      // If no image, handle text paste
      const text = e.clipboardData?.getData('text');
      if (!text || text.length === 0) return;

      // Get canvas position from viewport
      const canvas = document.querySelector('.react-flow');
      let position = { x: 400, y: 300 };
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        position = {
          x: (lastMousePosition.x || rect.width / 2) / (currentViewport.zoom || 1) - (currentViewport.x || 0) / (currentViewport.zoom || 1),
          y: (lastMousePosition.y || rect.height / 2) / (currentViewport.zoom || 1) - (currentViewport.y || 0) / (currentViewport.zoom || 1),
        };
      }



      // === Expanded smart type detection (with edge case support) ===
      // 1. Custom protocol URL (e.g., roblox://, steam://, vscode://, etc.)
      const customProtocolRegex = /^[a-zA-Z][\w+\-.]*:\/\//;
      const urlRegex = /^(https?:\/\/|ftp:\/\/|file:\/\/|mailto:|www\.)[\w\-]+.*$/i;
      const winPathRegex = /^[a-zA-Z]:\\|^\\\\/;
      // Chỉ nhận file không đuôi mở rộng nếu là tên đặc biệt (không nhận từ tiếng Anh)
      const specialNoExtFiles = ['hosts','Dockerfile','.bashrc','.zshrc','.gitignore','.env','Makefile','CMakeLists.txt','README','LICENSE'];
      const exeRegex = /\.(exe|bat|cmd|app)$/i;
      // Edge case regexes
      const uncPathRegex = /^\\\\[^\\]+\\[^\\]+/;
      const wslPathRegex = /^\\wsl[\.$]/i;
      // Nhận diện biến môi trường và shell: là path, không phải URL
      const specialFolderRegex = /^(%[A-Z_]+%|shell:|::\{[\w-]+\})/i;
      const dataUrlRegex = /^(data|blob):/;
      const magnetRegex = /^magnet:\?/;
      const relPathRegex = /^([.]{1,2}[\\\/]|[.][\\\/])/;
      // Nhận diện địa chỉ IP (IPv4/IPv6), localhost:port, www.*, hoặc IP:port
      const ipRegex = /^(localhost|\d{1,3}(?:\.\d{1,3}){3}|\[?[a-fA-F0-9:]+\]?)(:\d+)?(\/.*)?$/;

      // Remove quotes for path detection
      let rawText = text.trim();
      if ((rawText.startsWith('"') && rawText.endsWith('"')) || (rawText.startsWith("'") && rawText.endsWith("'"))) {
        rawText = rawText.slice(1, -1);
      }

      // 1. URL or custom protocol (http, https, ftp, file, mailto, www..., roblox://, steam://, etc.)
      // 1. Data/Blob/Magnet URLs
      if (dataUrlRegex.test(rawText) || magnetRegex.test(rawText)) {
        const node = {
          id: `url-${Date.now()}`,
          type: 'url' as const,
          position,
          label: rawText,
          data: {
            type: 'url' as const,
            url: rawText,
            description: '',
            color: '#f472b6', // pink for data/blob/magnet
            favicon: undefined,
          },
        };
        const active = getActiveCanvas();
        if (active) {
          active.nodes.push(node);
          setForceUpdate(prev => prev + 1);
          addToast({ type: 'success', title: 'Special URL Node Added', message: rawText });
        }
        return;
      }

      // 2. Custom protocol, IP, localhost:port, www.*, hoặc normal URLs
      if (
        customProtocolRegex.test(rawText) ||
        urlRegex.test(rawText) ||
        ipRegex.test(rawText)
      ) {
        (async () => {
          const normUrl = normalizeUrl(rawText);
          let thumbnail: string | undefined = undefined;
          const lower = normUrl.toLowerCase();
          // 1. Nếu là link ảnh trực tiếp
          if (/(\.png|\.jpe?g|\.gif|\.bmp|\.webp|\.svg)(\?.*)?$/i.test(lower)) {
            if (typeof loadImageThumbnail === 'function') {
              try {
                const imgThumb = await loadImageThumbnail(normUrl);
                if (typeof imgThumb === 'string' && imgThumb.length > 0) {
                  thumbnail = imgThumb;
                } else {
                  thumbnail = normUrl;
                }
              } catch { thumbnail = normUrl; }
            } else {
              thumbnail = normUrl;
            }
          }
          // 2. Nếu là YouTube
          if (!thumbnail) {
            const ytThumb = getYoutubeThumbnail(normUrl);
            if (ytThumb) thumbnail = ytThumb;
          }
          // 3. Nếu là web, thử lấy og:image
          if (!thumbnail && /^https?:\/\//.test(normUrl)) {
            const og = await fetchOgImage(normUrl);
            if (og) thumbnail = og;
          }
          // 4. Nếu vẫn chưa có, thử lấy app icon (nếu electronAPI)
          if (!thumbnail && window.electronAPI && window.electronAPI.getAppIcon) {
            try {
              const appIcon = await window.electronAPI.getAppIcon(normUrl);
              if (appIcon) thumbnail = appIcon;
            } catch {}
          }
          // 5. Fallback: type
          if (!thumbnail) thumbnail = 'url';

          const node = {
            id: `url-${Date.now()}`,
            type: 'url' as const,
            position,
            label: normUrl,
            thumbnail,
            data: {
              type: 'url' as const,
              url: normUrl,
              description: '',
              color: '#38bdf8',
              favicon: undefined,
            },
          };
          const active = getActiveCanvas();
          if (active) {
            active.nodes.push(node);
            setForceUpdate(prev => prev + 1);
            addToast({ type: 'success', title: 'URL Node Added', message: normUrl });
          }
        })();
        return;
      }

      // 3. File/Folder/Application/Shortcut path, UNC/WSL/Windows/Relative/Unix/Win paths, specialFolder, hoặc file không đuôi mở rộng đặc biệt
      if (
        uncPathRegex.test(rawText) ||
        wslPathRegex.test(rawText) ||
        winPathRegex.test(rawText) ||
        relPathRegex.test(rawText) ||
        specialFolderRegex.test(rawText) ||
        (specialNoExtFiles.includes(rawText.split(/[\\/]/).pop() || '') || (rawText.startsWith('.') && rawText.length > 1 && !rawText.includes(' ')))
      ) {
        (async () => {
          let type: 'file' | 'folder' | 'application' = 'file';
          let color = '#a3e635';
          let label = rawText.split(/[\\/]/).pop() || rawText;
          const lower = rawText.toLowerCase();
          if (exeRegex.test(lower)) {
            type = 'application';
            color = '#f87171';
          } else if (!/\.[a-z0-9]+$/i.test(lower)) {
            if (specialNoExtFiles.includes(label) || label.startsWith('.')) {
              type = 'file';
              color = '#a3e635';
            } else {
              type = 'folder';
              color = '#38bdf8';
            }
          } else if (lower.endsWith('.lnk')) {
            type = 'application';
            color = '#f87171';
          } else if (uncPathRegex.test(rawText)) {
            type = 'folder';
            color = '#38bdf8';
          } else if (wslPathRegex.test(rawText)) {
            type = 'file';
            color = '#34d399';
          }

          // Lấy thumbnail thực tế ưu tiên như NodeEditor
          let thumbnail: string = '';
          try {
            if (type === 'application' && window.electronAPI) {
              // Lấy app icon thực tế
              const appIcon = await window.electronAPI.getAppIcon(rawText);
              if (appIcon) thumbnail = appIcon;
            } else if (type === 'file' && window.electronAPI) {
              // Lấy file thumbnail thực tế
              const fileThumb = await window.electronAPI.getFileThumbnail(rawText, 256);
              if (fileThumb) thumbnail = fileThumb;
            }
          } catch {}
          // Nếu là ảnh, thử lấy thumbnail ảnh thực tế (ưu tiên hơn icon)
          const isImage = /\.(png|jpe?g|gif|bmp|webp|svg)$/i.test(lower);
          if (isImage && typeof loadImageThumbnail === 'function') {
            try {
              const imgThumb = await loadImageThumbnail(rawText);
              if (typeof imgThumb === 'string' && imgThumb.length > 0) {
                thumbnail = imgThumb;
              }
            } catch {}
          }
          // Nếu vẫn chưa có thumbnail, fallback về getFileIcon
          if (!thumbnail && typeof getFileIcon === 'function') {
            try {
              const icon = await getFileIcon(rawText, type);
              if (typeof icon === 'string') thumbnail = icon;
            } catch {}
          }
          if (!thumbnail) thumbnail = type;

          const node = {
            id: `${type}-${Date.now()}`,
            type: type,
            position,
            label,
            thumbnail,
            data: {
              type: type,
              path: rawText,
              description: '',
              color,
              size: 40,
              metadata: {},
            },
          };
          const active = getActiveCanvas();
          if (active) {
            active.nodes.push(node);
            setForceUpdate(prev => prev + 1);
            addToast({ type: 'success', title: `${type.charAt(0).toUpperCase() + type.slice(1)} Node Added`, message: rawText });
          }
        })();
        return;
      }

      // 3. Default: Text overlay
      const isBold = text === text.toUpperCase() && text.length > 3;
      const isHeading = text.length < 50 && !text.includes('\n');
      const newTextElement: TextOverlayData = {
        id: `text-${Date.now()}`,
        text: text,
        x: position.x,
        y: position.y,
        fontSize: isHeading ? 28 : 18,
        fontWeight: isBold ? 'bold' : 'normal',
        rotation: 0,
        width: Math.min(Math.max(text.length * 10, 200), 400),
        height: Math.max(text.split('\n').length * (isHeading ? 35 : 25), 60),
      };
      addTextOverlay(newTextElement);
      setTimeout(() => {
        setSelectedTextId(newTextElement.id);
      }, 50);
      addToast({ type: 'success', title: 'Text Added', message: 'Text added as overlay - Click to edit!' });
    };

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [viewMode, activeCanvasId, lastMousePosition, currentViewport, addToast, addTextOverlay, addImageOverlay]);

  // Text overlay management functions
  const handleUpdateTextElement = (id: string, updates: Partial<TextOverlayData>) => {
    updateTextOverlay(id, updates);
  };

  const handleDeleteTextElement = (id: string) => {
    deleteTextOverlay(id);
    if (selectedTextId === id) {
      setSelectedTextId(null);
    }
  };

  // Image overlay management functions
  const handleUpdateImageElement = (id: string, updates: Partial<ImageOverlayData>) => {
    updateImageOverlay(id, updates);
  };

  const handleDeleteImageElement = (id: string) => {
    deleteImageOverlay(id);
    if (selectedImageId === id) {
      setSelectedImageId(null);
    }
  };

  // Click canvas to deselect text and image
  const handleCanvasClick = () => {
    setSelectedTextId(null);
    setSelectedImageId(null);
    setSelectedNodeIds([]);
  };

  // Track mouse position
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Get canvas container
      const canvas = document.querySelector('.react-flow');
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const pos = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        };
        setLastMousePosition(pos);
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  // Mouse back/forward button navigation
  useEffect(() => {
    const handleMouseButton = (e: MouseEvent) => {
      // Mouse button 3 = back, button 4 = forward
      if (e.button === 3) {
        e.preventDefault();
        goBack();
      } else if (e.button === 4) {
        e.preventDefault();
        goForward();
      }
    };

    // Handle auxclick for side buttons (more reliable for mouse side buttons)
    const handleAuxClick = (e: MouseEvent) => {
      if (e.button === 3) {
        e.preventDefault();
        goBack();
      } else if (e.button === 4) {
        e.preventDefault();
        goForward();
      }
    };

    document.addEventListener('mousedown', handleMouseButton);
    document.addEventListener('auxclick', handleAuxClick);
    
    return () => {
      document.removeEventListener('mousedown', handleMouseButton);
      document.removeEventListener('auxclick', handleAuxClick);
    };
  }, [goBack, goForward]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        if (activeCanvasId) {
          setEditingNode(null);
          setShowEditor(true);
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
      
      // Delete selected nodes
      if (e.key === 'Delete' && selectedNodeIds.length > 0) {
        e.preventDefault();
        const canvas = getActiveCanvas();
        if (canvas) {
          const nodesToDelete = canvas.nodes.filter(n => selectedNodeIds.includes(n.id));
          if (nodesToDelete.length > 0) {
            // Only confirm for multiple nodes
            if (nodesToDelete.length > 1) {
              if (!confirm(`Delete ${nodesToDelete.length} nodes?`)) {
                return;
              }
            }
            selectedNodeIds.forEach(id => {
              const nodeIndex = canvas.nodes.findIndex(n => n.id === id);
              if (nodeIndex > -1) canvas.nodes.splice(nodeIndex, 1);
            });
            setSelectedNodeIds([]);
            setForceUpdate(prev => prev + 1); // Force re-render
            saveToGlobalHistory(`deleted ${nodesToDelete.length} node(s)`);
            addToast({ type: 'success', title: 'Deleted', message: `${nodesToDelete.length} node(s)` });
          }
        }
      }

      // Edit selected node (E key)
      if (e.key === 'e' || e.key === 'E') {
        if (selectedNodeIds.length === 1) {
          e.preventDefault();
          const canvas = getActiveCanvas();
          const node = canvas?.nodes.find(n => n.id === selectedNodeIds[0]);
          if (node) {
            setEditingNode(node);
            setShowEditor(true);
          }
        }
      }

      // Execute selected node (Space key)
      if (e.key === ' ' && selectedNodeIds.length === 1) {
        e.preventDefault();
        const canvas = getActiveCanvas();
        const node = canvas?.nodes.find(n => n.id === selectedNodeIds[0]);
        if (node) handleExecuteNode(node);
      }

      // ESC - Close context menu and deselect
      if (e.key === 'Escape') {
        setContextMenu(null);
        setNetworkContextMenu(null);
        setQuickAddMenu(null);
        setEdgeContextMenu(null);
        setSelectedNodeIds([]);
      }

      // Ctrl+A - Select all nodes
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault();
        if (viewMode === 'canvas') {
          const canvas = getActiveCanvas();
          if (canvas) {
            setSelectedNodeIds(canvas.nodes.map(n => n.id));
          }
        } else {
          // Network view - select all folders and canvases
          const allIds = folders.flatMap(f => [f.id, ...f.canvases.map(c => c.id)]);
          setSelectedNodeIds(allIds);
        }
      }

      // Navigation shortcuts (Alt+Left/Right)
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        goBack();
      }
      if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        goForward();
      }

      // Global undo/redo shortcuts (Ctrl+Z/Ctrl+Y)
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        // Only use global undo if not in text/image editing mode
        if (!selectedTextId && !selectedImageId) {
          globalUndo();
        }
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        // Only use global redo if not in text/image editing mode
        if (!selectedTextId && !selectedImageId) {
          globalRedo();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activeCanvasId, folders, selectedNodeIds, getActiveCanvas, addToast, goBack, goForward, handleSave, selectedTextId, selectedImageId, globalUndo, globalRedo]);

  // Clear context menus when changing canvas or view mode
  useEffect(() => {
    setContextMenu(null);
    setNetworkContextMenu(null);
    setQuickAddMenu(null);
    setEdgeContextMenu(null);
  }, [activeCanvasId, viewMode]);

  // Sync ReactFlow nodes with active canvas (only on canvas/folder change)
  useEffect(() => {
    const canvas = getActiveCanvas();
    if (canvas) {
      const rfNodes = canvas.nodes.map((node) => {
        // Use TextNode for text type nodes
        if (node.type === 'text') {
          return {
            id: node.id,
            type: 'text', // Use TextNode component
            position: node.position,
            draggable: true,
            data: {
              label: node.label,
              description: node.data.description,
              color: node.data.color,
              fontSize: node.data.fontSize || 14,
              fontWeight: node.data.fontWeight || 'normal',
              textAlign: node.data.textAlign || 'left',
              backgroundColor: node.data.backgroundColor || 'transparent',
              width: node.data.width || 200,
              onLabelChange: (newLabel: string) => {
                node.label = newLabel;
                setReactFlowNodes(prev => 
                  prev.map(n => n.id === node.id ? { ...n, data: { ...n.data, label: newLabel } } : n)
                );
              },
              onDescriptionChange: (newDescription: string) => {
                node.data.description = newDescription;
                node.label = newDescription.slice(0, 50) + (newDescription.length > 50 ? '...' : '');
                setReactFlowNodes(prev => 
                  prev.map(n => n.id === node.id ? { ...n, data: { ...n.data, description: newDescription, label: node.label } } : n)
                );
              },
              onStyleChange: (style: any) => {
                // Update store
                if (style.fontSize !== undefined) node.data.fontSize = style.fontSize;
                if (style.fontWeight !== undefined) node.data.fontWeight = style.fontWeight;
                if (style.textAlign !== undefined) node.data.textAlign = style.textAlign;
                if (style.backgroundColor !== undefined) node.data.backgroundColor = style.backgroundColor;
                if (style.color !== undefined) node.data.color = style.color;
                if (style.width !== undefined) node.data.width = style.width;
                
                // Update ReactFlow nodes for immediate visual feedback
                setReactFlowNodes(prev => 
                  prev.map(n => n.id === node.id ? { 
                    ...n, 
                    data: { ...n.data, ...style } 
                  } : n)
                );
              },
            },
          };
        }
        
        // Default: use DotNode for other types
        return {
          id: node.id,
          type: 'dot',
          position: node.position,
          draggable: true,
          data: {
            label: node.label,
            type: node.type,
            thumbnail: node.thumbnail,
            description: node.data.description,
            color: node.data.color,
            size: node.data.size || 40,
            favicon: node.data.favicon,
            metadata: node.data.metadata,
            onExecute: () => handleExecuteNode(node),
            onEdit: () => {
              setEditingNode(node);
              setShowEditor(true);
            },
            onLabelChange: (newLabel: string) => {
              node.label = newLabel;
              setReactFlowNodes(prev => 
                prev.map(n => n.id === node.id ? { ...n, data: { ...n.data, label: newLabel } } : n)
              );
            },
          },
        };
      });
      setReactFlowNodes(rfNodes);
      setReactFlowEdges(canvas.edges);
      
      // Restore viewport if saved
      if (canvas.viewport) {
        setCurrentViewport(canvas.viewport);
      } else {
        setCurrentViewport({ x: 0, y: 0, zoom: 1 });
      }
    } else {
      setReactFlowNodes([]);
      setReactFlowEdges([]);
    }
  }, [activeCanvasId, folders, forceUpdate]);

  // Generate network visualization
  useEffect(() => {
    const nodes: any[] = [];
    const edges: any[] = [];
    
    let yOffset = 100;
    
    folders.forEach((folder) => {
      // Folder node
      nodes.push({
        id: folder.id,
        type: 'default',
        position: { x: 150, y: yOffset },
        data: {
          nodeType: 'folder',
          folderId: folder.id,
          label: (
            <div className="flex items-center gap-2">
              <FolderIcon className="w-5 h-5 text-yellow-500" />
              <span className="font-semibold text-base">{folder.name}</span>
              <span className="text-sm text-slate-400">({folder.canvases.length})</span>
            </div>
          ),
        },
        style: {
          background: activeCanvasId && folder.canvases.some(c => c.id === activeCanvasId) 
            ? '#1e40af' 
            : '#334155',
          color: '#fff',
          border: '3px solid #475569',
          borderRadius: '12px',
          padding: '16px 24px',
          minWidth: '250px',
        },
      });

      // Canvas nodes
      folder.canvases.forEach((canvas, canvasIndex) => {
        const canvasX = 500;
        const canvasY = yOffset + (canvasIndex * 120);
        
        nodes.push({
          id: canvas.id,
          type: 'default',
          position: { x: canvasX, y: canvasY },
          data: {
            nodeType: 'canvas',
            canvasId: canvas.id,
            folderId: folder.id,
            label: (
              <div className="flex items-center gap-2">
                <DocumentIcon className="w-5 h-5" />
                <span className="text-base">{canvas.name}</span>
                <span className="text-sm opacity-60">{canvas.nodes.length} nodes</span>
              </div>
            ),
          },
          style: {
            background: activeCanvasId === canvas.id ? '#2563eb' : '#475569',
            color: '#fff',
            border: activeCanvasId === canvas.id ? '3px solid #3b82f6' : '2px solid #64748b',
            borderRadius: '10px',
            padding: '14px 20px',
            cursor: 'pointer',
            minWidth: '220px',
          },
        });

        // Edge from folder to canvas
        edges.push({
          id: `${folder.id}-${canvas.id}`,
          source: folder.id,
          target: canvas.id,
          type: 'smoothstep',
          animated: activeCanvasId === canvas.id,
          style: {
            stroke: activeCanvasId === canvas.id ? '#3b82f6' : '#64748b',
            strokeWidth: activeCanvasId === canvas.id ? 3 : 2,
          },
        });
      });

      yOffset += Math.max(folder.canvases.length * 120, 150) + 80;
    });

    setNetworkNodes(nodes);
    setNetworkEdges(edges);
  }, [folders, activeCanvasId]);

  const handleExecuteNode = async (node: any) => {
    try {
      // Nếu là node url thì normalize trước khi gửi sang backend
      if (node.type === 'url' && node.data && node.data.url) {
        const normUrl = normalizeUrl(node.data.url);
        const newNode = { ...node, data: { ...node.data, url: normUrl } };
        await executeNode(newNode);
      } else {
        await executeNode(node);
      }
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message,
      });
    }
  };

  const handleExecuteFlow = async () => {
    const canvas = getActiveCanvas();
    if (!canvas || canvas.nodes.length === 0) {
      return;
    }

    setIsExecuting(true);

    for (const node of canvas.nodes) {
      try {
        await executeNode(node);
        await new Promise((r) => setTimeout(r, 500));
      } catch (error: any) {
        addToast({ type: 'error', title: `Error: ${node.label}`, message: error.message });
      }
    }

    setIsExecuting(false);
  };

  const onNodesChange = useCallback((changes: NodeChange[]) => {
    setReactFlowNodes((nds) => {
      const updated = applyNodeChanges(changes, nds);
      // Update selected nodes
      const selected = updated.filter(n => n.selected).map(n => n.id);
      setSelectedNodeIds(selected);

      // Persist positions to store when nodes are moved (supports multi-select drag)
      const canvas = getActiveCanvas();
      if (canvas) {
        changes.forEach((change) => {
          if (change.type === 'position' && 'id' in change && change.id) {
            const movedNode = updated.find((n) => n.id === change.id);
            if (movedNode) {
              const storeNode = canvas.nodes.find((sn: any) => sn.id === movedNode.id);
              if (storeNode) {
                storeNode.position = movedNode.position;
              }
            }
          }
        });
      }
      return updated;
    });
  }, []);

  // Save node position to store when drag ends
  const onNodeDragStop = useCallback((_: React.MouseEvent, node: any) => {
    const canvas = getActiveCanvas();
    if (canvas) {
      const storeNode = canvas.nodes.find(n => n.id === node.id);
      if (storeNode) {
        storeNode.position = node.position;
        saveToGlobalHistory('moved node');
      }
    }
  }, [getActiveCanvas, saveToGlobalHistory]);

  const onEdgesChange = useCallback((changes: EdgeChange[]) => {
    setReactFlowEdges((eds) => applyEdgeChanges(changes, eds));
  }, []);

  const onConnect = useCallback((connection: Connection) => {
    const newEdge: any = {
      ...connection,
      id: `edge-${Date.now()}`,
      type: 'default', // Smooth bezier curves like Obsidian
      animated: true, // Subtle flow animation
      style: {
        stroke: '#60a5fa', // Blue color like Obsidian
        strokeWidth: 2,
        opacity: 0.6,
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: '#60a5fa',
        width: 20,
        height: 20,
      },
    };
    setReactFlowEdges((eds) => addEdge(newEdge, eds));
    storeAddEdge(newEdge);
    saveToGlobalHistory('added edge');
  }, [storeAddEdge]);

  const onNetworkNodeClick = useCallback((event: React.MouseEvent, node: any) => {
    // If Shift is held, just add to selection (don't navigate)
    if (event.shiftKey) {
      setSelectedNodeIds((prev) => {
        const exists = prev.includes(node.id);
        return exists ? prev.filter((id) => id !== node.id) : [...prev, node.id];
      });
      return;
    }
    
    // Check if it's a canvas node
    const isCanvas = folders.some(f => 
      f.canvases.some(c => c.id === node.id)
    );
    if (isCanvas) {
      addToNavigationHistory(node.id);
      setActiveCanvas(node.id);
      setViewMode('canvas');
    }
  }, [folders, setActiveCanvas, addToNavigationHistory]);

  // Network context menu handler
  const onNetworkNodeContextMenu = useCallback((event: React.MouseEvent, node: any) => {
    event.preventDefault();
    console.log('Network node right-clicked:', node);
    console.log('Node data:', node.data);
    
    const nodeType = node.data?.nodeType;
    console.log('Node type detected:', nodeType);
    
    if (nodeType === 'folder') {
      console.log('Setting context menu for folder:', node.id);
      setNetworkContextMenu({
        x: event.clientX,
        y: event.clientY,
        nodeId: node.id,
        type: 'folder',
      });
    } else if (nodeType === 'canvas') {
      console.log('Setting context menu for canvas:', node.id, 'parent folder:', node.data.folderId);
      setNetworkContextMenu({
        x: event.clientX,
        y: event.clientY,
        nodeId: node.id,
        type: 'canvas',
        folderId: node.data.folderId,
      });
    } else if (nodeType === 'text' || nodeType === 'file' || nodeType === 'url' || nodeType === 'application' || nodeType === 'command') {
      // Canvas nodes - show normal context menu
      console.log('Canvas node type:', nodeType);
    } else {
      console.log('Unknown node type, not showing context menu');
    }
  }, []);

  // Network pane context menu - add new folder
  const onNetworkPaneContextMenu = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    setNetworkContextMenu({
      x: event.clientX,
      y: event.clientY,
      nodeId: '',
      type: 'folder', // Will be used to show "Add Folder" option
    });
  }, []);

  const onNodeClick = useCallback((event: React.MouseEvent, node: any) => {
    // Clear any pending single-click timer
    if (clickTimerRef.current) {
      clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
    }
    
    // Delay single-click action to detect if it's a double-click
    clickTimerRef.current = setTimeout(() => {
      // Click select (supports Shift to multi-select)
      setSelectedNodeIds((prev) => {
        if (event.shiftKey) {
          const exists = prev.includes(node.id);
          const next = exists ? prev.filter((id) => id !== node.id) : [...prev, node.id];
          return next;
        }
        return [node.id];
      });
      clickTimerRef.current = null;
    }, 250); // 250ms delay to detect double-click
  }, []);

  const onEdgeClick = useCallback(() => {
    // Clear node selection when edge is clicked
    setSelectedNodeIds([]);
  }, []);

  const onNodeDoubleClick = useCallback((event: React.MouseEvent, node: any) => {
    // Clear single-click timer to prevent it from firing
    if (clickTimerRef.current) {
      clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
    }
    
    // Double click - execute
    event.stopPropagation(); // Prevent triggering pane double-click
    const canvas = getActiveCanvas();
    const fullNode = canvas?.nodes.find(n => n.id === node.id);
    if (fullNode) {
      handleExecuteNode(fullNode);
    }
  }, [getActiveCanvas, handleExecuteNode]);

  const onNodeContextMenu = useCallback((event: React.MouseEvent, node: any) => {
    console.log('Node right-click detected!', node.id);
    event.preventDefault();
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      nodeId: node.id,
    });
  }, []);

  const onEdgeContextMenu = useCallback((event: React.MouseEvent, edge: any) => {
    event.preventDefault();
    setEdgeContextMenu({
      x: event.clientX,
      y: event.clientY,
      edgeId: edge.id,
    });
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNodeIds([]);
    setSelectedTextId(null); // Also deselect text
    setSelectedImageId(null); // Also deselect image
    setContextMenu(null);
    setEdgeContextMenu(null);
    setQuickAddMenu(null);
  }, []);

  // Right-click on canvas - show quick add menu (Obsidian style)
  const onPaneContextMenu = useCallback((event: React.MouseEvent) => {
    console.log('Canvas right-click detected!');
    if (!activeCanvasId) {
      console.log('No active canvas');
      return;
    }
    event.preventDefault();
    
    const canvas = document.querySelector('.react-flow');
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      console.log('Setting quick add menu at:', event.clientX, event.clientY);
      setQuickAddMenu({
        x: event.clientX,
        y: event.clientY,
        canvasPos: {
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        },
      });
    }
  }, [activeCanvasId]);

  // Handle quick add menu selection
  const handleQuickAdd = useCallback((type: 'file' | 'folder' | 'url' | 'application' | 'command' | 'text' | 'image') => {
    if (!quickAddMenu) return;
    
    if (type === 'text') {
      // Create text overlay directly
      const position = {
        x: (quickAddMenu.canvasPos.x) / (currentViewport.zoom || 1) - (currentViewport.x || 0) / (currentViewport.zoom || 1),
        y: (quickAddMenu.canvasPos.y) / (currentViewport.zoom || 1) - (currentViewport.y || 0) / (currentViewport.zoom || 1),
      };
        
        const newTextElement: TextOverlayData = {
          id: `text-${Date.now()}`,
          text: 'New Text',
          x: position.x,
          y: position.y,
          fontSize: 18,
          fontWeight: 'normal',
          rotation: 0,
          width: 200,
          height: 60,
        };
        
        addTextOverlay(newTextElement);
        
        // Select and enter edit mode
        setTimeout(() => {
          setSelectedTextId(newTextElement.id);
        }, 50);
      } else if (type === 'image') {
      // Open file picker for image
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (event) => {
        const file = (event.target as HTMLInputElement).files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (e) => {
            const src = e.target?.result as string;
            if (src) {
              const position = {
                x: (quickAddMenu.canvasPos.x) / (currentViewport.zoom || 1) - (currentViewport.x || 0) / (currentViewport.zoom || 1),
                y: (quickAddMenu.canvasPos.y) / (currentViewport.zoom || 1) - (currentViewport.y || 0) / (currentViewport.zoom || 1),
              };
              
              const newImageElement: ImageOverlayData = {
                id: `image-${Date.now()}`,
                src: src,
                x: position.x,
                y: position.y,
                width: 300,
                height: 200,
                rotation: 0,
                opacity: 1,
              };
              
              addImageOverlay(newImageElement);
              
              // Select the new image
              setTimeout(() => {
                setSelectedImageId(newImageElement.id);
              }, 50);
            }
          };
          reader.readAsDataURL(file);
        }
      };
      input.click();
      } else {
      // Handle other node types with editor
      setEditingNode({
        position: quickAddMenu.canvasPos,
        type: type,
        label: '',
      });
      setShowEditor(true);
    }
    setQuickAddMenu(null);
  }, [quickAddMenu, currentViewport, addTextOverlay, addImageOverlay]);

  // Native drop event listener (bypass React/ReactFlow)
  useEffect(() => {
    const canvasArea = document.querySelector('.flex-1.relative');
    if (!canvasArea) return;

    const handleNativeDrop = async (event: DragEvent) => {
      event.preventDefault();
      event.stopPropagation();

      if (!activeCanvasId) return;

      console.log('=== NATIVE DROP EVENT ===');
      console.log('dataTransfer.files:', event.dataTransfer?.files);
      console.log('dataTransfer.files.length:', event.dataTransfer?.files.length);

      const files = event.dataTransfer?.files;
      if (!files || files.length === 0) return;

      const position = {
        x: event.clientX - (canvasArea.getBoundingClientRect().left || 0),
        y: event.clientY - (canvasArea.getBoundingClientRect().top || 0),
      };

      const file = files[0];
      console.log('File dropped:', file);
      console.log('File details:', {
        name: file.name,
        type: file.type,
        size: file.size,
        path: (file as any).path
      });

      const path = (file as any).path || file.name;

      // Detect type
      let type: 'file' | 'folder' | 'application' = 'file';
      if (/\.(exe|app|bat|cmd)$/i.test(path)) {
        type = 'application';
      } else {
        // Folder detection: no extension after last slash
        const segments = path.split(/[\\/]/);
        const last = segments[segments.length - 1] || '';
        if (!/\.[a-zA-Z0-9]+$/.test(last)) {
          type = 'folder';
        }
      }

      // Get icon for the file
      let thumbnail: string = '';
      const icon = await getFileIcon(path, type);
      if (typeof icon === 'string') thumbnail = icon;
      else thumbnail = type;
      console.log('Icon type:', thumbnail);

      // If it's an image, try to load the actual image
      if (typeof loadImageThumbnail === 'function' && (file as any).path) {
        const extRaw = ((file as any).path as string).split('.').pop();
        const ext = extRaw ? extRaw.toLowerCase() : '';
        if (['png','jpg','jpeg','gif','bmp','webp','svg'].includes(ext)) {
          const imageThumbnail = await loadImageThumbnail((file as any).path);
          if (typeof imageThumbnail === 'string' && imageThumbnail.length > 0) {
            thumbnail = imageThumbnail;
          }
        }
      }

      setEditingNode({
        position,
        type,
        label: file.name,
        thumbnail,
        data: { path },
      });
      setShowEditor(true);
    };

    const handleNativeDragOver = (event: DragEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'copy';
      }
    };

    canvasArea.addEventListener('drop', handleNativeDrop as unknown as EventListener);
    canvasArea.addEventListener('dragover', handleNativeDragOver as unknown as EventListener);

    return () => {
      canvasArea.removeEventListener('drop', handleNativeDrop as unknown as EventListener);
      canvasArea.removeEventListener('dragover', handleNativeDragOver as unknown as EventListener);
    };
  }, [activeCanvasId, setEditingNode, setShowEditor]);





  const canvas = getActiveCanvas();

  return (
    <div className="w-full h-full flex bg-slate-950">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Minimal Toolbar */}
        <div className="h-12 bg-slate-900 border-b border-slate-700 flex items-center justify-between px-4">
          {/* Left: Navigation + Canvas Name */}
          <div className="flex items-center gap-2">
            {/* Back/Forward Navigation */}
            <div className="flex items-center">
              <button
                onClick={goBack}
                disabled={!canGoBack}
                className={`p-1.5 rounded-l-lg border-r border-slate-600 ${
                  canGoBack
                    ? 'hover:bg-slate-700 text-slate-300'
                    : 'text-slate-600 cursor-not-allowed'
                } bg-slate-800`}
                title="Go Back (Alt+←, Mouse Back)"
              >
                <ChevronLeftIcon className="w-4 h-4" />
              </button>
              <button
                onClick={goForward}
                disabled={!canGoForward}
                className={`p-1.5 rounded-r-lg ${
                  canGoForward
                    ? 'hover:bg-slate-700 text-slate-300'
                    : 'text-slate-600 cursor-not-allowed'
                } bg-slate-800`}
                title="Go Forward (Alt+→, Mouse Forward)"
              >
                <ChevronRightIcon className="w-4 h-4" />
              </button>
            </div>
            
            {/* Canvas Name */}
            <div className="text-sm text-slate-400 ml-2">
              {canvas ? canvas.name : 'Select a canvas'}
            </div>
          </div>

          {/* Center: Search Bar */}
          <SearchBar
            onResultClick={(_folderId, canvasId, nodeId) => {
              // Navigate to canvas
              addToNavigationHistory(canvasId);
              setActiveCanvas(canvasId);
              setViewMode('canvas');
              // Wait for canvas to load then focus on node
              setTimeout(() => {
                setSelectedNodeIds([nodeId]);
                setFocusNodeId(nodeId);
              }, 150);
            }}
          />

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-800 rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('canvas')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium transition-colors ${
                  viewMode === 'canvas'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Canvas View"
              >
                <RectangleGroupIcon className="w-4 h-4" />
                <span>Canvas</span>
              </button>
              <button
                onClick={() => setViewMode('network')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium transition-colors ${
                  viewMode === 'network'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Network View"
              >
                <ShareIcon className="w-4 h-4" />
                <span>Network</span>
              </button>
            </div>

            {/* Run Flow */}
            <button
              onClick={handleExecuteFlow}
              disabled={isExecuting || !canvas || canvas.nodes.length === 0}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium ${
                isExecuting || !canvas
                  ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                  : 'bg-green-600 hover:bg-green-700 text-white'
              }`}
              title="Run all nodes"
            >
              <PlayIcon className="w-4 h-4" />
              <span>{isExecuting ? 'Running...' : 'Run'}</span>
            </button>

            {/* Save */}
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white text-sm"
              title="Save (Ctrl+S)"
            >
              <ArrowDownTrayIcon className="w-4 h-4" />
              <span>Save</span>
            </button>

            {/* Add Node */}
            <button
              onClick={() => setShowEditor(true)}
              disabled={!activeCanvasId}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium ${
                !activeCanvasId
                  ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
              title="Add Node (Ctrl+N)"
            >
              <PlusIcon className="w-4 h-4" />
              <span>Add Node</span>
            </button>

            {/* Undo/Redo buttons for global operations */}
            {viewMode === 'canvas' && (
              <div className="flex items-center bg-slate-800 rounded-lg overflow-hidden">
                <button
                  onClick={globalUndo}
                  disabled={globalHistoryIndex <= 0}
                  className={`flex items-center gap-1 px-2 py-1.5 text-sm font-medium transition-colors ${
                    globalHistoryIndex > 0
                      ? 'text-slate-300 hover:text-white hover:bg-slate-700'
                      : 'text-slate-600 cursor-not-allowed'
                  }`}
                  title="Undo (Ctrl+Z)"
                >
                  <ArrowUturnLeftIcon className="w-4 h-4" />
                </button>
                <button
                  onClick={globalRedo}
                  disabled={globalHistoryIndex >= globalHistory.length - 1}
                  className={`flex items-center gap-1 px-2 py-1.5 text-sm font-medium transition-colors ${
                    globalHistoryIndex < globalHistory.length - 1
                      ? 'text-slate-300 hover:text-white hover:bg-slate-700'
                      : 'text-slate-600 cursor-not-allowed'
                  }`}
                  title="Redo (Ctrl+Y)"
                >
                  <ArrowUturnRightIcon className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Fix Folder Icons */}
            {canvas && canvas.nodes.some((n: any) => n.type === 'folder' && n.thumbnail !== 'folder') && (
              <button
                onClick={() => {
                  // Convert all folder nodes to use yellow folder icon
                  canvas.nodes.forEach((node: any) => {
                    if (node.type === 'folder' || 
                        (node.data?.path && !node.data.path.split(/[\\/]/).pop()?.includes('.'))) {
                      node.type = 'folder';
                      node.thumbnail = 'folder';
                    }
                  });
                  setForceUpdate(prev => prev + 1);
                  addToast({ type: 'success', title: 'Fixed', message: 'Folder icons updated' });
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-orange-600 hover:bg-orange-700 text-white"
                title="Fix folder icons to yellow"
              >
                <FolderIcon className="w-4 h-4" />
                <span>Fix Folders</span>
              </button>
            )}

            {/* Selection Toolbar - appears when items are selected */}
            {selectedNodeIds.length > 0 && (
              <div className="flex items-center gap-2 ml-4 px-3 py-1 bg-blue-600/20 border border-blue-500/30 rounded-lg">
                <div className="flex items-center gap-2 text-blue-400">
                  <Squares2X2Icon className="w-4 h-4" />
                  <span className="text-sm font-medium">{selectedNodeIds.length} selected</span>
                </div>
                <div className="w-px h-4 bg-slate-600" />
                {/* Execute selected (only for single node in canvas view) */}
                {viewMode === 'canvas' && selectedNodeIds.length === 1 && (
                  <button
                    onClick={() => {
                      const canvas = getActiveCanvas();
                      const node = canvas?.nodes.find(n => n.id === selectedNodeIds[0]);
                      if (node) handleExecuteNode(node);
                    }}
                    className="p-1.5 hover:bg-slate-700 rounded text-green-400 hover:text-green-300"
                    title="Execute (Space)"
                  >
                    <PlayIcon className="w-4 h-4" />
                  </button>
                )}
                {/* Edit selected (only for single node in canvas view) */}
                {viewMode === 'canvas' && selectedNodeIds.length === 1 && (
                  <button
                    onClick={() => {
                      const canvas = getActiveCanvas();
                      const node = canvas?.nodes.find(n => n.id === selectedNodeIds[0]);
                      if (node) {
                        setEditingNode(node);
                        setShowEditor(true);
                      }
                    }}
                    className="p-1.5 hover:bg-slate-700 rounded text-blue-400 hover:text-blue-300"
                    title="Edit (E)"
                  >
                    <PencilIcon className="w-4 h-4" />
                  </button>
                )}
                {/* Delete selected */}
                <button
                  onClick={() => {
                    if (viewMode === 'canvas') {
                      const canvas = getActiveCanvas();
                      if (canvas) {
                        const nodesToDelete = canvas.nodes.filter(n => selectedNodeIds.includes(n.id));
                        if (nodesToDelete.length > 0) {
                          selectedNodeIds.forEach(id => {
                            const nodeIndex = canvas.nodes.findIndex(n => n.id === id);
                            if (nodeIndex > -1) canvas.nodes.splice(nodeIndex, 1);
                          });
                          setSelectedNodeIds([]);
                          setForceUpdate(prev => prev + 1);
                          saveToGlobalHistory(`deleted ${nodesToDelete.length} node(s)`);
                          addToast({ type: 'success', title: 'Deleted', message: `${nodesToDelete.length} node(s)` });
                        }
                      }
                    } else {
                      // Network view delete
                      if (confirm(`Delete ${selectedNodeIds.length} item(s)?`)) {
                        let deleted = 0;
                        selectedNodeIds.forEach(id => {
                          const folder = folders.find(f => f.id === id);
                          if (folder) {
                            deleteFolder(folder.id);
                            deleted++;
                            return;
                          }
                          const parent = folders.find(f => f.canvases.some(c => c.id === id));
                          if (parent) {
                            deleteCanvas(parent.id, id);
                            deleted++;
                          }
                        });
                        setSelectedNodeIds([]);
                        if (deleted > 0) addToast({ type: 'success', title: 'Deleted', message: `${deleted} item(s)` });
                      }
                    }
                  }}
                  className="p-1.5 hover:bg-slate-700 rounded text-red-400 hover:text-red-300"
                  title="Delete (Del)"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
                {/* Deselect all */}
                <button
                  onClick={() => setSelectedNodeIds([])}
                  className="p-1.5 hover:bg-slate-700 rounded text-slate-400 hover:text-white"
                  title="Deselect (Esc)"
                >
                  <XMarkIcon className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Canvas Area */}
        <div className="flex-1 relative">
          {viewMode === 'network' ? (
            // Network View
            <ReactFlow
              nodes={networkNodes}
              edges={networkEdges}
              onNodesChange={(changes) => {
                setNetworkNodes((nds) => applyNodeChanges(changes, nds));
              }}
              onEdgesChange={(changes) => {
                setNetworkEdges((eds) => applyEdgeChanges(changes, eds));
              }}
              onNodeClick={onNetworkNodeClick}
              onNodeContextMenu={onNetworkNodeContextMenu}
              onPaneContextMenu={onNetworkPaneContextMenu}
              onPaneClick={() => setNetworkContextMenu(null)}
              selectionOnDrag
              multiSelectionKeyCode="Shift"
              onSelectionChange={(params) => {
                const ids = (params.nodes || []).map((n: any) => n.id);
                setSelectedNodeIds(ids);
              }}
              onMoveEnd={(_event, viewport) => {
                setNetworkViewport(viewport);
              }}
              defaultViewport={networkViewport}
              className="dark"
              proOptions={{ hideAttribution: true }}
            >
              <Background color="#475569" gap={20} />
              <Controls />
              <MiniMap
                className="bg-slate-800 border-slate-700"
                nodeColor={(node) => {
                  if (node.id === activeCanvasId) return '#2563eb';
                  if (folders.some(f => f.id === node.id)) return '#334155';
                  return '#475569';
                }}
              />
            </ReactFlow>
          ) : activeCanvasId && canvas ? (
            // Canvas View - Wrapper for ReactFlow + Text Overlay
            <div className="relative w-full h-full">
              <ReactFlow
                nodes={reactFlowNodes}
                edges={reactFlowEdges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onNodeClick={onNodeClick}
                onNodeDoubleClick={onNodeDoubleClick}
                onNodeContextMenu={onNodeContextMenu}
                onNodeDragStop={onNodeDragStop}
                onEdgeClick={onEdgeClick}
                onEdgeContextMenu={onEdgeContextMenu}
                onPaneClick={onPaneClick}
                onPaneContextMenu={onPaneContextMenu}
                // Enable lasso selection & multi-select
                selectionOnDrag
                multiSelectionKeyCode="Shift"
                onSelectionChange={(params) => {
                  const ids = (params.nodes || []).map((n: any) => n.id);
                  setSelectedNodeIds(ids);
                }}
                onMove={(_event, viewport) => {
                    // Update current viewport for real-time zoom/pan
                    setCurrentViewport(viewport);
                  }}
                  onMoveEnd={(_event, viewport) => {
                    // Save viewport when user moves/zooms
                    const canvas = getActiveCanvas();
                    if (canvas) {
                      canvas.viewport = viewport;
                    }
                    setCurrentViewport(viewport);
                  }}
                  defaultViewport={currentViewport}
                  nodeTypes={nodeTypes}
                  defaultEdgeOptions={{
                    type: 'default',
                    animated: true,
                    style: { 
                      stroke: '#60a5fa', 
                      strokeWidth: 2,
                      opacity: 0.6,
                    },
                    markerEnd: { 
                      type: MarkerType.ArrowClosed, 
                      color: '#60a5fa',
                      width: 20,
                      height: 20,
                    },
                  }}
                  connectionLineType={ConnectionLineType.Bezier}
                  connectionLineStyle={{ 
                    stroke: '#60a5fa', 
                    strokeWidth: 2,
                    opacity: 0.8,
                  }}
                  className="dark"
                >
                  <Background color="#475569" />
                  <Controls />
                  <MiniMap
                    nodeColor={(node) => {
                      // Use node's custom color or type color
                      if (node.data?.color) return node.data.color;
                      switch (node.data?.type) {
                        case 'file': return '#3b82f6';
                        case 'folder': return '#f59e0b';
                        case 'url': return '#22c55e';
                        case 'application': return '#a855f7';
                        case 'command': return '#ef4444';
                        case 'text': return '#8b5cf6';
                        default: return '#6b7280';
                      }
                    }}
                    nodeStrokeWidth={3}
                  />
                  {/* Focus helper */}
                  <FocusNodeHelper nodeId={focusNodeId} onFocused={() => setFocusNodeId(null)} />
              </ReactFlow>
              
              {/* Text Overlay Layer */}
              <div 
                className="absolute inset-0 pointer-events-none"
                style={{ 
                  transform: `translate(${currentViewport.x}px, ${currentViewport.y}px) scale(${currentViewport.zoom})`,
                  transformOrigin: '0 0',
                  width: '100%',
                  height: '100%'
                }}
                onClick={handleCanvasClick}
              >
                {textElements.map(textElement => (
                  <TextOverlay
                    key={textElement.id}
                    {...textElement}
                    selected={selectedTextId === textElement.id}
                    zoom={currentViewport.zoom}
                    onSelect={() => setSelectedTextId(textElement.id)}
                    onUpdate={(updates) => handleUpdateTextElement(textElement.id, updates)}
                    onDelete={() => handleDeleteTextElement(textElement.id)}
                  />
                ))}
                
                {/* Image overlays */}
                {imageElements.map(imageElement => (
                  <ImageOverlay
                    key={imageElement.id}
                    {...imageElement}
                    selected={selectedImageId === imageElement.id}
                    zoom={currentViewport.zoom}
                    onSelect={() => setSelectedImageId(imageElement.id)}
                    onUpdate={(updates) => handleUpdateImageElement(imageElement.id, updates)}
                    onDelete={() => handleDeleteImageElement(imageElement.id)}
                  />
                ))}
              </div>
            </div>
          ) : (
            // Empty State
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <h1 className="text-3xl font-bold text-white mb-2">
                  FlowNetwork2
                </h1>
                <p className="text-slate-400 mb-6">
                  {folders.length === 0
                    ? 'Create a folder to get started'
                    : 'Select a canvas from the sidebar'}
                </p>
                <div className="text-sm text-slate-500">
                  <p><kbd className="px-2 py-1 bg-slate-800 rounded">Ctrl+N</kbd> Add node</p>
                  <p className="mt-1"><kbd className="px-2 py-1 bg-slate-800 rounded">Ctrl+S</kbd> Save</p>
                </div>
              </div>
            </div>
          )}



          {/* Node count indicator */}
          {canvas && canvas.nodes.length > 0 && (
            <div className="absolute bottom-4 left-4 px-3 py-1.5 bg-slate-800/80 rounded-lg text-xs text-slate-400">
              {canvas.nodes.length} node{canvas.nodes.length !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="fixed z-50 bg-slate-800 border border-slate-700 rounded-lg shadow-xl py-1 min-w-[140px]"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              const canvas = getActiveCanvas();
              const node = canvas?.nodes.find(n => n.id === contextMenu.nodeId);
              if (node) {
                setEditingNode(node);
                setShowEditor(true);
              }
              setContextMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
          >
            <PencilIcon className="w-4 h-4" />
            Edit
          </button>
          <button
            onClick={() => {
              const canvas = getActiveCanvas();
              const node = canvas?.nodes.find(n => n.id === contextMenu.nodeId);
              if (node) handleExecuteNode(node);
              setContextMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
          >
            <PlayIcon className="w-4 h-4" />
            Execute
          </button>
          <div className="h-px bg-slate-700 my-1" />
          <button
            onClick={() => {
              const canvas = getActiveCanvas();
              const node = canvas?.nodes.find(n => n.id === contextMenu.nodeId);
              if (node && canvas) {
                const nodeIndex = canvas.nodes.findIndex(n => n.id === contextMenu.nodeId);
                if (nodeIndex > -1) {
                  canvas.nodes.splice(nodeIndex, 1);
                  setSelectedNodeIds([]);
                  setForceUpdate(prev => prev + 1); // Force re-render
                  saveToGlobalHistory(`deleted ${node.label}`);
                  addToast({ type: 'success', title: 'Deleted', message: node.label });
                }
              }
              setContextMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-slate-700 flex items-center gap-2"
          >
            <TrashIcon className="w-4 h-4" />
            Delete
          </button>
        </div>
      )}

      {/* Node Editor Modal */}
      {showEditor && (
        <NodeEditor 
          editingNode={editingNode}
          onClose={() => {
            setShowEditor(false);
            setEditingNode(null);
            // Force re-render to show updated node on canvas
            setForceUpdate(prev => prev + 1);
            // Save to history when editor closes (node was created/edited)
            if (editingNode && activeCanvasId) {
              saveToGlobalHistory(editingNode.id ? 'edited node' : 'created node');
            }
          }} 
        />
      )}

      {/* Quick Add Menu (Obsidian style) */}
      {quickAddMenu && (
        <QuickAddMenu
          position={{ x: quickAddMenu.x, y: quickAddMenu.y }}
          onSelect={handleQuickAdd}
          onClose={() => setQuickAddMenu(null)}
        />
      )}

      {/* Edge Context Menu */}
      {edgeContextMenu && (
        <div
          className="fixed z-50 bg-slate-800 border border-slate-700 rounded-lg shadow-xl py-1 min-w-[140px]"
          style={{ left: edgeContextMenu.x, top: edgeContextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              const canvas = getActiveCanvas();
              if (canvas) {
                const edgeIndex = canvas.edges.findIndex((e: any) => e.id === edgeContextMenu.edgeId);
                if (edgeIndex > -1) {
                  canvas.edges.splice(edgeIndex, 1);
                  setReactFlowEdges(prev => prev.filter(e => e.id !== edgeContextMenu.edgeId));
                  saveToGlobalHistory('deleted edge');
                  addToast({ type: 'success', title: 'Deleted', message: 'Connection removed' });
                }
              }
              setEdgeContextMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-slate-700 flex items-center gap-2"
          >
            <TrashIcon className="w-4 h-4" />
            Delete Edge
          </button>
        </div>
      )}

      {/* Network Context Menu */}
      {networkContextMenu && (
        <div
          className="fixed z-50 bg-slate-800 border border-slate-700 rounded-lg shadow-xl py-1 min-w-[160px]"
          style={{ left: networkContextMenu.x, top: networkContextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          {networkContextMenu.nodeId === '' ? (
            // Empty area - show "Add Folder"
            <button
              onClick={() => {
                setNetworkContextMenu(null);
                setInputDialog({
                  isOpen: true,
                  title: 'Create New Folder',
                  placeholder: 'Enter folder name...',
                  defaultValue: '',
                  onConfirm: (name) => {
                    if (folders.some(f => f.name.toLowerCase() === name.toLowerCase())) {
                      addToast({ type: 'error', title: 'Error', message: 'Folder name already exists' });
                    } else {
                      addFolder(name);
                      addToast({ type: 'success', title: 'Created', message: `Folder "${name}"` });
                    }
                  },
                });
              }}
              className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
            >
              <FolderIcon className="w-4 h-4" />
              Add Folder
            </button>
          ) : networkContextMenu.type === 'folder' ? (
            // Folder context menu
            <>
              <button
                onClick={() => {
                  const folder = folders.find(f => f.id === networkContextMenu.nodeId);
                  if (folder) {
                    setNetworkContextMenu(null);
                    setInputDialog({
                      isOpen: true,
                      title: 'Create New Canvas',
                      placeholder: 'Enter canvas name...',
                      defaultValue: '',
                      onConfirm: (name) => {
                        if (folder.canvases.some(c => c.name.toLowerCase() === name.toLowerCase())) {
                          addToast({ type: 'error', title: 'Error', message: 'Canvas name already exists in this folder' });
                        } else {
                          addCanvas(folder.id, name);
                          addToast({ type: 'success', title: 'Created', message: `Canvas "${name}"` });
                        }
                      },
                    });
                  }
                }}
                className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
              >
                <DocumentIcon className="w-4 h-4" />
                Add Canvas
              </button>
              <button
                onClick={() => {
                  const folder = folders.find(f => f.id === networkContextMenu.nodeId);
                  if (folder) {
                    setNetworkContextMenu(null);
                    setInputDialog({
                      isOpen: true,
                      title: 'Rename Folder',
                      placeholder: 'Enter new folder name...',
                      defaultValue: folder.name,
                      onConfirm: (newName) => {
                        if (newName !== folder.name) {
                          if (folders.some(f => f.id !== folder.id && f.name.toLowerCase() === newName.toLowerCase())) {
                            addToast({ type: 'error', title: 'Error', message: 'Folder name already exists' });
                          } else {
                            renameFolder(folder.id, newName);
                            addToast({ type: 'success', title: 'Renamed', message: `Folder → "${newName}"` });
                          }
                        }
                      },
                    });
                  }
                }}
                className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
              >
                <PencilIcon className="w-4 h-4" />
                Rename Folder
              </button>
              <div className="h-px bg-slate-700 my-1" />
              <button
                onClick={() => {
                  const folder = folders.find(f => f.id === networkContextMenu.nodeId);
                  if (folder) {
                    if (confirm(`Delete folder "${folder.name}"? This will also delete all canvases in this folder.`)) {
                      deleteFolder(folder.id);
                      addToast({ type: 'success', title: 'Deleted', message: `Folder "${folder.name}"` });
                    }
                  }
                  setNetworkContextMenu(null);
                }}
                className="w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-slate-700 flex items-center gap-2"
              >
                <TrashIcon className="w-4 h-4" />
                Delete Folder
              </button>
            </>
          ) : (
            // Canvas context menu
            <>
              <button
                onClick={() => {
                  addToNavigationHistory(networkContextMenu.nodeId);
                  setActiveCanvas(networkContextMenu.nodeId);
                  setViewMode('canvas');
                  setNetworkContextMenu(null);
                }}
                className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
              >
                <PlayIcon className="w-4 h-4" />
                Open Canvas
              </button>
              <button
                onClick={() => {
                  const folder = folders.find(f => f.id === networkContextMenu.folderId);
                  const canvas = folder?.canvases.find(c => c.id === networkContextMenu.nodeId);
                  if (folder && canvas) {
                    setNetworkContextMenu(null);
                    setInputDialog({
                      isOpen: true,
                      title: 'Rename Canvas',
                      placeholder: 'Enter new canvas name...',
                      defaultValue: canvas.name,
                      onConfirm: (newName) => {
                        if (newName !== canvas.name) {
                          if (folder.canvases.some(c => c.id !== canvas.id && c.name.toLowerCase() === newName.toLowerCase())) {
                            addToast({ type: 'error', title: 'Error', message: 'Canvas name already exists in this folder' });
                          } else {
                            renameCanvas(folder.id, canvas.id, newName);
                            addToast({ type: 'success', title: 'Renamed', message: `Canvas → "${newName}"` });
                          }
                        }
                      },
                    });
                  }
                }}
                className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
              >
                <PencilIcon className="w-4 h-4" />
                Rename Canvas
              </button>
              <div className="h-px bg-slate-700 my-1" />
              <button
                onClick={() => {
                  const folder = folders.find(f => f.id === networkContextMenu.folderId);
                  const canvas = folder?.canvases.find(c => c.id === networkContextMenu.nodeId);
                  if (folder && canvas) {
                    if (confirm(`Delete canvas "${canvas.name}"?`)) {
                      deleteCanvas(folder.id, canvas.id);
                      addToast({ type: 'success', title: 'Deleted', message: `Canvas "${canvas.name}"` });
                    }
                  }
                  setNetworkContextMenu(null);
                }}
                className="w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-slate-700 flex items-center gap-2"
              >
                <TrashIcon className="w-4 h-4" />
                Delete Canvas
              </button>
            </>
          )}
        </div>
      )}

      {/* Input Dialog */}
      <InputDialog
        isOpen={inputDialog.isOpen}
        title={inputDialog.title}
        placeholder={inputDialog.placeholder}
        defaultValue={inputDialog.defaultValue}
        onConfirm={(value) => {
          inputDialog.onConfirm(value);
          setInputDialog({ ...inputDialog, isOpen: false });
        }}
        onCancel={() => setInputDialog({ ...inputDialog, isOpen: false })}
      />
    </div>
  );
};

export default App;
