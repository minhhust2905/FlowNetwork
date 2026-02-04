/**
 * Load favicon from URL using Google Favicon API
 */
export async function loadFavicon(url: string): Promise<string | null> {
  try {
    // Extract domain from URL
    const urlObj = new URL(url);
    const domain = urlObj.hostname;
    
    // Use Google Favicon API with high resolution
    const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
    
    // Return the favicon URL directly (let browser handle it)
    return faviconUrl;
  } catch (error) {
    console.error('Failed to load favicon:', error);
    return null;
  }
}
