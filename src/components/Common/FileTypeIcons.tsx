import React from 'react';

interface IconProps {
  className?: string;
}

export const PdfIconSVG: React.FC<IconProps> = ({ className = 'w-10 h-10' }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M12 6H24L30 12V32C30 33.1046 29.1046 34 28 34H12C10.8954 34 10 33.1046 10 32V8C10 6.89543 10.8954 6 12 6Z"
      fill="white"
      stroke="#CBD5E1"
      strokeWidth="1.5"
    />
    <path
      d="M24 6V12H30"
      stroke="#CBD5E1"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <rect x="7" y="19" width="22" height="11" rx="3" fill="#DC2626" />
    <text x="18" y="27" fill="white" fontSize="6.5" fontWeight="800" textAnchor="middle" fontFamily="system-ui, sans-serif">
      PDF
    </text>
  </svg>
);

export const JpgIconSVG: React.FC<IconProps> = ({ className = 'w-10 h-10' }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M12 6H24L30 12V32C30 33.1046 29.1046 34 28 34H12C10.8954 34 10 33.1046 10 32V8C10 6.89543 10.8954 6 12 6Z"
      fill="white"
      stroke="#CBD5E1"
      strokeWidth="1.5"
    />
    <path
      d="M24 6V12H30"
      stroke="#CBD5E1"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <rect x="7" y="19" width="22" height="11" rx="3" fill="#2563EB" />
    <text x="18" y="27" fill="white" fontSize="6.5" fontWeight="800" textAnchor="middle" fontFamily="system-ui, sans-serif">
      JPG
    </text>
  </svg>
);

export const PngIconSVG: React.FC<IconProps> = ({ className = 'w-10 h-10' }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M12 6H24L30 12V32C30 33.1046 29.1046 34 28 34H12C10.8954 34 10 33.1046 10 32V8C10 6.89543 10.8954 6 12 6Z"
      fill="white"
      stroke="#CBD5E1"
      strokeWidth="1.5"
    />
    <path
      d="M24 6V12H30"
      stroke="#CBD5E1"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <rect x="7" y="19" width="22" height="11" rx="3" fill="#4F46E5" />
    <text x="18" y="27" fill="white" fontSize="6.5" fontWeight="800" textAnchor="middle" fontFamily="system-ui, sans-serif">
      PNG
    </text>
  </svg>
);

export const FileTypeIconGroup: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <div className="flex items-center justify-center space-x-2">
    <PdfIconSVG className={className} />
    <JpgIconSVG className={className} />
    <PngIconSVG className={className} />
  </div>
);
