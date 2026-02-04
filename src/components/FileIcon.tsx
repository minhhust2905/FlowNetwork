import React from 'react';

interface FileIconProps {
  type: string;
  size?: number;
  className?: string;
}

export const FileIcon: React.FC<FileIconProps> = ({ type, size = 40, className = '' }) => {
  const getIconSVG = () => {
    switch (type) {
      case 'pdf':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M15.5,16.5C15.5,17.61 14.61,18.5 13.5,18.5H11V21H9.5V18.5H8V13H13.5A2,2 0 0,1 15.5,15V16.5M13.5,14.5H9.5V17H13.5V14.5M13,9V3.5L18.5,9H13Z"/>
          </svg>
        );
      
      case 'word':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18.5,20H5.5V4H13V9H18.5V20M6.5,13L8.08,17.26L9,14.5L9.92,17.26L11.5,13H13.5L11.25,19H8.75L8,16.59L7.25,19H4.75L2.5,13H4.5"/>
          </svg>
        );
      
      case 'excel':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18.5,20H5.5V4H13V9H18.5V20M7,12L9.5,15L7,18H9L10.5,16L12,18H14L11.5,15L14,12H12L10.5,14L9,12H7Z"/>
          </svg>
        );
      
      case 'powerpoint':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M15.5,15C15.5,16.11 14.61,17 13.5,17H11V19H9.5V13H13.5A1.5,1.5 0 0,1 15,14.5V15M13.5,15.5H11V14.5H13.5V15.5M13,9V3.5L18.5,9H13Z"/>
          </svg>
        );
      
      case 'image':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M8.5,13.5L11,16.5L14.5,12L19,18H5M21,19V5C21,3.89 20.1,3 19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19Z"/>
          </svg>
        );
      
      case 'video':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M17,10.5V7A1,1 0 0,0 16,6H4A1,1 0 0,0 3,7V17A1,1 0 0,0 4,18H16A1,1 0 0,0 17,17V13.5L21,17.5V6.5L17,10.5Z"/>
          </svg>
        );
      
      case 'audio':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.84 14,18.7V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.76 16.5,12M3,9V15H7L12,20V4L7,9H3Z"/>
          </svg>
        );
      
      case 'archive':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M14,17H12V15H10V13H8V11H6V9H8V7H10V5H12V3H14V5H16V7H18V9H20V11H18V13H16V15H14V17M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2Z"/>
          </svg>
        );
      
      case 'code':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M14.6,16.6L19.2,12L14.6,7.4L16,6L22,12L16,18L14.6,16.6M9.4,16.6L4.8,12L9.4,7.4L8,6L2,12L8,18L9.4,16.6Z"/>
          </svg>
        );
      
      case 'folder':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M10,4H4C2.89,4 2,4.89 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V8C22,6.89 21.1,6 20,6H12L10,4Z"/>
          </svg>
        );
      
      case 'url':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M16.36,14C16.44,13.34 16.5,12.68 16.5,12C16.5,11.32 16.44,10.66 16.36,10H19.74C19.9,10.64 20,11.31 20,12C20,12.69 19.9,13.36 19.74,14M14.59,19.56C15.19,18.45 15.65,17.25 15.97,16H18.92C17.96,17.65 16.43,18.93 14.59,19.56M14.34,14H9.66C9.56,13.34 9.5,12.68 9.5,12C9.5,11.32 9.56,10.65 9.66,10H14.34C14.43,10.65 14.5,11.32 14.5,12C14.5,12.68 14.43,13.34 14.34,14M12,19.96C11.17,18.76 10.5,17.43 10.09,16H13.91C13.5,17.43 12.83,18.76 12,19.96M8,8H5.08C6.03,6.34 7.57,5.06 9.4,4.44C8.8,5.55 8.35,6.75 8,8M5.08,16H8C8.35,17.25 8.8,18.45 9.4,19.56C7.57,18.93 6.03,17.65 5.08,16M4.26,14C4.1,13.36 4,12.69 4,12C4,11.31 4.1,10.64 4.26,10H7.64C7.56,10.66 7.5,11.32 7.5,12C7.5,12.68 7.56,13.34 7.64,14M12,4.03C12.83,5.23 13.5,6.57 13.91,8H10.09C10.5,6.57 11.17,5.23 12,4.03M18.92,8H15.97C15.65,6.75 15.19,5.55 14.59,4.44C16.43,5.07 17.96,6.34 18.92,8M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z"/>
          </svg>
        );
      
      case 'application':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M13,13V11H21V13H13M13,19V17H21V19H13M13,7V5H21V7H13M3,5V19L10.5,12L3,5Z"/>
          </svg>
        );
      
      case 'command':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M20,19V7H4V19H20M20,3A2,2 0 0,1 22,5V19A2,2 0 0,1 20,21H4A2,2 0 0,1 2,19V5C2,3.89 2.9,3 4,3H20M13,17V15H18V17H13M9.58,13L5.57,9H8.4L11.7,12.3C12.09,12.69 12.09,13.33 11.7,13.72L8.42,17H5.59L9.58,13Z"/>
          </svg>
        );
      
      case 'text':
      case 'markdown':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18.5,20H5.5V4H13V9H18.5V20M7,11H9V18H7V11M10,11H14V13H12V18H10V11M15,11H17V18H15V11Z"/>
          </svg>
        );
      
      default:
        return (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z"/>
          </svg>
        );
    }
  };

  return (
    <div 
      className={className}
      style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      {getIconSVG()}
    </div>
  );
};
