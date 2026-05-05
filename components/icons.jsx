// Icons — simple stroke set
const Ic = ({ d, size = 18, fill = "none", stroke = "currentColor", sw = 1.8, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" {...p}>
    {d}
  </svg>
);

const IconSpark = (p) => <Ic {...p} d={<><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/></>} />;
const IconBolt = (p) => <Ic {...p} d={<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>} />;
const IconCal = (p) => <Ic {...p} d={<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></>} />;
const IconChart = (p) => <Ic {...p} d={<><path d="M3 21h18"/><path d="M6 17V10M11 17V6M16 17v-4M21 17V8"/></>} />;
const IconHandshake = (p) => <Ic {...p} d={<><path d="M3 12l3-3 4 4 3-3 5 5-3 3-2-2-3 3-7-7z"/></>} />;
const IconCash = (p) => <Ic {...p} d={<><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M5 9v.01M19 15v.01"/></>} />;
const IconAi = (p) => <Ic {...p} d={<><path d="M12 2l1.8 4.2L18 8l-4.2 1.8L12 14l-1.8-4.2L6 8l4.2-1.8L12 2z"/><path d="M19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14z"/></>} />;
const IconUsers = (p) => <Ic {...p} d={<><circle cx="9" cy="8" r="4"/><path d="M2 21c0-3.9 3.1-7 7-7s7 3.1 7 7"/><circle cx="17" cy="6" r="3"/><path d="M22 19c0-2.8-2-5-5-5"/></>} />;
const IconTarget = (p) => <Ic {...p} d={<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></>} />;
const IconHome = (p) => <Ic {...p} d={<path d="M3 11l9-8 9 8v9a2 2 0 01-2 2h-4v-7h-6v7H5a2 2 0 01-2-2v-9z"/>} />;
const IconInbox = (p) => <Ic {...p} d={<><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 6h13l3.5 6v6a2 2 0 01-2 2H4a2 2 0 01-2-2v-6l3.5-6z"/></>} />;
const IconSettings = (p) => <Ic {...p} d={<><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 00-.1-1.2l2-1.6-2-3.4-2.4.9a7 7 0 00-2-1.2L14 3h-4l-.5 2.5a7 7 0 00-2 1.2l-2.4-.9-2 3.4 2 1.6A7 7 0 005 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-.9c.6.5 1.3.9 2 1.2L10 21h4l.5-2.5c.7-.3 1.4-.7 2-1.2l2.4.9 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"/></>} />;
const IconArrow = (p) => <Ic {...p} d={<path d="M5 12h14M13 6l6 6-6 6"/>} />;
const IconPlay = (p) => <Ic {...p} fill="currentColor" stroke="none" d={<path d="M6 4l14 8-14 8V4z"/>} />;
const IconImg = (p) => <Ic {...p} d={<><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/></>} />;
const IconLink = (p) => <Ic {...p} d={<><path d="M10 13a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1"/><path d="M14 11a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1"/></>} />;
const IconHash = (p) => <Ic {...p} d={<path d="M4 9h16M4 15h16M10 3L8 21M16 3l-2 18"/>} />;
const IconStar = (p) => <Ic {...p} d={<polygon points="12 2 15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9 12 2"/>} />;

Object.assign(window, {
  Ic, IconSpark, IconBolt, IconCal, IconChart, IconHandshake, IconCash,
  IconAi, IconUsers, IconTarget, IconHome, IconInbox, IconSettings,
  IconArrow, IconPlay, IconImg, IconLink, IconHash, IconStar
});
