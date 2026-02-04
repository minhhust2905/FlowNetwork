// ============================================
// MVP DATA MODEL - Simplified
// ============================================

export interface NodeData {
  id: string;
  type: 'file' | 'folder' | 'url' | 'application' | 'command' | 'text';
  label: string;
  thumbnail?: string; // base64 image data or icon identifier
  data: {
    path?: string;
    url?: string;
    command?: string;
    workingDir?: string;
    description?: string;
    color?: string;
    size?: number;
    favicon?: string;
    metadata?: {
      title?: string;
      description?: string;
      image?: string;
    };
    // Text node specific properties (Canva-style)
    fontSize?: number;
    fontWeight?: 'normal' | 'bold';
    textAlign?: 'left' | 'center' | 'right';
    backgroundColor?: string;
    width?: number;
  };
  position: { x: number; y: number };
}

export interface TextOverlayData {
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
}

export interface ImageOverlayData {
  id: string;
  src: string; // base64 or file path
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity?: number;
}

export interface Canvas {
  id: string;
  name: string;
  nodes: NodeData[];
  edges: any[];
  textOverlays?: TextOverlayData[];
  imageOverlays?: ImageOverlayData[];
  viewport?: {
    x: number;
    y: number;
    zoom: number;
  };
}

export interface Folder {
  id: string;
  name: string;
  isExpanded: boolean;
  canvases: Canvas[];
}

export interface FlowState {
  // Data
  folders: Folder[];
  activeCanvasId: string | null;
  
  // Actions - Folders
  addFolder: (name: string) => void;
  renameFolder: (id: string, name: string) => void;
  deleteFolder: (id: string) => void;
  toggleFolder: (id: string) => void;
  
  // Actions - Canvases
  addCanvas: (folderId: string, name: string) => void;
  renameCanvas: (folderId: string, canvasId: string, name: string) => void;
  deleteCanvas: (folderId: string, canvasId: string) => void;
  setActiveCanvas: (canvasId: string | null) => void;
  
  // Actions - Nodes (on active canvas)
  addNode: (node: NodeData) => void;
  updateNode: (id: string, data: Partial<NodeData>) => void;
  deleteNode: (id: string) => void;
  
  // Actions - Edges
  addEdge: (edge: any) => void;
  removeEdge: (id: string) => void;
  
  // Actions - Text Overlays
  addTextOverlay: (textOverlay: TextOverlayData) => void;
  updateTextOverlay: (id: string, data: Partial<TextOverlayData>) => void;
  deleteTextOverlay: (id: string) => void;
  
  // Actions - Image Overlays
  addImageOverlay: (imageOverlay: ImageOverlayData) => void;
  updateImageOverlay: (id: string, data: Partial<ImageOverlayData>) => void;
  deleteImageOverlay: (id: string) => void;
  
  // Getters
  getActiveCanvas: () => Canvas | null;
  
  // Actions - Execution
  executeNode: (node: NodeData) => Promise<void>;
}

export interface ElectronAPI {
  executeNode: (nodeData: any) => Promise<{ success: boolean; message: string; error?: string }>;
  showOpenDialog: (options: any) => Promise<any>;
  showSaveDialog: (options: any) => Promise<any>;
  readFile: (filePath: string, encoding?: 'utf-8' | 'base64') => Promise<{ success: boolean; content?: string; message?: string }>;
  writeFile: (filePath: string, content: string) => Promise<{ success: boolean; message: string }>;
  getAppDataPath: () => Promise<string>;
  getFileIcon: (path: string, size?: 'small' | 'normal' | 'large') => Promise<string | null>;
  getAppIcon: (exePath: string) => Promise<string | null>;
  getFileThumbnail: (path: string, size?: number) => Promise<string | null>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
