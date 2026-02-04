/**
 * Load image file and create thumbnail
 * Resize to max 100x100px and convert to base64
 */

export async function loadImageThumbnail(filePath: string): Promise<string | null> {
  try {
    console.log('loadImageThumbnail called with:', filePath);
    
    // Check if it's an image file
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg', '.ico'];
    const ext = filePath.toLowerCase().split('.').pop();
    console.log('Extension detected:', ext);
    
    if (!ext || !imageExtensions.includes('.' + ext)) {
      console.log('Not an image extension');
      return null;
    }

    // Check if electronAPI is available
    if (!window.electronAPI?.readFile) {
      console.warn('Electron API not available');
      return null;
    }

    console.log('Reading file as base64...');
    // Read file as base64
    const result = await window.electronAPI.readFile(filePath, 'base64');
    console.log('Read result:', result.success, result.content?.length);
    
    if (!result.success || !result.content) {
      console.error('Failed to read image file:', result.message);
      return null;
    }
    
    // Create data URL
    const mimeType = getMimeType(ext);
    const base64Data = `data:${mimeType};base64,${result.content}`;
    console.log('Created data URL, starting resize...');

    // Resize image using canvas
    const resized = await resizeImage(base64Data, 100, 100);
    console.log('Resize complete, thumbnail size:', resized.length);
    return resized;
  } catch (error) {
    console.error('Failed to load image thumbnail:', error);
    return null;
  }
}

/**
 * Get MIME type from extension
 */
function getMimeType(ext: string): string {
  const mimeTypes: { [key: string]: string } = {
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'gif': 'image/gif',
    'bmp': 'image/bmp',
    'webp': 'image/webp',
    'svg': 'image/svg+xml',
    'ico': 'image/x-icon',
  };
  return mimeTypes[ext] || 'image/jpeg';
}

/**
 * Resize image to fit within maxWidth x maxHeight
 */
function resizeImage(dataUrl: string, maxWidth: number, maxHeight: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    
    img.onload = () => {
      // Calculate new dimensions
      let width = img.width;
      let height = img.height;
      
      if (width > height) {
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }
      }

      // Create canvas and draw resized image
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      
      // Convert to base64
      const resizedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
      resolve(resizedDataUrl);
    };

    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };

    img.src = dataUrl;
  });
}
