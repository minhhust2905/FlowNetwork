import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  executeNode: (nodeData: any) => ipcRenderer.invoke('execute-node', nodeData),
  showOpenDialog: (options: any) => ipcRenderer.invoke('show-open-dialog', options),
  showSaveDialog: (options: any) => ipcRenderer.invoke('show-save-dialog', options),
  readFile: (filePath: string, encoding?: 'utf-8' | 'base64') => ipcRenderer.invoke('read-file', filePath, encoding),
  writeFile: (filePath: string, content: string) => ipcRenderer.invoke('write-file', filePath, content),
  getAppDataPath: () => ipcRenderer.invoke('get-app-data-path'),
  getFileIcon: (path: string, size?: 'small' | 'normal' | 'large') => ipcRenderer.invoke('get-file-icon', path, size),
  getAppIcon: (exePath: string) => ipcRenderer.invoke('get-app-icon', exePath),
  getFileThumbnail: (path: string, size?: number) => ipcRenderer.invoke('get-file-thumbnail', path, size),
});
