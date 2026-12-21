'use client';

import styles from './KeduStorefront.module.css';

export const ELECTRONICS_VIEW_OPTIONS = {
  'demo-smartphone': [
    { id: 'photo', label: 'Photo' },
    { id: 'front', label: 'Front' },
    { id: 'side', label: 'Side' },
    { id: 'back', label: 'Back' },
  ],
  'demo-laptop': [
    { id: 'photo', label: 'Photo' },
    { id: 'open', label: 'Open' },
    { id: 'side', label: 'Side' },
    { id: 'rear', label: 'Rear' },
  ],
  'demo-smart-tv': [
    { id: 'photo', label: 'Photo' },
    { id: 'front', label: 'Front' },
    { id: 'side', label: 'Side' },
    { id: 'rear', label: 'Rear' },
  ],
  'demo-earbuds': [
    { id: 'photo', label: 'Photo' },
    { id: 'open', label: 'Open case' },
    { id: 'side', label: 'Side' },
    { id: 'rear', label: 'Case rear' },
  ],
};

export const ELECTRONICS_PHOTO_COLOURS = {
  'demo-smartphone': 'Graphite',
  'demo-laptop': 'Silver',
  'demo-smart-tv': 'Black bezel',
  'demo-earbuds': 'White',
};

function finishFor(colour) {
  const value = (colour || '').toLowerCase();
  if (value.includes('green')) return { light: '#9eb7a1', mid: '#567760', dark: '#304b38', highlight: '#d5e2d7' };
  if (value.includes('silver')) return { light: '#f4f6f5', mid: '#c4cdd1', dark: '#86939a', highlight: '#ffffff' };
  if (value.includes('white')) return { light: '#ffffff', mid: '#e3e7e6', dark: '#a8b0b1', highlight: '#ffffff' };
  if (value.includes('black')) return { light: '#565d62', mid: '#242a2f', dark: '#11171b', highlight: '#8f999e' };
  return { light: '#75818a', mid: '#394650', dark: '#202a32', highlight: '#b3bdc2' };
}

function Phone({ view, finish, ids }) {
  if (view === 'side') return <g filter={`url(#${ids.shadow})`}>
    <ellipse cx="160" cy="193" rx="52" ry="9" fill="#142b3c" opacity=".13" />
    <path d="M145 25 Q145 16 153 16 H169 Q177 16 177 25 V183 Q177 191 169 191 H153 Q145 191 145 183 Z" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <path d="M151 31 V176" stroke="#10171c" strokeWidth="2" opacity=".85" />
    <path d="M177 57 h4 v22 h-4 M177 88 h4 v14 h-4" fill={finish.dark} stroke={finish.dark} strokeWidth="2" />
    <circle cx="159" cy="23" r="2" fill={finish.highlight} />
  </g>;

  if (view === 'back') return <g filter={`url(#${ids.shadow})`}>
    <ellipse cx="160" cy="193" rx="52" ry="9" fill="#142b3c" opacity=".13" />
    <rect x="125" y="14" width="70" height="174" rx="17" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <rect x="132" y="23" width="26" height="54" rx="10" fill={finish.dark} />
    {[34, 51, 68].map((cy) => <circle key={cy} cx="145" cy={cy} r="5.5" fill="#111a20" stroke={finish.highlight} strokeWidth="1" />)}
    <circle cx="145" cy="68" r="2" fill="#e8d69a" />
    <circle cx="162" cy="109" r="10" fill="none" stroke={finish.highlight} strokeWidth="2" opacity=".55" />
    <path d="M150 147 Q160 152 170 147" fill="none" stroke={finish.dark} strokeWidth="2" opacity=".55" />
  </g>;

  return <g filter={`url(#${ids.shadow})`}>
    <ellipse cx="160" cy="193" rx="52" ry="9" fill="#142b3c" opacity=".13" />
    <rect x="125" y="14" width="70" height="174" rx="17" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <rect x="130" y="19" width="60" height="164" rx="14" fill="#10171d" />
    <rect x="135" y="28" width="50" height="145" rx="9" fill={`url(#${ids.screen})`} />
    <path d="M136 132 C151 94 167 146 185 82 V172 H136 Z" fill="#b9dbd9" opacity=".24" />
    <path d="M136 148 C152 111 171 161 185 111 V173 H136 Z" fill="#e1c68e" opacity=".32" />
    <rect x="153" y="22" width="14" height="2.5" rx="1.2" fill="#81919a" />
    <circle cx="171" cy="23.2" r="1.4" fill="#71838e" />
  </g>;
}

