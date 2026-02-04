import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useFlowStore } from '../store/flowStore';
import { XMarkIcon, PhotoIcon } from '@heroicons/react/24/outline';
import { getFileIcon } from '../utils/getFileIcon';
import { loadImageThumbnail } from '../utils/loadImageThumbnail';

interface NodeEditorProps {
  editingNode?: any;
  onClose: () => void;
}

// Detect type and extract name from link/path
const detectLinkInfo = (text: string): { type: 'file' | 'folder' | 'url' | 'application' | 'command' | 'text'; name: string } => {
  text = text.trim();
  // Remove surrounding quotes if present
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) {
    text = text.slice(1, -1);
  }

  // 1. IP Address (with optional port/path)
  const ipRegex = /^(\d{1,3}\.){3}\d{1,3}(:\d+)?(\/.*)?$/;
  if (ipRegex.test(text)) {
    return { type: 'url', name: text };
  }

  // 2. Environment variable (Linux $VAR or Windows %VAR%)
  if (/^(\$[A-Za-z_][A-Za-z0-9_]*|%[A-Z_]+%)($|[\/\\])/.test(text)) {
    return { type: 'file', name: text };
  }

  // 3. shell:AppsFolder\... (Windows App execution alias)
  if (/^shell:appsfolder\\/i.test(text) || /^shell:appsfolder\//i.test(text)) {
    return { type: 'command', name: text };
  }

  // 4. URL detection (http, https, ftp, mailto, tel, file, www)
  if (/^(https?:\/\/|ftp:\/\/|mailto:|tel:|file:\/\/|www\.)/i.test(text)) {
    try {
      const url = new URL(text.startsWith('www.') ? 'http://' + text : text);
      const name = url.hostname.replace('www.', '') || text;
      return { type: 'url', name };
    } catch {
      return { type: 'url', name: text.slice(0, 30) };
    }
  }

  // 5. Magnet/data/blob URLs
  if (/^(magnet:\?|data:|blob:)/i.test(text)) {
    return { type: 'url', name: text.slice(0, 30) };
  }

  // 6. Deep links (spotify:, vscode:, steam:, ...), but not Windows drive (C:\)
  if (/^[a-z][a-z0-9+.-]*:/i.test(text) && !text.match(/^[A-Z]:\\/i)) {
    const protocol = text.split(':')[0];
    return { type: 'url', name: protocol.charAt(0).toUpperCase() + protocol.slice(1) + ' Link' };
  }

  // 7. UNC path (\\server\share)
  if (/^\\\\[^\\]+\\[^\\]+/.test(text)) {
    const fileName = text.split('\\').pop() || text;
    return { type: 'folder', name: fileName };
  }

  // 8. Windows path (C:\...)
  if (/^[A-Z]:\\/.test(text)) {
    const fileName = text.split('\\').pop() || text;
    // Known file names without extension
    const noExtFiles = ['hosts', 'Makefile', 'Dockerfile', 'LICENSE', 'README', 'AUTHORS', 'COPYING', 'NOTICE', 'CHANGELOG', 'CONTRIBUTING', 'Vagrantfile', 'Procfile', 'Rakefile', 'Gemfile', 'Pipfile', 'CMakeLists', 'build', 'run', 'start', 'stop', 'install', 'uninstall', 'setup', 'config', 'settings', 'bashrc', 'zshrc', 'profile', 'gitignore', 'npmrc', 'yarnrc'];
    const hasExtension = /\.[a-zA-Z0-9]+$/.test(fileName);
    if (!hasExtension && noExtFiles.includes(fileName)) {
      return { type: 'file', name: fileName };
    }
    if (!hasExtension) {
      return { type: 'folder', name: fileName };
    }
    return { type: 'file', name: fileName.replace(/\.[^.]+$/, '') };
  }

  // 9. WSL path (\\wsl$\...)
  if (/^\\\\wsl\$/.test(text)) {
    const fileName = text.split('\\').pop() || text;
    return { type: 'folder', name: fileName };
  }

  // 10. Unix path (/, ~/)
  if (/^(\/|~\/)/.test(text)) {
    const fileName = text.split('/').pop() || text;
    // Known file names without extension
    const noExtFiles = ['hosts', 'Makefile', 'Dockerfile', 'LICENSE', 'README', 'AUTHORS', 'COPYING', 'NOTICE', 'CHANGELOG', 'CONTRIBUTING', 'Vagrantfile', 'Procfile', 'Rakefile', 'Gemfile', 'Pipfile', 'CMakeLists', 'build', 'run', 'start', 'stop', 'install', 'uninstall', 'setup', 'config', 'settings', 'bashrc', 'zshrc', 'profile', 'gitignore', 'npmrc', 'yarnrc'];
    const hasExtension = /\.[a-zA-Z0-9]+$/.test(fileName);
    if (!hasExtension && noExtFiles.includes(fileName)) {
      return { type: 'file', name: fileName };
    }
    if (!hasExtension) {
      return { type: 'folder', name: fileName };
    }
    return { type: 'file', name: fileName.replace(/\.[^.]+$/, '') };
  }

  // 11. Relative path (./, ../)
  if (/^([.]{1,2}[\/\\]|[.][\/\\])/.test(text)) {
    const fileName = text.split(/[\/\\]/).pop() || text;
    const hasExtension = /\.[a-zA-Z0-9]+$/.test(fileName);
    if (hasExtension) {
      return { type: 'file', name: fileName.replace(/\.[^.]+$/, '') };
    }
    return { type: 'folder', name: fileName };
  }

  // 12. Fallback: command nếu có dấu cách, còn lại là text
  if (text.includes(' ')) {
    return { type: 'command', name: text.split(' ')[0] };
  }
  // 13. Fallback: text
  return { type: 'text', name: text };
};

