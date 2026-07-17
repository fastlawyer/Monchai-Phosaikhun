import React from "react";

export function TriThepLogo({ className = "w-14 h-14" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 500 500"
      className={`${className} filter drop-shadow-md`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Rich Gold Gradient */}
        <linearGradient id="triGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF1C5" />
          <stop offset="30%" stopColor="#D4AF37" />
          <stop offset="70%" stopColor="#AA7C11" />
          <stop offset="100%" stopColor="#F3E5AB" />
        </linearGradient>

        {/* Deep Navy/Royal Blue Gradient */}
        <linearGradient id="triNavy" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0B1A30" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>

        {/* Outer Shadow */}
        <filter id="softShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#000000" floodOpacity="0.25" />
        </filter>
      </defs>

      {/* Dark Royal Blue Background Circle */}
      <circle cx="250" cy="250" r="230" fill="url(#triNavy)" />

      {/* Outer Gold Ring */}
      <circle
        cx="250"
        cy="250"
        r="220"
        fill="none"
        stroke="url(#triGold)"
        strokeWidth="12"
        strokeLinecap="round"
      />

      {/* Inner Gold Accent Ring */}
      <circle
        cx="250"
        cy="250"
        r="205"
        fill="none"
        stroke="url(#triGold)"
        strokeWidth="3"
        strokeDasharray="8 6"
        opacity="0.8"
      />

      {/* 3 SPEARS / TRIDENT (ตรีเทพ) */}
      <g stroke="url(#triGold)" strokeWidth="6" strokeLinecap="round" fill="none">
        {/* Middle Spear Shaft */}
        <line x1="250" y1="400" x2="250" y2="70" />
        {/* Left Angled Spear Shaft */}
        <line x1="250" y1="400" x2="165" y2="105" />
        {/* Right Angled Spear Shaft */}
        <line x1="250" y1="400" x2="335" y2="105" />
      </g>

      {/* Spearheads (Polygon Heads) */}
      <g fill="url(#triGold)" stroke="url(#triGold)" strokeWidth="2">
        {/* Middle Spearhead */}
        <path d="M 250 35 L 268 85 L 250 75 L 232 85 Z" />
        <line x1="250" y1="35" x2="250" y2="75" stroke="#0B1A30" strokeWidth="2" />

        {/* Left Spearhead (rotated slightly to align with shaft) */}
        <g transform="rotate(-18, 165, 105)">
          <path d="M 165 65 L 183 115 L 165 105 L 147 115 Z" />
          <line x1="165" y1="65" x2="165" y2="105" stroke="#0B1A30" strokeWidth="2" />
        </g>

        {/* Right Spearhead (rotated slightly to align with shaft) */}
        <g transform="rotate(18, 335, 105)">
          <path d="M 335 65 L 353 115 L 335 105 L 317 115 Z" />
          <line x1="335" y1="65" x2="335" y2="105" stroke="#0B1A30" strokeWidth="2" />
        </g>
      </g>

      {/* BALANCE SCALE OF JUSTICE */}
      <g>
        {/* Main horizontal curved beam of the scale */}
        <path
          d="M 130 190 Q 250 145 370 190"
          fill="none"
          stroke="url(#triGold)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Central pillar block connection */}
        <rect x="242" y="145" width="16" height="20" rx="4" fill="url(#triGold)" />

        {/* Left Scale Strings */}
        <line x1="130" y1="190" x2="105" y2="280" stroke="url(#triGold)" strokeWidth="3" />
        <line x1="130" y1="190" x2="155" y2="280" stroke="url(#triGold)" strokeWidth="3" />
        {/* Left Scale Pan */}
        <path
          d="M 95 280 L 165 280 Q 130 300 95 280"
          fill="url(#triGold)"
          stroke="url(#triGold)"
          strokeWidth="2"
        />

        {/* Right Scale Strings */}
        <line x1="370" y1="190" x2="345" y2="280" stroke="url(#triGold)" strokeWidth="3" />
        <line x1="370" y1="190" x2="395" y2="280" stroke="url(#triGold)" strokeWidth="3" />
        {/* Right Scale Pan */}
        <path
          d="M 335 280 L 405 280 Q 370 300 335 280"
          fill="url(#triGold)"
          stroke="url(#triGold)"
          strokeWidth="2"
        />
      </g>

      {/* LIONS (Stylized guard lion silhouettes facing each other) */}
      <g fill="url(#triGold)" transform="translate(0, 5)">
        {/* Left Lion */}
        <path d="M 150 380 C 150 350, 160 330, 180 330 C 185 330, 195 340, 200 345 C 205 350, 210 345, 215 340 C 220 335, 222 342, 220 350 C 218 358, 210 365, 205 370 C 212 372, 215 380, 210 395 C 208 400, 200 405, 195 405 C 190 405, 185 395, 180 395 C 175 395, 160 405, 150 405 C 145 405, 142 395, 145 385 Z" />
        <path d="M 160 380 L 155 420 L 165 420 L 170 390 Z" />
        <path d="M 185 380 L 190 420 L 200 420 L 195 390 Z" />
        {/* Tail */}
        <path d="M 150 390 Q 130 380 140 350 Q 145 340 142 335" fill="none" stroke="url(#triGold)" strokeWidth="4" />

        {/* Right Lion (Mirror of Left Lion) */}
        <g transform="translate(500, 0) scale(-1, 1)">
          <path d="M 150 380 C 150 350, 160 330, 180 330 C 185 330, 195 340, 200 345 C 205 350, 210 345, 215 340 C 220 335, 222 342, 220 350 C 218 358, 210 365, 205 370 C 212 372, 215 380, 210 395 C 208 400, 200 405, 195 405 C 190 405, 185 395, 180 395 C 175 395, 160 405, 150 405 C 145 405, 142 395, 145 385 Z" />
          <path d="M 160 380 L 155 420 L 165 420 L 170 390 Z" />
          <path d="M 185 380 L 190 420 L 200 420 L 195 390 Z" />
          <path d="M 150 390 Q 130 380 140 350 Q 145 340 142 335" fill="none" stroke="url(#triGold)" strokeWidth="4" />
        </g>
      </g>

      {/* OPEN LAW BOOK AT THE BOTTOM */}
      <g>
        {/* Base shadow/book back */}
        <path
          d="M 170 435 Q 250 415 330 435 L 330 415 Q 250 395 170 415 Z"
          fill="url(#triGold)"
          opacity="0.9"
        />
        {/* Left Page */}
        <path
          d="M 175 410 Q 212 395 248 405 L 248 430 Q 212 420 175 435 Z"
          fill="#FFFBF0"
          stroke="url(#triGold)"
          strokeWidth="3"
        />
        {/* Right Page */}
        <path
          d="M 325 410 Q 288 395 252 405 L 252 430 Q 288 420 325 435 Z"
          fill="#FFFBF0"
          stroke="url(#triGold)"
          strokeWidth="3"
        />
        {/* Spine divider */}
        <line x1="250" y1="403" x2="250" y2="431" stroke="url(#triGold)" strokeWidth="3" />
        
        {/* Minor lines on pages (representing law text lines) */}
        <path d="M 190 418 Q 210 410 230 414" fill="none" stroke="#AA7C11" strokeWidth="1.5" opacity="0.6" />
        <path d="M 190 425 Q 210 417 230 421" fill="none" stroke="#AA7C11" strokeWidth="1.5" opacity="0.6" />
        <path d="M 270 414 Q 290 410 310 418" fill="none" stroke="#AA7C11" strokeWidth="1.5" opacity="0.6" />
        <path d="M 270 421 Q 290 417 310 425" fill="none" stroke="#AA7C11" strokeWidth="1.5" opacity="0.6" />
      </g>
    </svg>
  );
}
