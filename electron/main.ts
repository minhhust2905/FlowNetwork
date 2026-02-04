import { app, BrowserWindow, ipcMain, shell } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';
import sharp from 'sharp';

const execAsync = promisify(exec);
const readFileAsync = promisify(fs.readFile);
const writeFileAsync = promisify(fs.writeFile);

let mainWindow: BrowserWindow | null = null;

function createWindow() {

  mainWindow = new BrowserWindow({
    show: false, // Hide until maximized
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    backgroundColor: '#1e293b',
    title: 'FlowNetwork2 - Network Nodes Manager',
  });

  mainWindow.maximize();
  mainWindow.show();

  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
    // mainWindow.webContents.openDevTools(); // Remove auto open DevTools
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Helper function to detect link type
function detectLinkType(url: string): string {
  const lowerUrl = url.toLowerCase();
  
  // Web URLs
  if (lowerUrl.startsWith('http://') || lowerUrl.startsWith('https://')) return 'web';
  // IP/port hoặc localhost:port cũng là web
  if (/^(localhost|\d{1,3}(?:\.\d{1,3}){3}|\[?[a-fA-F0-9:]+\]?)(:\d+)?$/.test(url)) return 'web';
  // www.abc.com cũng là web
  if (/^www\./i.test(url)) return 'web';

  // File URLs  
  if (lowerUrl.startsWith('file://')) return 'file';

  // Windows System Deep Links
  if (lowerUrl.startsWith('ms-settings:')) return 'windows-settings';
  if (lowerUrl.startsWith('ms-store:')) return 'windows-store';
  if (lowerUrl.startsWith('ms-windows-store:')) return 'windows-store';
  if (lowerUrl.startsWith('shell:')) return 'shell-folder';
  if (lowerUrl.startsWith('control:')) return 'control-panel';

  // Communication Deep Links
  if (lowerUrl.startsWith('mailto:')) return 'email';
  if (lowerUrl.startsWith('tel:')) return 'phone';
  if (lowerUrl.startsWith('sms:')) return 'sms';
  if (lowerUrl.startsWith('skype:')) return 'skype';
  if (lowerUrl.startsWith('callto:')) return 'call';
  if (lowerUrl.startsWith('zoommtg:') || lowerUrl.startsWith('zoomus:')) return 'zoom';
  if (lowerUrl.startsWith('msteams:')) return 'teams';
  if (lowerUrl.startsWith('slack:')) return 'slack';
  
  // Media & Entertainment Deep Links
  if (lowerUrl.startsWith('spotify:')) return 'spotify';
  if (lowerUrl.startsWith('steam:')) return 'steam';
  if (lowerUrl.startsWith('discord:')) return 'discord';
  if (lowerUrl.startsWith('vlc:')) return 'vlc';
  if (lowerUrl.startsWith('com.epicgames.launcher:')) return 'epic-games';
  
  // Development Deep Links
  if (lowerUrl.startsWith('vscode:') || lowerUrl.startsWith('vscode-insiders:')) return 'vscode';
  if (lowerUrl.startsWith('cursor:')) return 'cursor';
  if (lowerUrl.startsWith('jetbrains:')) return 'jetbrains';
  if (lowerUrl.startsWith('github-windows:') || lowerUrl.startsWith('x-github-client:')) return 'github-desktop';
  if (lowerUrl.startsWith('sourcetree:')) return 'sourcetree';
  
  // Productivity Deep Links
  if (lowerUrl.startsWith('obsidian:')) return 'obsidian';
  if (lowerUrl.startsWith('notion:')) return 'notion';
  if (lowerUrl.startsWith('onenote:')) return 'onenote';
  if (lowerUrl.startsWith('evernote:')) return 'evernote';
  if (lowerUrl.startsWith('todoist:')) return 'todoist';
  
  // Browser Deep Links
  if (lowerUrl.startsWith('googlechrome:') || lowerUrl.startsWith('chrome:')) return 'chrome';
  if (lowerUrl.startsWith('firefox:')) return 'firefox';
  if (lowerUrl.startsWith('microsoft-edge:')) return 'edge';
  if (lowerUrl.startsWith('brave:')) return 'brave';
  
  // Cloud Storage Deep Links
  if (lowerUrl.startsWith('googledrive:')) return 'google-drive';
  if (lowerUrl.startsWith('onedrive:')) return 'onedrive';
  if (lowerUrl.startsWith('dropbox:')) return 'dropbox';
  
  // Social Media Deep Links
  if (lowerUrl.startsWith('fb:') || lowerUrl.startsWith('facebook:')) return 'facebook';
  if (lowerUrl.startsWith('twitter:')) return 'twitter';
  if (lowerUrl.startsWith('instagram:')) return 'instagram';
  if (lowerUrl.startsWith('linkedin:')) return 'linkedin';
  if (lowerUrl.startsWith('tg:') || lowerUrl.startsWith('telegram:')) return 'telegram';
  if (lowerUrl.startsWith('whatsapp:')) return 'whatsapp';
  
  // Check if it's any custom protocol (contains ://)
  if (url.includes('://')) return 'custom-protocol';
  
  // Local path (no protocol)
  if (/^[a-zA-Z]:\\/.test(url) || url.startsWith('/') || url.startsWith('\\\\')) return 'local-path';
  
  return 'unknown';
}

// IPC Handlers for node execution
ipcMain.handle('execute-node', async (event, nodeData) => {
  try {
    const { type, data } = nodeData;

    switch (type) {
      case 'file':
      case 'folder':
        // Open file or folder
        await shell.openPath(data.path);
        return { success: true, message: `Opened: ${data.path}` };

      case 'url': {
        // Detect and handle all types of links including deep links
        let urlToOpen = data.url;
        // Nếu là IP/port hoặc không có protocol, tự động thêm http://
        if (typeof urlToOpen === 'string' && !/^\w+:\/\//.test(urlToOpen)) {
          // Nếu là IP:port hoặc localhost:port
          if (/^(localhost|\d{1,3}(?:\.\d{1,3}){3}|\[?[a-fA-F0-9:]+\]?)(:\d+)?$/.test(urlToOpen)) {
            urlToOpen = 'http://' + urlToOpen;
          } else if (/^www\./i.test(urlToOpen)) {
            urlToOpen = 'http://' + urlToOpen;
          }
        }
        const linkType = detectLinkType(urlToOpen);
        switch (linkType) {
          case 'file': {
            // Convert file:// URL to path and open
            const filePath = urlToOpen.replace('file:///', '').replace('file://', '');
            await shell.openPath(decodeURIComponent(filePath));
            return { success: true, message: `Opened file: ${filePath}` };
          }
          case 'local-path': {
            // Direct local path
            await shell.openPath(urlToOpen);
            return { success: true, message: `Opened: ${urlToOpen}` };
          }
          case 'shell-folder': {
            // Windows shell folders (shell:downloads, shell:desktop, etc.)
            await execAsync(`explorer "${urlToOpen}"`);
            return { success: true, message: `Opened shell folder: ${urlToOpen}` };
          }
          case 'control-panel': {
            // Control panel items
            await execAsync(`control ${urlToOpen.replace('control:', '')}`);
            return { success: true, message: `Opened control panel: ${urlToOpen}` };
          }
          default: {
            // All other protocols (web, deep links, custom protocols)
            // shell.openExternal handles most protocols that have registered handlers
            await shell.openExternal(urlToOpen);
            return { success: true, message: `Opened ${linkType}: ${urlToOpen}` };
          }
        }
      }

      case 'application':
        // Execute application
        const { stdout, stderr } = await execAsync(data.command);
        return { success: true, message: stdout || 'Application started', error: stderr };

      case 'command':
        // Execute command
        const cmdResult = await execAsync(data.command, { cwd: data.workingDir || process.cwd() });
        return { success: true, message: cmdResult.stdout, error: cmdResult.stderr };

      default:
        return { success: false, message: 'Unknown node type' };
    }
  } catch (error: any) {
    return { success: false, message: error.message };
  }
});

// Dialog handlers
ipcMain.handle('show-open-dialog', async (event, options) => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog(mainWindow!, options);
  return result;
});