const NodeEditor: React.FC<NodeEditorProps> = ({ editingNode, onClose }) => {
  const { addNode, updateNode, activeCanvasId } = useFlowStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    type: 'url' as 'file' | 'folder' | 'url' | 'application' | 'command' | 'text',
    label: '',
    path: '',
    url: '',
    command: '',
    workingDir: '',
    description: '',
    thumbnail: '', // base64 image or icon identifier
    // Text node specific properties
    fontSize: 14,
    fontWeight: 'normal' as 'normal' | 'bold',
    textAlign: 'left' as 'left' | 'center' | 'right',
    backgroundColor: 'transparent',
    textWidth: 200,
  });

  // Load existing node data when editing
  useEffect(() => {
    if (editingNode) {
      setFormData({
        type: editingNode.type || 'url',
        label: editingNode.label || '',
        path: editingNode.data?.path || '',
        url: editingNode.data?.url || '',
        command: editingNode.data?.command || '',
        workingDir: editingNode.data?.workingDir || '',
        description: editingNode.data?.description || '',
        thumbnail: editingNode.thumbnail || '',
        // Text node specific
        fontSize: editingNode.data?.fontSize || 14,
        fontWeight: editingNode.data?.fontWeight || 'normal',
        textAlign: editingNode.data?.textAlign || 'left',
        backgroundColor: editingNode.data?.backgroundColor || 'transparent',
        textWidth: editingNode.data?.width || 200,
      });
    }
  }, [editingNode]);

  // Auto-load thumbnail when NodeEditor opens with path/url but no thumbnail
  useEffect(() => {
    const autoLoadThumbnail = async () => {
      // Skip if already has thumbnail or no path/url
      if (formData.thumbnail && (formData.thumbnail.startsWith('data:') || formData.thumbnail.startsWith('http'))) {
        return;
      }
      
      const linkValue = formData.path || formData.url || formData.command;
      if (!linkValue) return;
      
      console.log('Auto-loading thumbnail for:', linkValue, 'Type:', formData.type);
      
      // Trigger thumbnail loading based on type
      if (formData.type === 'url' && formData.url && formData.url.match(/^https?:\/\//)) {
        try {
          const urlObj = new URL(formData.url);
          const domain = urlObj.hostname;
          const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
          console.log('Loading favicon:', faviconUrl);
          setFormData(prev => ({ ...prev, thumbnail: faviconUrl }));
        } catch (error) {
          console.error('Failed to load favicon:', error);
        }
      } else if (formData.type === 'file' && formData.path && window.electronAPI) {
        try {
          console.log('Loading file thumbnail via getFileThumbnail...');
          const thumbnail = await window.electronAPI.getFileThumbnail(formData.path, 256);
          console.log('Thumbnail result:', thumbnail ? `Success (${thumbnail.substring(0, 50)}...)` : 'Failed');
          if (thumbnail) {
            setFormData(prev => ({ ...prev, thumbnail }));
          }
        } catch (error) {
          console.error('Failed to load file thumbnail:', error);
        }
      } else if (formData.type === 'application' && formData.path && window.electronAPI) {
        try {
          console.log('Loading app icon via getAppIcon...');
          const appIcon = await window.electronAPI.getAppIcon(formData.path);
          console.log('App icon result:', appIcon ? 'Success' : 'Failed');
          if (appIcon) {
            setFormData(prev => ({ ...prev, thumbnail: appIcon }));
          }
        } catch (error) {
          console.error('Failed to load app icon:', error);
        }
      } else if (formData.type === 'folder' && formData.path) {
        // Always use our consistent yellow folder vector icon
        // Avoid Windows special-case icons (drives, libraries, etc.)
        console.log('Using consistent yellow folder icon');
        setFormData(prev => ({ ...prev, thumbnail: 'folder' }));
      }
    };
    
    autoLoadThumbnail();
  }, [formData.type, formData.path, formData.url]);

  // Handle link change with auto-detection (always detect type and name)
  const handleLinkChange = useCallback(async (value: string) => {
    const newFormData = { ...formData };
    if (value.trim()) {
      const detected = detectLinkInfo(value);
      newFormData.type = detected.type;
      newFormData.label = detected.name;
      // Auto-load thumbnails based on type
      if (!newFormData.thumbnail || !newFormData.thumbnail.startsWith('data:')) {
        if (detected.type === 'url' && value.match(/^https?:\/\//)) {
          try {
            const urlObj = new URL(value);
            const domain = urlObj.hostname;
            const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
            newFormData.thumbnail = faviconUrl;
          } catch (error) {
            console.error('Failed to load favicon:', error);
            if (typeof getFileIcon === 'function') {
              newFormData.thumbnail = await getFileIcon(value, detected.type);
            } else {
              newFormData.thumbnail = detected.type;
            }
          }
        } else if (detected.type === 'application' && window.electronAPI) {
          try {
            const appIcon = await window.electronAPI.getAppIcon(value);
            if (appIcon) {
              newFormData.thumbnail = appIcon;
            } else if (typeof getFileIcon === 'function') {
              newFormData.thumbnail = await getFileIcon(value, detected.type);
            } else {
              newFormData.thumbnail = detected.type;
            }
          } catch (error) {
            console.error('Failed to load app icon:', error);
            if (typeof getFileIcon === 'function') {
              newFormData.thumbnail = await getFileIcon(value, detected.type);
            } else {
              newFormData.thumbnail = detected.type;
            }
          }
        } else if (detected.type === 'file') {
          let iconType: string = '';
          if (typeof getFileIcon === 'function') {
            const icon = await getFileIcon(value, detected.type);
            if (typeof icon === 'string') iconType = icon;
          }
          if (!iconType) iconType = detected.type;
          if (window.electronAPI) {
            try {
              const fileThumbnail = await window.electronAPI.getFileThumbnail(value, 256);
              if (typeof fileThumbnail === 'string') {
                newFormData.thumbnail = fileThumbnail;
              } else {
                newFormData.thumbnail = iconType;
              }
            } catch (error) {
              console.error('Failed to load file thumbnail:', error);
              newFormData.thumbnail = iconType;
            }
          } else {
            // If it's an image file, load the actual image as fallback
            if (typeof iconType === 'string' && iconType.endsWith('.png') && typeof loadImageThumbnail === 'function') {
              const imageThumbnail = await loadImageThumbnail(value);
              if (typeof imageThumbnail === 'string') {
                newFormData.thumbnail = imageThumbnail;
              } else {
                newFormData.thumbnail = iconType;
              }
            } else {
              newFormData.thumbnail = iconType;
            }
          }
        } else if (detected.type === 'folder') {
          newFormData.thumbnail = 'folder';
        } else {
          if (typeof getFileIcon === 'function') {
            newFormData.thumbnail = await getFileIcon(value, detected.type);
          } else {
            newFormData.thumbnail = detected.type;
          }
        }
      }
      if (detected.type === 'file' || detected.type === 'folder') {
        newFormData.path = value;
        newFormData.url = '';
        newFormData.command = '';
      } else if (detected.type === 'url') {
        newFormData.url = value;
        newFormData.path = '';
        newFormData.command = '';
      } else {
        newFormData.command = value;
        newFormData.path = '';
        newFormData.url = '';
      }
    } else {
      newFormData.path = '';
      newFormData.url = '';
      newFormData.command = '';
    }
    setFormData(newFormData);
  }, [formData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCanvasId) return;

    // Build node data including text-specific properties
    const nodeData: any = {
      path: formData.path,
      url: formData.url,
      command: formData.command,
      workingDir: formData.workingDir,
      description: formData.description,
    };

    // Add text-specific properties if type is 'text'
    if (formData.type === 'text') {
      nodeData.fontSize = formData.fontSize;
      nodeData.fontWeight = formData.fontWeight;
      nodeData.textAlign = formData.textAlign;
      nodeData.backgroundColor = formData.backgroundColor;
      nodeData.width = formData.textWidth;
    }

    if (editingNode && editingNode.id) {
      // Update existing node using store action (persists to localStorage)
      updateNode(editingNode.id, {
        type: formData.type,
        label: formData.label,
        thumbnail: formData.thumbnail,
        data: nodeData,
      });
    } else {
      // Create new node
      const newNode = {
        id: `node-${Date.now()}`,
        type: formData.type,
        label: formData.label,
        thumbnail: formData.thumbnail,
        data: nodeData,
        position: editingNode?.position || {
          x: 400, // Default center position
          y: 300,
        },
      };
      addNode(newNode);
    }

    onClose();
  };

  const handleBrowse = async (type: 'file' | 'folder') => {
    if (!window.electronAPI) return;

    const result = await window.electronAPI.showOpenDialog({
      properties: [type === 'folder' ? 'openDirectory' : 'openFile'],
    });

    if (!result.canceled && result.filePaths.length > 0) {
      handleLinkChange(result.filePaths[0]);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check if it's an image
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    // Check file size (max 2MB for performance)
    if (file.size > 2 * 1024 * 1024) {
      alert('Image too large. Please select an image smaller than 2MB');
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setFormData({ ...formData, thumbnail: base64 });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveThumbnail = () => {
    setFormData({ ...formData, thumbnail: '' });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-slate-800 rounded-lg shadow-xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">
            {editingNode && editingNode.id ? 'Edit Node' : 'Add New Node'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-700 rounded"
          >
            <XMarkIcon className="w-6 h-6 text-slate-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Link Input - Universal field with auto-detection */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Link / Path / Command
            </label>
            <input
              type="text"
              value={formData.path || formData.url || formData.command}
              onChange={(e) => handleLinkChange(e.target.value)}
              className="w-full px-3 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white focus:border-blue-500 focus:outline-none"
              placeholder="Paste URL, file path, or command..."
              autoFocus
            />
            <p className="mt-1 text-xs text-slate-500">
              Type and name are automatically detected from the link
            </p>
          </div>

          {/* Type */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Type <span className="text-slate-500">{editingNode?.id ? '(auto-detected from link)' : '(auto-detected, editable)'}</span>
            </label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
              disabled={!!(editingNode?.id)} // Lock type when editing existing node
              className={`w-full px-3 py-2 border border-slate-600 rounded-lg text-white focus:border-blue-500 focus:outline-none ${
                editingNode?.id 
                  ? 'bg-slate-600 text-slate-400 cursor-not-allowed' // Disabled style
                  : 'bg-slate-700' // Normal style
              }`}
            >
              <option value="file">📄 File</option>
              <option value="folder">📁 Folder</option>
              <option value="url">🌐 URL / Deep Link</option>
              <option value="application">⚡ Application</option>
              <option value="command">💻 Command</option>
              <option value="text">📝 Text Note</option>
            </select>
            {editingNode?.id && (
              <p className="mt-1 text-xs text-amber-500">
                Type is locked for existing nodes. Change the link to update type automatically.
              </p>
            )}
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Name <span className="text-slate-500">(auto-detected, editable)</span>
            </label>
            <input
              type="text"
              value={formData.label}
              onChange={(e) => setFormData({ ...formData, label: e.target.value })}
              className="w-full px-3 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white focus:border-blue-500 focus:outline-none"
              placeholder="My Node"
              required
            />
          </div>

          {/* Browse button for file/folder */}
          {(formData.type === 'file' || formData.type === 'folder') && (
            <div>
              <button
                type="button"
                onClick={() => handleBrowse(formData.type as 'file' | 'folder')}
                className="w-full px-4 py-2 bg-slate-600 hover:bg-slate-500 text-white rounded-lg text-sm"
              >
                📁 Browse {formData.type === 'folder' ? 'Folder' : 'File'}...
              </button>
            </div>
          )}

          {/* Working Directory for command type */}
          {formData.type === 'command' && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Working Directory (optional)
              </label>
              <input
                type="text"
                value={formData.workingDir}
                onChange={(e) => setFormData({ ...formData, workingDir: e.target.value })}
                className="w-full px-3 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white focus:border-blue-500 focus:outline-none"
                placeholder="C:\Project"
              />
            </div>
          )}

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              {formData.type === 'text' ? 'Text Content' : 'Description (optional)'}
            </label>
            {formData.type === 'text' ? (
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white focus:border-blue-500 focus:outline-none resize-none"
                placeholder="Enter your text content here..."
                rows={4}
              />
            ) : (
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white focus:border-blue-500 focus:outline-none"
                placeholder="Brief description..."
              />
            )}
          </div>

          {/* Text Formatting Options (only for text type) */}
          {formData.type === 'text' && (
            <div className="space-y-3 p-3 bg-slate-700/50 rounded-lg border border-slate-600">
              <h4 className="text-sm font-medium text-slate-300">Text Formatting</h4>
              
              <div className="grid grid-cols-3 gap-3">
                {/* Font Size */}
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Size</label>
                  <select
                    value={formData.fontSize}
                    onChange={(e) => setFormData({ ...formData, fontSize: Number(e.target.value) })}
                    className="w-full px-2 py-1.5 border border-slate-600 rounded bg-slate-700 text-white text-sm focus:border-blue-500 focus:outline-none"
                  >
                    <option value={12}>Small (12px)</option>
                    <option value={14}>Normal (14px)</option>
                    <option value={16}>Medium (16px)</option>
                    <option value={20}>Large (20px)</option>
                    <option value={24}>XL (24px)</option>
                    <option value={32}>2XL (32px)</option>
                  </select>
                </div>

                {/* Font Weight */}
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Weight</label>
                  <select
                    value={formData.fontWeight}
                    onChange={(e) => setFormData({ ...formData, fontWeight: e.target.value as 'normal' | 'bold' })}
                    className="w-full px-2 py-1.5 border border-slate-600 rounded bg-slate-700 text-white text-sm focus:border-blue-500 focus:outline-none"
                  >
                    <option value="normal">Normal</option>
                    <option value="bold">Bold</option>
                  </select>
                </div>

                {/* Text Align */}
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Align</label>
                  <select
                    value={formData.textAlign}
                    onChange={(e) => setFormData({ ...formData, textAlign: e.target.value as 'left' | 'center' | 'right' })}
                    className="w-full px-2 py-1.5 border border-slate-600 rounded bg-slate-700 text-white text-sm focus:border-blue-500 focus:outline-none"
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Width */}
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Width (px)</label>
                  <input
                    type="number"
                    value={formData.textWidth}
                    onChange={(e) => setFormData({ ...formData, textWidth: Number(e.target.value) || 200 })}
                    min={100}
                    max={600}
                    className="w-full px-2 py-1.5 border border-slate-600 rounded bg-slate-700 text-white text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Background Color */}
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Background</label>
                  <select
                    value={formData.backgroundColor}
                    onChange={(e) => setFormData({ ...formData, backgroundColor: e.target.value })}
                    className="w-full px-2 py-1.5 border border-slate-600 rounded bg-slate-700 text-white text-sm focus:border-blue-500 focus:outline-none"
                  >
                    <option value="transparent">Transparent</option>
                    <option value="#1e293b">Dark (Slate 800)</option>
                    <option value="#334155">Gray (Slate 700)</option>
                    <option value="#1e3a8a">Blue</option>
                    <option value="#14532d">Green</option>
                    <option value="#7c2d12">Orange</option>
                    <option value="#581c87">Purple</option>
                    <option value="#7f1d1d">Red</option>
                    <option value="#fef3c7">Yellow (Light)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Thumbnail Upload */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Custom Thumbnail (optional)
            </label>
            <div className="flex gap-3 items-center">
              {formData.thumbnail && (
                <div className="relative w-16 h-16 border-2 border-slate-600 rounded-lg overflow-hidden bg-slate-700 flex items-center justify-center">
                  {formData.thumbnail.startsWith('data:') ? (
                    <img 
                      src={formData.thumbnail} 
                      alt="Thumbnail" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-2xl">{formData.thumbnail}</span>
                  )}
                  <button
                    type="button"
                    onClick={handleRemoveThumbnail}
                    className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white text-xs"
                  >
                    ✕
                  </button>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                id="thumbnail-upload"
              />
              <label
                htmlFor="thumbnail-upload"
                className="flex-1 px-4 py-2 bg-slate-600 hover:bg-slate-500 text-white rounded-lg text-sm cursor-pointer flex items-center justify-center gap-2"
              >
                <PhotoIcon className="w-5 h-5" />
                {formData.thumbnail ? 'Change Image' : 'Upload Image'}
              </label>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Upload custom image or use auto-detected icon from file type
            </p>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
            >
              {editingNode && editingNode.id ? 'Save Changes' : 'Create Node'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-600 hover:bg-slate-500 text-white rounded-lg"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NodeEditor;
