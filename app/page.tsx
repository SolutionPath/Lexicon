'use client'

import dynamic from 'next/dynamic'

const Game = dynamic(() => import('@/components/Game.jsx'), {
  ssr: false,
})

export default function Home() {
  return <Game />
}
