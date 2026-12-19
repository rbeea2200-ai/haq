function face(e,w){e=e||'base';const closed=e==='laugh'||e==='win',wide=e==='surprised'||e==='shock';
const eye=x=>closed?`<path d="M${x-8} 56 Q${x} 48 ${x+8} 56" stroke="#263D3A" stroke-width="3.5" fill="none" stroke-linecap="round"/>`:
`<circle cx="${x}" cy="55" r="${wide?9:6.5}" fill="#fff" stroke="#263D3A" stroke-width="2"/><circle cx="${x+(e==='think'?3:0)}" cy="${e==='think'?52:55}" r="${wide?4:3.5}" fill="#263D3A"/>`;
const brow=e==='think'?`<path d="M30 40 L50 44" stroke="#263D3A" stroke-width="4" stroke-linecap="round"/><path d="M66 36 Q74 32 82 38" stroke="#263D3A" stroke-width="4" fill="none" stroke-linecap="round"/>`:
 wide?`<path d="M30 38 Q40 30 50 38 M64 38 Q74 30 84 38" stroke="#263D3A" stroke-width="4" fill="none" stroke-linecap="round"/>`:`<path d="M30 43 Q40 39 50 43 M64 43 Q74 39 84 43" stroke="#263D3A" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const mouth={base:'<path d="M42 80 Q58 90 78 74" stroke="#263D3A" stroke-width="4" fill="none" stroke-linecap="round"/>',
 laugh:'<path d="M38 72 Q58 104 82 72 Z" fill="#263D3A"/><path d="M48 86 Q58 96 70 86 Q58 82 48 86Z" fill="#FFB4C8"/>',
 win:'<path d="M36 70 Q58 106 84 70 Z" fill="#263D3A"/><path d="M47 87 Q58 98 72 87 Q58 82 47 87Z" fill="#FFB4C8"/>',
 surprised:'<ellipse cx="58" cy="85" rx="8" ry="10" fill="#263D3A"/>',
 think:'<path d="M46 84 L70 80" stroke="#263D3A" stroke-width="4" stroke-linecap="round"/>',
 shock:'<path d="M44 90 Q58 74 74 90 Q58 84 44 90Z" fill="#263D3A"/>'}[e];
const extra=e==='win'?'<text x="4" y="24" font-size="20">⭐</text><text x="92" y="22" font-size="20">🎉</text>':e==='think'?'<text x="92" y="30" font-size="22">💭</text>':e==='shock'?'<text x="4" y="30" font-size="18">💦</text>':'';
return `<svg viewBox="0 0 120 130" width="${w||90}" height="${(w||90)*1.08}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="شخصية حق الضحك"><path d="M8 130 Q10 104 38 100 L82 100 Q110 104 112 130Z" fill="#B9C3CF"/><rect x="48" y="88" width="24" height="16" rx="7" fill="#C98F5E"/>
<ellipse cx="58" cy="62" rx="40" ry="42" fill="#D9A06B"/><ellipse cx="18" cy="64" rx="7" ry="11" fill="#D9A06B"/><ellipse cx="98" cy="64" rx="7" ry="11" fill="#D9A06B"/>
<path d="M14 46 Q16 6 58 6 Q100 6 102 46 Q58 30 14 46Z" fill="#1d1d1d"/><path d="M12 46 Q58 26 118 52 Q116 60 100 52 Q58 40 14 52Z" fill="#111"/>
<circle cx="58" cy="22" r="9" fill="#FF8A65"/><path d="M53 22 Q58 28 63 22" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
${brow}${eye(40)}${eye(76)}<path d="M58 62 Q64 72 56 74" stroke="#B57A4A" stroke-width="3" fill="none" stroke-linecap="round"/>${mouth}${extra}</svg>`}
