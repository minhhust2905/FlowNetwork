import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { FlowState, NodeData, Folder, Canvas, TextOverlayData, ImageOverlayData } from '../types';

// Helper to generate unique IDs
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

export const useFlowStore = create<FlowState>()(
  persist(
    (set, get) => ({
      // Data
      folders: [],
      activeCanvasId: null,

      // Actions - Folders
      addFolder: (name: string) => {
        const newFolder: Folder = {
          id: generateId(),
          name,
          isExpanded: true,
          canvases: [],
        };
        set((state) => ({
          folders: [...state.folders, newFolder],
        }));
      },

      renameFolder: (id: string, name: string) => {
        set((state) => ({
          folders: state.folders.map((f) =>
            f.id === id ? { ...f, name } : f
          ),
        }));
      },

      deleteFolder: (id: string) => {
        set((state) => {
          const folder = state.folders.find((f) => f.id === id);
          const canvasIds = folder?.canvases.map((c) => c.id) || [];
          return {
            folders: state.folders.filter((f) => f.id !== id),
            activeCanvasId: canvasIds.includes(state.activeCanvasId || '')
              ? null
              : state.activeCanvasId,
          };
        });
      },

      toggleFolder: (id: string) => {
        set((state) => ({
          folders: state.folders.map((f) =>
            f.id === id ? { ...f, isExpanded: !f.isExpanded } : f
          ),
        }));
      },

      // Actions - Canvases
      addCanvas: (folderId: string, name: string) => {
        const newCanvas: Canvas = {
          id: generateId(),
          name,
          nodes: [],
          edges: [],
        };
        set((state) => ({
          folders: state.folders.map((f) =>
            f.id === folderId
              ? { ...f, canvases: [...f.canvases, newCanvas], isExpanded: true }
              : f
          ),
          activeCanvasId: newCanvas.id,
        }));
      },

      renameCanvas: (folderId: string, canvasId: string, name: string) => {
        set((state) => ({
          folders: state.folders.map((f) =>
            f.id === folderId
              ? {
                  ...f,
                  canvases: f.canvases.map((c) =>
                    c.id === canvasId ? { ...c, name } : c
                  ),
                }
              : f
          ),
        }));
      },

      deleteCanvas: (folderId: string, canvasId: string) => {
        set((state) => ({
          folders: state.folders.map((f) =>
            f.id === folderId
              ? { ...f, canvases: f.canvases.filter((c) => c.id !== canvasId) }
              : f
          ),
          activeCanvasId:
            state.activeCanvasId === canvasId ? null : state.activeCanvasId,
        }));
      },

      setActiveCanvas: (canvasId: string | null) => {
        set({ activeCanvasId: canvasId });
      },

      // Actions - Nodes
      addNode: (node: NodeData) => {
        const { activeCanvasId, folders } = get();
        if (!activeCanvasId) return;

        set({
          folders: folders.map((f) => ({
            ...f,
            canvases: f.canvases.map((c) =>
              c.id === activeCanvasId
                ? { ...c, nodes: [...c.nodes, node] }
                : c
            ),
          })),
        });
      },

      updateNode: (id: string, data: Partial<NodeData>) => {
        const { activeCanvasId, folders } = get();
        if (!activeCanvasId) return;

        set({
          folders: folders.map((f) => ({
            ...f,
            canvases: f.canvases.map((c) =>
              c.id === activeCanvasId
                ? {
                    ...c,
                    nodes: c.nodes.map((n) =>
                      n.id === id ? { ...n, ...data } : n
                    ),
                  }
                : c
            ),
          })),
        });
      },

      deleteNode: (id: string) => {
        const { activeCanvasId, folders } = get();
        if (!activeCanvasId) return;

        set({
          folders: folders.map((f) => ({
            ...f,
            canvases: f.canvases.map((c) =>
              c.id === activeCanvasId
                ? {
                    ...c,
                    nodes: c.nodes.filter((n) => n.id !== id),
                    edges: c.edges.filter(
                      (e) => e.source !== id && e.target !== id
                    ),
                  }
                : c
            ),
          })),
        });
      },

      // Actions - Edges
      addEdge: (edge: any) => {
        const { activeCanvasId, folders } = get();
        if (!activeCanvasId) return;

        set({
          folders: folders.map((f) => ({
            ...f,
            canvases: f.canvases.map((c) =>
              c.id === activeCanvasId
                ? { ...c, edges: [...c.edges, edge] }
                : c
            ),
          })),
        });
      },

      removeEdge: (id: string) => {
        const { activeCanvasId, folders } = get();
        if (!activeCanvasId) return;

        set({
          folders: folders.map((f) => ({
            ...f,
            canvases: f.canvases.map((c) =>
              c.id === activeCanvasId
                ? { ...c, edges: c.edges.filter((e) => e.id !== id) }
                : c
            ),
          })),
        });
      },

      // Actions - Text Overlays
      addTextOverlay: (textOverlay: TextOverlayData) => {
        const { activeCanvasId, folders } = get();
        if (!activeCanvasId) return;

        set({
          folders: folders.map((f) => ({
            ...f,
            canvases: f.canvases.map((c) =>
              c.id === activeCanvasId
                ? { ...c, textOverlays: [...(c.textOverlays || []), textOverlay] }
                : c
            ),
          })),
        });
      },

      updateTextOverlay: (id: string, data: Partial<TextOverlayData>) => {
        const { activeCanvasId, folders } = get();
        if (!activeCanvasId) return;

        set({
          folders: folders.map((f) => ({
            ...f,
            canvases: f.canvases.map((c) =>
              c.id === activeCanvasId
                ? {
                    ...c,
                    textOverlays: (c.textOverlays || []).map((t) =>
                      t.id === id ? { ...t, ...data } : t
                    ),
                  }
                : c
            ),
          })),
        });
      },

      deleteTextOverlay: (id: string) => {
        const { activeCanvasId, folders } = get();
        if (!activeCanvasId) return;

        set({
          folders: folders.map((f) => ({
            ...f,
            canvases: f.canvases.map((c) =>
              c.id === activeCanvasId
                ? { ...c, textOverlays: (c.textOverlays || []).filter((t) => t.id !== id) }
                : c
            ),
          })),
        });
      },

      // Image overlay actions
      addImageOverlay: (imageOverlay: ImageOverlayData) => {
        const { activeCanvasId, folders } = get();
        if (!activeCanvasId) return;

        set({
          folders: folders.map((f) => ({
            ...f,
            canvases: f.canvases.map((c) =>
              c.id === activeCanvasId
                ? { ...c, imageOverlays: [...(c.imageOverlays || []), imageOverlay] }
                : c
            ),
          })),
        });
      },

      updateImageOverlay: (id: string, data: Partial<ImageOverlayData>) => {
        const { activeCanvasId, folders } = get();
        if (!activeCanvasId) return;

        set({
          folders: folders.map((f) => ({
            ...f,
            canvases: f.canvases.map((c) =>
              c.id === activeCanvasId
                ? {
                    ...c,
                    imageOverlays: (c.imageOverlays || []).map((img) =>
                      img.id === id ? { ...img, ...data } : img
                    ),
                  }
                : c
            ),
          })),
        });
      },

      deleteImageOverlay: (id: string) => {
        const { activeCanvasId, folders } = get();
        if (!activeCanvasId) return;

        set({
          folders: folders.map((f) => ({
            ...f,
            canvases: f.canvases.map((c) =>
              c.id === activeCanvasId
                ? { ...c, imageOverlays: (c.imageOverlays || []).filter((img) => img.id !== id) }
                : c
            ),
          })),
        });
      },

      // Getters
      getActiveCanvas: () => {
        const { activeCanvasId, folders } = get();
        if (!activeCanvasId) return null;

        for (const folder of folders) {
          const canvas = folder.canvases.find((c) => c.id === activeCanvasId);
          if (canvas) return canvas;
        }
        return null;
      },

      // Actions - Execution
      executeNode: async (node: NodeData) => {
        try {
          if (!window.electronAPI) {
            const url = node.data.url || node.data.path;
            if (url && (url.startsWith('http') || url.startsWith('https'))) {
              window.open(url, '_blank');
              return;
            }
            throw new Error('Electron API không khả dụng');
          }

          const result = await window.electronAPI.executeNode({
            type: node.type,
            data: node.data,
          });

          if (!result.success) {
            throw new Error(result.message);
          }
        } catch (error: any) {
          throw error;
        }
      },
    }),
    {
      name: 'flownetwork-storage-v2',
      partialize: (state) => ({
        folders: state.folders,
        activeCanvasId: state.activeCanvasId,
      }),
    }
  )
);