ipcMain.handle('show-save-dialog', async (event, options) => {
  const { dialog } = require('electron');
  const result = await dialog.showSaveDialog(mainWindow!, options);
  return result;
});

// File I/O handlers
ipcMain.handle('read-file', async (event, filePath: string, encoding: 'utf-8' | 'base64' = 'utf-8') => {
  try {
    if (encoding === 'base64') {
      const buffer = await readFileAsync(filePath);
      const base64 = buffer.toString('base64');
      return { success: true, content: base64 };
    } else {
      const content = await readFileAsync(filePath, 'utf-8');
      return { success: true, content };
    }
  } catch (error: any) {
    return { success: false, message: error.message };
  }
});

ipcMain.handle('write-file', async (event, filePath: string, content: string) => {
  try {
    await writeFileAsync(filePath, content, 'utf-8');
    return { success: true, message: `Saved to ${filePath}` };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
});

// Get app data path for auto-save
ipcMain.handle('get-app-data-path', async () => {
  return app.getPath('userData');
});

// Get file icon from system
ipcMain.handle('get-file-icon', async (event, filePath: string, size: 'small' | 'normal' | 'large' = 'normal') => {
  try {
    const icon = await app.getFileIcon(filePath, { size });
    // Convert NativeImage to PNG data URL
    const png = icon.toPNG();
    return `data:image/png;base64,${png.toString('base64')}`;
  } catch (error: any) {
    console.error('Failed to get file icon:', error);
    return null;
  }
});

// Get application icon from .exe file
ipcMain.handle('get-app-icon', async (event, exePath: string) => {
  try {
    const icon = await app.getFileIcon(exePath, { size: 'large' });
    const png = icon.toPNG();
    return `data:image/png;base64,${png.toString('base64')}`;
  } catch (error: any) {
    console.error('Failed to get app icon:', error);
    return null;
  }
});

// Get file thumbnail preview using Sharp for images
ipcMain.handle('get-file-thumbnail', async (event, filePath: string, size: number = 256) => {
  try {
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      console.error('File not found:', filePath);
      return null;
    }
    
    const ext = path.extname(filePath).toLowerCase();
    
    // For images - use Sharp to create optimized thumbnail
    const imageExts = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.tiff', '.tif'];
    
    if (imageExts.includes(ext)) {
      try {
        // Use Sharp to resize image to thumbnail
        const thumbnail = await sharp(filePath)
          .resize(size, size, {
            fit: 'cover',
            position: 'center'
          })
          .jpeg({ quality: 80 })
          .toBuffer();
        
        return `data:image/jpeg;base64,${thumbnail.toString('base64')}`;
      } catch (sharpError: any) {
        console.warn('Sharp thumbnail failed, reading raw file:', sharpError.message);
        // Fallback to raw file read
        const buffer = await readFileAsync(filePath);
        return `data:image/jpeg;base64,${buffer.toString('base64')}`;
      }
    }
    
    // For ICO files - read directly
    if (ext === '.ico') {
      const buffer = await readFileAsync(filePath);
      return `data:image/x-icon;base64,${buffer.toString('base64')}`;
    }
    
    // For SVG files - read as text
    if (ext === '.svg') {
      const content = await readFileAsync(filePath, 'utf-8');
      const base64 = Buffer.from(content).toString('base64');
      return `data:image/svg+xml;base64,${base64}`;
    }
    
    // Fallback to Electron's app.getFileIcon (returns file type icon)
    const icon = await app.getFileIcon(filePath, { size: 'large' });
    const png = icon.toPNG();
    return `data:image/png;base64,${png.toString('base64')}`;
  } catch (error: any) {
    console.error('Failed to get file thumbnail:', error);
    return null;
  }
});
