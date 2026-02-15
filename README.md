# Lexicon - Word Search Game

A modern, feature-rich word search puzzle game built with Next.js 15 and React 19.

## Features

- 🎮 **1000+ Words** across 5 difficulty tiers
- 🎨 **5 Beautiful Themes** with dynamic gradients
- 🔊 **Web Audio API Sound System** - No external files needed
- 📅 **Daily Challenges** with seeded random generation
- ⚡ **Cascade Mode** - Letters fall and refill when words are found
- 🏆 **XP & Leveling System** with achievements
- 📊 **Statistics Tracking** and best scores
- ⏱️ **Timer Mode** for extra challenge
- 📱 **Fully Responsive** - Desktop and mobile optimized
- ✨ **Particle Effects & Animations**
- 🔐 **Password Protected** (password: niko)

## Game Modes

- **Classic**: Traditional word search - found words stay highlighted
- **Cascade**: Found words disappear and new letters fall down
- **Timed**: Race against the clock

## Difficulty Levels

- Easy (7×7, 5 words)
- Medium (9×9, 7 words)
- Hard (11×11, 8 words)
- Expert (12×12, 10 words)
- Master (14×14, 11 words)

## Tech Stack

- **Framework**: Next.js 15.5.11
- **React**: 19.0.0
- **TypeScript**: 5.6.0
- **Styling**: Inline styles with CSS-in-JS
- **Sound**: Web Audio API (no external dependencies)
- **Deployment**: Vercel

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## Deployment to Vercel

### Option 1: Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Option 2: Vercel Dashboard

1. Push to GitHub
2. Import project in Vercel dashboard
3. Deploy

### Password Protection

The entire site is password-protected via middleware. Password: **niko**

Password is set in:
- `middleware.ts`
- `app/api/auth/route.ts`

## Project Structure

```
lexicon-game/
├── app/
│   ├── api/auth/       # Auth API route
│   ├── auth/           # Login page
│   ├── layout.tsx      # Root layout
│   └── page.tsx        # Home page
├── components/
│   └── Game.tsx        # Main game component
├── middleware.ts       # Password protection
├── next.config.ts      # Next.js config
├── package.json
├── tsconfig.json
└── README.md
```

## Features Detail

### Sound System
- Pure Web Audio API synthesis
- No external audio files
- Includes: tick, select, found, bonus, error, complete, cascade, hint sounds

### Daily Challenge
- Same puzzle for all players each day
- Seeded random generation using date
- Hard difficulty, 8 words

### XP & Levels
- Earn XP for finding words
- Level-based progression
- Exponential XP requirements

### Achievements
- First Find
- Combo achievements (3x, 5x)
- Milestone achievements (10, 50 words)
- Perfect round (no hints used)

### Responsive Design
- Breakpoint-based layout (phone/desktop)
- Touch-optimized controls
- Proper hit targets (44px minimum)
- Swipe gesture support

## Browser Compatibility

- Chrome/Edge (recommended)
- Safari
- Firefox
- Mobile browsers (iOS Safari, Chrome Mobile)

## License

Private - Perssonify Brand

## Author

Built for Perssonify by OpenClaw AI
