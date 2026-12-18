const iconProps = (size, style) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
  style: { flexShrink: 0, ...style },
});

export const SearchIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

export const SlidersIcon = ({ size = 15, style }) => (
  <svg {...iconProps(size, style)}>
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <line x1="1" y1="14" x2="7" y2="14" />
    <line x1="9" y1="8" x2="15" y2="8" />
    <line x1="17" y1="16" x2="23" y2="16" />
  </svg>
);

export const FilterIcon = ({ size = 15, style }) => (
  <svg {...iconProps(size, style)}>
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
  </svg>
);

export const TrophyIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </svg>
);

export const CrownIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
  </svg>
);

export const FlameIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  </svg>
);

export const TrendingDownIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <polyline points="22 17 13.5 8.5 8.5 13.5 2 7" />
    <polyline points="16 17 22 17 22 11" />
  </svg>
);

export const PinIcon = ({ size = 14, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

export const BookIcon = ({ size = 14, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
  </svg>
);

export const SparklesIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
    <path d="M5 3v4" />
    <path d="M19 17v4" />
    <path d="M3 5h4" />
    <path d="M17 19h4" />
  </svg>
);

export const PlusIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

export const CheckIcon = ({ size = 15, style }) => (
  <svg {...iconProps(size, style)}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const CloseIcon = ({ size = 14, style }) => (
  <svg {...iconProps(size, style)}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export const ArrowLeftIcon = ({ size = 15, style }) => (
  <svg {...iconProps(size, style)}>
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

export const ArrowRightIcon = ({ size = 15, style }) => (
  <svg {...iconProps(size, style)}>
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

export const ArrowDownIcon = ({ size = 15, style }) => (
  <svg {...iconProps(size, style)}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <polyline points="19 12 12 19 5 12" />
  </svg>
);

export const ShieldIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

export const MessageIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

export const LightbulbIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
    <path d="M9 18h6" />
    <path d="M10 22h4" />
  </svg>
);

export const BugIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="m8 2 1.88 1.88" />
    <path d="M14.12 3.88 16 2" />
    <path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1" />
    <path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6" />
    <path d="M12 20v-9" />
    <path d="M6.53 9C4.6 8.8 3 7.1 3 5" />
    <path d="M6 13H2" />
    <path d="M3 21c0-2.1 1.7-3.9 3.8-4" />
    <path d="M20.97 5c0 2.1-1.6 3.8-3.5 4" />
    <path d="M22 13h-4" />
    <path d="M17.2 17c2.1.1 3.8 1.9 3.8 4" />
  </svg>
);

export const WrenchIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
  </svg>
);

export const BookmarkIcon = ({ size = 15, filled = false, style }) => (
  <svg {...iconProps(size, style)} fill={filled ? "currentColor" : "none"}>
    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
  </svg>
);

export const ShareIcon = ({ size = 15, style }) => (
  <svg {...iconProps(size, style)}>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
  </svg>
);

export const ThumbUpIcon = ({ size = 14, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M7 10v12" />
    <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2h0a3.13 3.13 0 0 1 3 3.88Z" />
  </svg>
);

export const ThumbDownIcon = ({ size = 14, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M17 14V2" />
    <path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22h0a3.13 3.13 0 0 1-3-3.88Z" />
  </svg>
);

export const FlagIcon = ({ size = 14, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
    <line x1="4" y1="22" x2="4" y2="15" />
  </svg>
);

export const ClockIcon = ({ size = 13, style }) => (
  <svg {...iconProps(size, style)}>
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

export const CalendarIcon = ({ size = 13, style }) => (
  <svg {...iconProps(size, style)}>
    <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

export const GraduationCapIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
    <path d="M6 12v5c3 3 9 3 12 0v-5" />
  </svg>
);

export const UsersIcon = ({ size = 17, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

export const BuildingIcon = ({ size = 17, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M3 21h18" />
    <path d="M5 21V7l8-4v18" />
    <path d="M19 21V11l-6-4" />
    <path d="M9 9v.01" />
    <path d="M9 12v.01" />
    <path d="M9 15v.01" />
    <path d="M9 18v.01" />
  </svg>
);

export const BallotIcon = ({ size = 17, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M9 11l3 3L22 4" />
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
  </svg>
);

export const PenIcon = ({ size = 18, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
  </svg>
);

export const AlertTriangleIcon = ({ size = 18, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

export const HomeIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

export const SettingsIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const ChevronDownIcon = ({ size = 15, style }) => (
  <svg {...iconProps(size, style)}>
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

export const ChevronUpIcon = ({ size = 15, style }) => (
  <svg {...iconProps(size, style)}>
    <polyline points="18 15 12 9 6 15" />
  </svg>
);

export const WhatsAppIcon = ({ size = 16, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ flexShrink: 0, ...style }}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.888-.788-1.489-1.761-1.663-2.06-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

export const HeartIcon = ({ size = 16, filled = false, style }) => (
  <svg {...iconProps(size, style)} fill={filled ? "currentColor" : "none"}>
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </svg>
);

export const CandleIcon = ({ size = 16, lit = false, style }) => (
  <svg {...iconProps(size, style)}>
    <path
      d="M12 2.5c1.5 2 2.4 3.4 2.4 4.8a2.4 2.4 0 0 1-4.8 0c0-1.4.9-2.8 2.4-4.8Z"
      fill={lit ? "#f59e0b" : "none"}
      stroke={lit ? "#f59e0b" : "currentColor"}
    />
    <rect x="8.5" y="11" width="7" height="10" rx="1.6" fill={lit ? "currentColor" : "none"} fillOpacity={lit ? "0.18" : "0"} />
    <path d="M6 21h12" />
  </svg>
);

export const InfoIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4" />
    <path d="M12 8h.01" />
  </svg>
);

export const NewsIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
    <path d="M18 14h-8" />
    <path d="M15 18h-5" />
    <path d="M10 6h8v4h-8V6Z" />
  </svg>
);

export const ImageIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
    <circle cx="9" cy="9" r="2" />
    <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
  </svg>
);

export const LayoutGridIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <rect width="7" height="7" x="3" y="3" rx="1.5" />
    <rect width="7" height="7" x="14" y="3" rx="1.5" />
    <rect width="7" height="7" x="14" y="14" rx="1.5" />
    <rect width="7" height="7" x="3" y="14" rx="1.5" />
  </svg>
);

export const WandIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M15 4V2" />
    <path d="M15 16v-2" />
    <path d="M8 9h2" />
    <path d="M20 9h2" />
    <path d="M17.8 11.8 19 13" />
    <path d="M15 9h.01" />
    <path d="M17.8 6.2 19 5" />
    <path d="m3 21 9-9" />
    <path d="M12.2 6.2 11 5" />
  </svg>
);

export const MegaphoneIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="m3 11 18-5v12L3 14v-3z" />
    <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
  </svg>
);

export const ArchiveIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <rect width="20" height="5" x="2" y="3" rx="1" />
    <path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" />
    <path d="M10 12h4" />
  </svg>
);

export const LockIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

export const LogOutIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);

export const TrashIcon = ({ size = 15, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M3 6h18" />
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
  </svg>
);

export const GemIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <path d="M6 3h12l4 6-10 13L2 9Z" />
    <path d="M11 3 8 9l4 13 4-13-3-6" />
    <path d="M2 9h20" />
  </svg>
);

export const TargetIcon = ({ size = 16, style }) => (
  <svg {...iconProps(size, style)}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
  </svg>
);

export const MemorialEmblem = ({ size = 70, style }) => (
  <svg width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true" style={{ flexShrink: 0, ...style }}>
    <defs>
      <linearGradient id="memRing" x1="8" y1="8" x2="72" y2="72" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#fbbf24" />
        <stop offset="50%" stopColor="#fb7185" />
        <stop offset="100%" stopColor="#818cf8" />
      </linearGradient>
      <linearGradient id="memBg" x1="12" y1="10" x2="68" y2="70" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.95" />
        <stop offset="55%" stopColor="#ffe4e6" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#e0e7ff" stopOpacity="0.95" />
      </linearGradient>
      <linearGradient id="memFlame" x1="40" y1="18" x2="40" y2="35" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="55%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#ea580c" />
      </linearGradient>
      <linearGradient id="memBody" x1="33" y1="38" x2="47" y2="61" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#fde68a" />
      </linearGradient>
    </defs>
    <circle cx="40" cy="40" r="36" fill="url(#memBg)" stroke="url(#memRing)" strokeWidth="2.8" />
    <circle cx="40" cy="30" r="14" fill="#fbbf24" fillOpacity="0.24" />
    {/* Laurel izquierdo y derecho */}
    <path d="M22 54c-4.5-6-5.2-14.5-2.2-21.5" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M20 47c-3-1-4.8-3.2-5.2-5.8M19.5 39.5c-2.6-1.4-4-3.8-4-6.4M23.2 53c-2.5.4-5-.4-6.8-2.2" stroke="#f59e0b" strokeWidth="1.9" strokeLinecap="round" />
    <path d="M58 54c4.5-6 5.2-14.5 2.2-21.5" stroke="#db2777" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M60 47c3-1 4.8-3.2 5.2-5.8M60.5 39.5c2.6-1.4 4-3.8 4-6.4M56.8 53c2.5.4 5-.4 6.8-2.2" stroke="#f43f5e" strokeWidth="1.9" strokeLinecap="round" />
    {/* Destellos */}
    <path d="M23 22l1.2 2.8 2.8 1.2-2.8 1.2L23 30l-1.2-2.8L19 26l2.8-1.2L23 22Z" fill="#f59e0b" />
    <path d="M57 22l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1 1-2.2Z" fill="#6366f1" />
    {/* Vela central */}
    <path d="M40 17.5c3.2 4.2 5.2 7.2 5.2 10.4a5.2 5.2 0 1 1-10.4 0c0-3.2 2-6.2 5.2-10.4Z" fill="url(#memFlame)" />
    <path d="M40 23.5c1.3 1.7 2 3 2 4.3a2 2 0 1 1-4 0c0-1.3.7-2.6 2-4.3Z" fill="#fffbeb" />
    <rect x="33.5" y="37" width="13" height="22" rx="3" fill="url(#memBody)" stroke="#d97706" strokeWidth="1.8" />
    <path d="M33.5 41.5c2.2 1.4 4.4 1.4 6.5 0 2.1-1.3 4.3-1.3 6.5 0" stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M28 60.5h24" stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);
