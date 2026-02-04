/**
 * Get icon identifier from file path or URL
 * Returns icon type that can be used to select appropriate icon
 */


/**
 * Get icon for file/folder using Electron shell.getFileIcon if available, fallback to logic icon name
 * @param path File path
 * @param type Node type
 * @returns Promise<string> (data URL or icon name)
 */
export async function getFileIcon(path: string, type: string): Promise<string> {
  // For URLs, return url icon
  if (type === 'url') return 'url';
  if (type === 'application') return 'application';
  if (type === 'command') return 'command';
  if (type === 'text') return 'text';

  // Try Electron API if available
  if (typeof window !== 'undefined' && window.electronAPI?.getFileIcon) {
    try {
      const icon = await window.electronAPI.getFileIcon(path, 'normal');
      if (icon && icon.startsWith('data:image/')) return icon;
    } catch (e) {
      // Fallback below
    }
  }

  // Fallback: logic icon name
  const extension = path.split('.').pop()?.toLowerCase();
  if (!extension) return 'file';
  const iconMap: { [key: string]: string } = {
    'pdf': 'pdf', 'doc': 'word', 'docx': 'word', 'xls': 'excel', 'xlsx': 'excel', 'ppt': 'powerpoint', 'pptx': 'powerpoint', 'txt': 'text', 'md': 'markdown',
    'jpg': 'image', 'jpeg': 'image', 'png': 'image', 'gif': 'image', 'bmp': 'image', 'svg': 'image', 'webp': 'image', 'ico': 'image',
    'mp4': 'video', 'avi': 'video', 'mov': 'video', 'wmv': 'video', 'mkv': 'video', 'webm': 'video',
    'mp3': 'audio', 'wav': 'audio', 'flac': 'audio', 'aac': 'audio', 'ogg': 'audio', 'm4a': 'audio',
    'zip': 'archive', 'rar': 'archive', '7z': 'archive', 'tar': 'archive', 'gz': 'archive',
    'js': 'code', 'ts': 'code', 'jsx': 'code', 'tsx': 'code', 'py': 'code', 'java': 'code', 'cpp': 'code', 'c': 'code', 'cs': 'code', 'php': 'code', 'html': 'code', 'css': 'code', 'json': 'code', 'xml': 'code',
    'folder': 'folder',
  };
  return iconMap[extension] || 'file';
}

/**
 * Get icon color based on type
 */
export function getIconColor(iconType: string): string {
  const colorMap: { [key: string]: string } = {
    'pdf': '#E74C3C',
    'word': '#2B5797',
    'excel': '#1D6F42',
    'powerpoint': '#D24726',
    'image': '#9B59B6',
    'video': '#E67E22',
    'audio': '#1ABC9C',
    'archive': '#95A5A6',
    'code': '#3498DB',
    'folder': '#FFD700',  // Classic Windows yellow folder color
    'url': '#16A085',
    'application': '#34495E',
    'command': '#7F8C8D',
    'text': '#7F8C8D',
    'markdown': '#000000',
    'file': '#BDC3C7',
  };

  return colorMap[iconType] || '#95A5A6';
}
