import type { Metadata } from 'next'
import { Wallet, ListChecks, Gamepad2, Monitor, Sword, Activity } from 'lucide-react'
import { siteConfig } from '@/lib/config'
import {
  ToolBreadcrumb, ToolHeader,
  ToolExplanation, ToolHowTo, ToolFaq, ToolRelated,
  ToolLayout, ToolSection,
} from '@/components/tool'
import { GamePassCalculatorClient } from './GamePassCalculatorClient'

export const metadata: Metadata = {
  title: `Game Pass Calculator — Is Xbox Game Pass Worth It? | ${siteConfig.name}`,
  description:
    'Free Game Pass calculator. Add the games you want to play and compare Essential, Premium, PC Game Pass and Ultimate against buying them. See the best plan and how much you save.',
  openGraph: {
    title: `Game Pass Calculator — Is Xbox Game Pass Worth It? | ${siteConfig.name}`,
    description:
      'Add your games and see which Xbox Game Pass plan saves you the most, or whether buying is cheaper. Free, no sign-up.',
    url: `${siteConfig.url}/tools/game-pass-calculator`,
  },
  robots: { index: true, follow: true },
}

export default function GamePassCalculatorPage() {
  return (
    <>
      <ToolBreadcrumb toolName="Game Pass Calculator" toolSlug="game-pass-calculator" />

      <ToolHeader
        name="Game Pass Calculator"
        description="Add the games you want to play. We compare all four Xbox Game Pass plans against buying them and show which plan saves you the most."
        categoryLabel="Money Tool"
        categoryColor="blue"
        typeLabel="Calculator"
        typeColor="blue"
        updatedAt="Dec 2026"
        usersPerMonth="New"
      />

      <ToolLayout wide>
        <ToolSection>
          <GamePassCalculatorClient />
        </ToolSection>

        <ToolSection>
          <ToolExplanation
            title="Game Pass is only a deal when it covers the games you play"
            paragraphs={[
              'A Game Pass plan costs the same every month, but it only saves you money for the games it actually includes. A plan with a huge library is no help if the two games you want are not in it.',
              'This calculator works from your own list. It adds up what the covered games would cost to buy, subtracts what the plan costs for the months you will stay, and tells you the difference for every plan side by side.',
            ]}
            cards={[
              { icon: Wallet, iconBg: 'rgba(0,229,160,0.1)', iconColor: 'var(--mint)', title: 'Real savings', body: 'See exactly how much you save or lose with each plan, not a guess.' },
              { icon: ListChecks, iconBg: 'rgba(80,140,255,0.1)', iconColor: 'var(--blue)', title: 'Your own games', body: 'Only the games you mark as covered count toward your savings.' },
              { icon: Gamepad2, iconBg: 'rgba(255,120,64,0.1)', iconColor: 'var(--orange)', title: 'Console or PC', body: 'Pick where you play and plans that do not fit are set aside for you.' },
            ]}
          />
        </ToolSection>

        <ToolSection>
          <ToolHowTo
            steps={[
              { title: 'Say where you play and for how long', description: 'Choose Xbox console, PC, or both, then how many months you plan to stay subscribed.' },
              { title: 'Add your games', description: 'Enter each game, its price, and whether it is in the Game Pass library, a day-one release, or not on Game Pass.' },
              { title: 'Read your best pick', description: 'See the plan that saves you the most, what you pay, and how many of your games it covers.' },
              { title: 'Compare every plan', description: 'Check the plan cards below the result to see how each plan does for your games, and what each one includes.' },
            ]}
          />
        </ToolSection>

        <ToolSection last>
          <ToolFaq
            items={[
              { question: 'Is Xbox Game Pass worth it?', answer: 'It is worth it when several of the games you want to play are included in your plan and you will play them within the months you pay for. If you play only one or two games a year, buying them is often cheaper. Add your own games to the calculator to find out.' },
              { question: 'Which Game Pass plan is best for PC?', answer: 'PC Game Pass and Ultimate are the plans most people compare for PC. PC Game Pass is cheaper and covers PC games only. Ultimate costs more and adds console games and online console play. Choose PC in the calculator to compare them for your games.' },
              { question: 'Do I keep the games if I cancel?', answer: 'No. Game Pass games are access, not ownership. When you cancel you lose access to them, and games can also leave the library while you are subscribed. Games you buy stay yours.' },
              { question: 'What is a day-one release?', answer: 'It is a new game added to Game Pass on the day it launches. Ultimate and PC Game Pass include day-one Microsoft games, while Premium adds them later. Not every new release is day one, so check the game on the Xbox Game Pass page.' },
              { question: 'Why are prices different in my country?', answer: 'Microsoft sets Game Pass prices by region and sometimes runs offers. The calculator starts with US prices. Open Edit plan prices and type the prices you see in your store.' },
              { question: 'Does the calculator convert currencies?', answer: 'No. It does not use exchange rates. Pick your currency, then enter your plan prices and game prices in that same currency.' },
              { question: 'How up to date are the plan details?', answer: 'The US prices and plan details were last checked in December 2026. Microsoft changes plans and prices often, so confirm the current price on Xbox.com before you subscribe.' },
            ]}
          />
        </ToolSection>
      </ToolLayout>

      <ToolRelated tools={[
        { name: 'PC Bottleneck Calculator', description: 'Find out if your CPU or GPU is holding back your gaming performance', slug: 'pc-bottleneck-calculator', icon: Monitor, iconBg: 'rgba(0,229,160,0.1)', iconColor: 'var(--mint)' },
        { name: 'Elden Ring Build Optimizer', description: 'Plan stats, level and weapon needs for your Elden Ring build', slug: 'elden-ring-build-optimizer', icon: Sword, iconBg: 'rgba(255,120,64,0.1)', iconColor: 'var(--orange)' },
        { name: 'Reaction Speed Test', description: 'Test your reaction time and see how you compare to other gamers', slug: 'reaction-speed-test', icon: Activity, iconBg: 'rgba(80,140,255,0.1)', iconColor: 'var(--blue)' },
      ]} />
    </>
  )
}
