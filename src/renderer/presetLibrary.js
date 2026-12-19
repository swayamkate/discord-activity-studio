const ICON_BASE = 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72';

window.QUICK_ICONS = [
  { label: 'Code', url: `${ICON_BASE}/1f4bb.png` },
  { label: 'Gaming', url: `${ICON_BASE}/1f3ae.png` },
  { label: 'Music', url: `${ICON_BASE}/1f3a7.png` },
  { label: 'Fire', url: `${ICON_BASE}/1f525.png` },
  { label: 'Coffee', url: `${ICON_BASE}/2615.png` },
  { label: 'Moon', url: `${ICON_BASE}/1f319.png` },
  { label: 'Ghost', url: `${ICON_BASE}/1f47b.png` },
  { label: 'Rocket', url: `${ICON_BASE}/1f680.png` }
];

window.PRESET_CATEGORIES = [
  'All',
  'Common',
  'Trending',
  'Coding',
  'Nonchalant',
  'Gaming',
  'Music & Study'
];

window.PRESET_LIBRARY = [
  // Common
  {
    name: 'Chilling',
    category: 'Common',
    activityType: 0,
    details: 'Hanging out on PC',
    state: 'DMs open',
    largeImageKey: `${ICON_BASE}/2615.png`,
    largeImageText: 'Chilling',
    showElapsedTime: true
  },
  {
    name: 'AFK / BRB',
    category: 'Common',
    activityType: 0,
    details: 'Stepped away for a bit',
    state: 'Back soon',
    largeImageKey: `${ICON_BASE}/23f3.png`,
    largeImageText: 'Away',
    showElapsedTime: true
  },
  {
    name: 'Working From Home',
    category: 'Common',
    activityType: 0,
    details: 'Getting things done',
    state: 'Available on ping',
    largeImageKey: `${ICON_BASE}/1f4bc.png`,
    largeImageText: 'WFH',
    showElapsedTime: true
  },
  {
    name: 'Late Night Browsing',
    category: 'Common',
    activityType: 3,
    details: '47 tabs open',
    state: 'No sleep schedule',
    largeImageKey: `${ICON_BASE}/1f319.png`,
    largeImageText: 'Night Owl',
    showElapsedTime: true
  },

  // Trending
  {
    name: 'Locked In',
    category: 'Trending',
    activityType: 5,
    details: 'Zero distractions',
    state: 'Grinding silently',
    largeImageKey: `${ICON_BASE}/1f525.png`,
    largeImageText: 'Locked In',
    showElapsedTime: true
  },
  {
    name: 'Main Character Mode',
    category: 'Trending',
    activityType: 3,
    details: 'Plot armor active',
    state: 'Season finale arc',
    largeImageKey: `${ICON_BASE}/2728.png`,
    largeImageText: 'Main Character',
    showElapsedTime: true
  },
  {
    name: 'Touch Grass Simulator',
    category: 'Trending',
    activityType: 0,
    details: 'Loading outdoors.exe...',
    state: 'Connection timed out',
    largeImageKey: `${ICON_BASE}/1f33f.png`,
    largeImageText: 'Touch Grass',
    showElapsedTime: true
  },
  {
    name: 'Doomscrolling',
    category: 'Trending',
    activityType: 3,
    details: 'One more reel...',
    state: 'Said 2 hours ago',
    largeImageKey: `${ICON_BASE}/1f4f1.png`,
    largeImageText: 'Endless Feed',
    showElapsedTime: true
  },

  // Coding
  {
    name: 'Shipping Features',
    category: 'Coding',
    activityType: 0,
    details: 'Writing clean code',
    state: 'Pushing to main',
    largeImageKey: `${ICON_BASE}/1f4bb.png`,
    largeImageText: 'Dev Mode',
    showElapsedTime: true,
    button1Label: 'GitHub',
    button1Url: 'https://github.com'
  },
  {
    name: 'Debugging at 2 AM',
    category: 'Coding',
    activityType: 0,
    details: 'It worked yesterday',
    state: 'Reading stack traces',
    largeImageKey: `${ICON_BASE}/1f41b.png`,
    largeImageText: 'Debugging',
    showElapsedTime: true
  },
  {
    name: 'Open-Source Sprint',
    category: 'Coding',
    activityType: 0,
    details: 'Building Discord Activity Studio',
    state: 'Squashing bugs',
    largeImageKey: `${ICON_BASE}/1f680.png`,
    largeImageText: 'Open Source',
    showElapsedTime: true
  },
  {
    name: 'Merge Conflict Boss Fight',
    category: 'Coding',
    activityType: 5,
    details: 'Resolving 14 conflicts',
    state: 'git status',
    largeImageKey: `${ICON_BASE}/2694.png`,
    largeImageText: 'Git',
    showElapsedTime: true
  },

  // Nonchalant
  {
    name: 'unbothered.',
    category: 'Nonchalant',
    activityType: 0,
    details: 'just existing',
    state: 'do not disturb',
    largeImageKey: `${ICON_BASE}/1f319.png`,
    largeImageText: '...',
    showElapsedTime: false
  },
  {
    name: 'somewhere offline',
    category: 'Nonchalant',
    activityType: 0,
    details: 'low energy',
    state: 'replying eventually',
    largeImageKey: `${ICON_BASE}/2601.png`,
    largeImageText: 'quiet',
    showElapsedTime: false
  },
  {
    name: 'idling.',
    category: 'Nonchalant',
    activityType: 0,
    details: 'nothing much',
    state: 'around',
    largeImageKey: `${ICON_BASE}/1f5a4.png`,
    largeImageText: 'idle',
    showElapsedTime: false
  },
  {
    name: 'ghost mode',
    category: 'Nonchalant',
    activityType: 0,
    details: 'offline in spirit',
    state: 'no pings',
    largeImageKey: `${ICON_BASE}/1f47b.png`,
    largeImageText: 'ghost',
    showElapsedTime: false
  },

  // Gaming
  {
    name: 'Ranked Grind',
    category: 'Gaming',
    activityType: 5,
    details: 'Climbing the ladder',
    state: 'One more win',
    largeImageKey: `${ICON_BASE}/1f3c6.png`,
    largeImageText: 'Ranked',
    showElapsedTime: true
  },
  {
    name: 'Squad Night',
    category: 'Gaming',
    activityType: 0,
    details: 'In voice with the team',
    state: 'Queueing up',
    largeImageKey: `${ICON_BASE}/1f3ae.png`,
    largeImageText: 'Co-op',
    showElapsedTime: true
  },
  {
    name: 'Waiting in Lobby',
    category: 'Gaming',
    activityType: 0,
    details: 'Ready check',
    state: 'Waiting on party',
    largeImageKey: `${ICON_BASE}/1f579.png`,
    largeImageText: 'Lobby',
    showElapsedTime: true
  },

  // Music & Study
  {
    name: 'Lo-Fi & Deep Focus',
    category: 'Music & Study',
    activityType: 2,
    details: 'Headphones on',
    state: 'Study session',
    largeImageKey: `${ICON_BASE}/1f3a7.png`,
    largeImageText: 'Focus',
    showElapsedTime: true
  },
  {
    name: 'Exam Prep',
    category: 'Music & Study',
    activityType: 0,
    details: 'Reviewing notes',
    state: 'No distractions',
    largeImageKey: `${ICON_BASE}/1f4da.png`,
    largeImageText: 'Study',
    showElapsedTime: true
  },
  {
    name: 'On Repeat',
    category: 'Music & Study',
    activityType: 2,
    details: 'Listening to late night playlist',
    state: 'Vibing',
    largeImageKey: `${ICON_BASE}/1f3b5.png`,
    largeImageText: 'Music',
    showElapsedTime: true
  }
];