function Laptop({ view, finish, ids }) {
  if (view === 'side') return <g filter={`url(#${ids.shadow})`}>
    <ellipse cx="160" cy="177" rx="112" ry="10" fill="#142b3c" opacity=".12" />
    <path d="M77 142 L244 142 L266 151 L58 151 Q53 151 58 147 Z" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <path d="M80 136 L221 136 L244 142 L77 142 Z" fill="#23303a" />
    <path d="M84 132 H221" stroke={finish.highlight} strokeWidth="2" opacity=".65" />
    <rect x="117" y="146" width="10" height="3" rx="1.5" fill="#15212a" />
    <circle cx="210" cy="146" r="2" fill="#3d4b54" />
  </g>;

  if (view === 'rear') return <g filter={`url(#${ids.shadow})`}>
    <ellipse cx="160" cy="178" rx="109" ry="10" fill="#142b3c" opacity=".12" />
    <path d="M108 35 Q109 27 118 27 H208 Q216 27 218 35 L230 133 Q231 140 224 142 H94 Q87 141 89 133 Z" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <path d="M116 40 L207 40 L217 126 L103 126 Z" fill="#71808a" opacity=".22" />
    <circle cx="160" cy="82" r="12" fill="none" stroke={finish.highlight} strokeWidth="2" opacity=".6" />
    <path d="M104 143 L226 143 L258 164 H63 Z" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <path d="M83 160 H237" stroke="#26343d" strokeWidth="2" opacity=".65" />
  </g>;

  return <g filter={`url(#${ids.shadow})`}>
    <ellipse cx="160" cy="178" rx="112" ry="10" fill="#142b3c" opacity=".12" />
    <path d="M108 26 Q109 18 118 18 H207 Q215 18 216 26 L227 118 H96 Z" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <path d="M115 28 L208 28 L216 108 H106 Z" fill="#172630" />
    <rect x="120" y="34" width="84" height="68" rx="2" fill={`url(#${ids.screen})`} />
    <path d="M121 88 C145 57 164 98 204 49 V101 H120 Z" fill="#d2e1df" opacity=".24" />
    <path d="M120 97 C144 71 176 105 204 69 V102 H120 Z" fill="#d8c28c" opacity=".36" />
    <path d="M96 119 H227 L263 151 Q266 154 258 156 H62 Q55 155 59 151 Z" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <path d="M101 123 H222 L240 143 H80 Z" fill="#303d46" />
    <path d="M105 127 H218 M99 132 H223 M94 137 H229" stroke="#93a0a4" strokeWidth="1.4" opacity=".48" />
    <path d="M138 144 H186 L181 149 H143 Z" fill="#7e8990" opacity=".65" />
  </g>;
}

function Television({ view, finish, ids }) {
  if (view === 'side') return <g filter={`url(#${ids.shadow})`}>
    <ellipse cx="160" cy="191" rx="91" ry="8" fill="#142b3c" opacity=".12" />
    <path d="M145 22 Q145 17 151 17 H171 Q176 17 176 22 V151 L168 157 H151 L145 151 Z" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <path d="M152 157 L141 184 H124 L149 178 L155 157 M168 157 L178 184 H195 L171 178 L165 157" fill={finish.dark} />
    <path d="M146 34 H153 M146 47 H153 M146 60 H153" stroke={finish.highlight} strokeWidth="1.5" opacity=".7" />
  </g>;

  if (view === 'rear') return <g filter={`url(#${ids.shadow})`}>
    <ellipse cx="160" cy="187" rx="105" ry="9" fill="#142b3c" opacity=".12" />
    <path d="M69 25 Q69 18 77 18 H243 Q251 18 251 26 L261 145 Q262 151 255 151 H65 Q58 151 59 145 Z" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <path d="M82 33 H238 L245 134 H75 Z" fill="#56616a" opacity=".55" />
    <path d="M91 45 H229 M88 52 H231 M87 59 H232 M86 66 H233" stroke="#152029" strokeWidth="2" opacity=".55" />
    <rect x="199" y="105" width="34" height="23" rx="3" fill="#131a20" />
    <rect x="205" y="111" width="9" height="5" rx="1" fill="#9aa8aa" />
    <rect x="218" y="111" width="9" height="5" rx="1" fill="#9aa8aa" />
    <path d="M102 151 L91 179 H111 L124 151 M218 151 L231 179 H211 L198 151" fill={finish.dark} />
    <rect x="145" y="149" width="30" height="8" rx="4" fill={finish.dark} />
  </g>;

  return <g filter={`url(#${ids.shadow})`}>
    <ellipse cx="160" cy="187" rx="105" ry="9" fill="#142b3c" opacity=".12" />
    <rect x="57" y="16" width="206" height="137" rx="8" fill="#12191e" stroke={finish.dark} strokeWidth="2" />
    <rect x="65" y="24" width="190" height="120" rx="3" fill={`url(#${ids.screen})`} />
    <circle cx="224" cy="47" r="15" fill="#f3dda7" opacity=".85" />
    <path d="M65 111 L112 69 L151 108 L186 73 L255 127 V144 H65 Z" fill="#758b84" opacity=".9" />
    <path d="M65 124 L128 88 L169 120 L205 94 L255 132 V144 H65 Z" fill="#596f6f" opacity=".95" />
    <path d="M65 137 H255" stroke="#ded0a5" strokeWidth="2" opacity=".55" />
    <path d="M151 153 L144 174 H124 L157 170 L163 153 M170 153 L176 174 H197 L164 170 L158 153" fill={finish.dark} />
    <path d="M123 178 H197" stroke={finish.dark} strokeWidth="4" strokeLinecap="round" />
  </g>;
}

function Earbuds({ view, finish, ids }) {
  if (view === 'side') return <g filter={`url(#${ids.shadow})`}>
    <ellipse cx="160" cy="186" rx="91" ry="9" fill="#142b3c" opacity=".12" />
    <path d="M78 111 Q83 76 116 73 H213 Q242 79 245 111 L239 132 Q236 144 222 144 H101 Q83 142 78 126 Z" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <path d="M90 109 Q96 94 118 92 H210 Q229 94 234 109" fill="none" stroke={finish.highlight} strokeWidth="3" opacity=".75" />
    <path d="M139 144 H181" stroke={finish.dark} strokeWidth="4" strokeLinecap="round" />
    <circle cx="160" cy="124" r="3" fill="#82938d" />
  </g>;

  if (view === 'rear') return <g filter={`url(#${ids.shadow})`}>
    <ellipse cx="160" cy="187" rx="91" ry="9" fill="#142b3c" opacity=".12" />
    <path d="M77 87 Q81 68 104 68 H216 Q239 70 243 90 L237 142 Q235 151 224 151 H96 Q84 150 82 140 Z" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <path d="M91 85 Q160 98 229 85" fill="none" stroke={finish.dark} strokeWidth="3" opacity=".6" />
    <path d="M148 151 V162 Q148 169 155 169 H165 Q172 169 172 162 V151" fill="#151d22" stroke={finish.dark} strokeWidth="2" />
    <path d="M101 73 H219" stroke={finish.highlight} strokeWidth="2" opacity=".6" />
    <circle cx="111" cy="123" r="3" fill="#798982" />
    <circle cx="209" cy="123" r="3" fill="#798982" />
  </g>;

  return <g filter={`url(#${ids.shadow})`}>
    <ellipse cx="160" cy="186" rx="94" ry="9" fill="#142b3c" opacity=".12" />
    <path d="M96 26 Q96 12 111 12 H209 Q224 12 224 26 V94 H96 Z" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <path d="M104 40 Q160 56 216 40" fill="none" stroke={finish.highlight} strokeWidth="2" opacity=".7" />
    <path d="M85 91 Q87 74 108 72 H212 Q234 74 236 94 L230 149 Q228 160 216 160 H105 Q92 159 90 147 Z" fill={`url(#${ids.finish})`} stroke={finish.dark} strokeWidth="2" />
    <path d="M101 105 Q160 121 220 105" fill="none" stroke={finish.dark} strokeWidth="2" opacity=".45" />
    <path d="M114 50 C108 46 106 40 110 35 C114 30 121 32 124 38 L129 62 Q130 68 125 70 Q120 70 118 65 Z" fill={finish.highlight} stroke={finish.dark} strokeWidth="1.5" />
    <circle cx="117" cy="41" r="4" fill="#536671" />
    <path d="M190 50 C196 46 198 40 194 35 C190 30 183 32 180 38 L175 62 Q174 68 179 70 Q184 70 186 65 Z" fill={finish.highlight} stroke={finish.dark} strokeWidth="1.5" />
    <circle cx="187" cy="41" r="4" fill="#536671" />
    <path d="M145 151 V156 H175 V151" fill="none" stroke="#708080" strokeWidth="2" />
  </g>;
}

export default function KeduElectronicsProductVisual({ productId, title, colour, view }) {
  const finish = finishFor(colour);
  const prefix = productId.replace(/[^a-z0-9]/gi, '');
  const ids = { finish: `${prefix}-finish`, screen: `${prefix}-screen`, shadow: `${prefix}-shadow` };
  const viewLabel = ELECTRONICS_VIEW_OPTIONS[productId]?.find((option) => option.id === view)?.label || 'Front';
  const Product = productId === 'demo-smartphone' ? Phone : productId === 'demo-laptop' ? Laptop : productId === 'demo-smart-tv' ? Television : Earbuds;

  return <svg
    className={styles.productRender}
    viewBox="0 0 320 210"
    role="img"
    aria-label={`${title}, ${colour} finish, ${viewLabel.toLowerCase()} illustrative view`}
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id={ids.finish} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={finish.highlight} />
        <stop offset=".28" stopColor={finish.light} />
        <stop offset=".62" stopColor={finish.mid} />
        <stop offset="1" stopColor={finish.dark} />
      </linearGradient>
      <linearGradient id={ids.screen} x1=".1" y1="0" x2=".9" y2="1">
        <stop offset="0" stopColor="#6c9ba9" />
        <stop offset=".48" stopColor="#284b6a" />
        <stop offset="1" stopColor="#111e33" />
      </linearGradient>
      <filter id={ids.shadow} x="-35%" y="-25%" width="170%" height="175%">
        <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#203b4c" floodOpacity=".15" />
      </filter>
    </defs>
    <Product view={view === 'photo' ? (productId === 'demo-laptop' ? 'open' : productId === 'demo-earbuds' ? 'open' : 'front') : view} finish={finish} ids={ids} />
  </svg>;
}
