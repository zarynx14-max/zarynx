import type { Metadata } from 'next'
import { Cloud, Wallet, Wifi, Gamepad2, Activity } from 'lucide-react'
import { siteConfig } from '@/lib/config'
import {
  ToolBreadcrumb, ToolHeader,
  ToolExplanation, ToolHowTo, ToolFaq, ToolRelated,
  ToolLayout, ToolSection,
} from '@/components/tool'
import { CloudGamingCostCalculatorClient } from './CloudGamingCostCalculatorClient'

export const metadata: Metadata = {
  title: `Cloud Gaming Cost Calculator — Cloud vs Gaming PC | ${siteConfig.name}`,
  description:
    'Free cloud gaming cost calculator. Compare GeForce NOW, Xbox Cloud Gaming, PlayStation Plus Premium and Luna with buying a gaming PC, with monthly hour limits and extra hours counted.',
  openGraph: {
    title: `Cloud Gaming Cost Calculator — Cloud vs Gaming PC | ${siteConfig.name}`,
    description:
      'Is cloud gaming cheaper than a gaming PC? Enter how much you play and compare the real cost over the years. Free, no sign-up.',
    url: `${siteConfig.url}/tools/cloud-gaming-cost-calculator`,
  },
  robots: { index: true, follow: true },
}

export default function CloudGamingCostCalculatorPage() {
  return (
    <>
      <ToolBreadcrumb toolName="Cloud Gaming Cost Calculator" toolSlug="cloud-gaming-cost-calculator" />

      <ToolHeader
        name="Cloud Gaming Cost Calculator"
        description="Is cloud gaming cheaper than buying a gaming PC? Enter how much you play and compare the cost over the years, with every monthly hour limit counted."
        categoryLabel="Money Tool"
        categoryColor="blue"
        typeLabel="Calculator"
        typeColor="blue"
        updatedAt="Dec 2026"
        usersPerMonth="New"
      />

      <ToolLayout wide>
        <ToolSection>
          <CloudGamingCostCalculatorClient />
        </ToolSection>

        <ToolSection>
          <ToolExplanation
            title="The sticker price of cloud gaming is not the full price"
            paragraphs={[
              'Most cloud gaming plans look cheap per month, but many of them limit how many hours you can stream. GeForce NOW includes 100 hours a month, and Xbox Cloud Gaming now includes between 5 and 15 hours depending on your Game Pass plan. If you play more than that, you pay extra.',
              'A gaming PC costs more up front, but it has no hour limit, and you can sell it later. This calculator adds up both sides over the years you choose: the plan and any extra hours for cloud, and the price, electricity and resale value for a PC.',
            ]}
            cards={[
              { icon: Cloud, iconBg: 'rgba(80,140,255,0.1)', iconColor: 'var(--blue)', title: 'Hour limits counted', body: 'Extra hours are added to the cost, so heavy players see the real price.' },
              { icon: Wallet, iconBg: 'rgba(0,229,160,0.1)', iconColor: 'var(--mint)', title: 'PC cost in full', body: 'Price, electricity and resale value, with the point where a PC pays off.' },
              { icon: Wifi, iconBg: 'rgba(255,120,64,0.1)', iconColor: 'var(--orange)', title: 'Internet check', body: 'See if your speed is enough and how much data you would use each month.' },
            ]}
          />
        </ToolSection>

        <ToolSection>
          <ToolHowTo
            steps={[
              { title: 'Enter how you play', description: 'Choose your hours per week and how many years to compare, then pick whether you play games you own or a service\u2019s included library.' },
              { title: 'Pick the PC to compare', description: 'Choose a PC price or type your own. Open Advanced settings to change power use, electricity price and resale value.' },
              { title: 'Check your internet', description: 'Enter your download speed and the quality you want. The tool tells you if it is enough and how much data you would use.' },
              { title: 'Read your result', description: 'See whether cloud or a PC costs less, when a PC pays off, and the cost of every service below the result.' },
            ]}
          />
        </ToolSection>

        <ToolSection last>
          <ToolFaq
            items={[
              { question: 'Is cloud gaming cheaper than a gaming PC?', answer: 'For light players it often is. A mid-range PC costs a lot up front, while a plan costs about $10 to $20 a month. The more you play, the closer the two get, because most plans limit hours each month and charge for more. Enter your own hours to see where you land.' },
              { question: 'What are the monthly hour limits?', answer: 'GeForce NOW Performance and Ultimate include 100 hours a month, and extra time is sold in 15-hour blocks. Xbox Cloud Gaming includes 15 hours with Game Pass Ultimate, 10 with Premium and 5 with Essential, and extra time comes in prepaid packs. PlayStation Plus Premium and Amazon Luna list no monthly hour limit.' },
              { question: 'Do I still have to buy games for cloud gaming?', answer: 'It depends on the service. GeForce NOW streams games you already own on stores like Steam and Epic, so you still buy your games. Xbox, PlayStation and Luna stream games from their own libraries, and the games are included while you subscribe. Use the game options above to compare them fairly.' },
              { question: 'How fast does my internet need to be?', answer: 'The tool assumes about 25 Mbps for 1080p, 35 Mbps for 1440p and 65 Mbps for 4K. A wired connection is steadier than Wi-Fi. Cloud gaming also uses a lot of data, often more than 10 GB an hour, so check that your plan has no data cap.' },
              { question: 'Why does the PC cost include electricity and resale value?', answer: 'A PC uses power every hour you play, and you can sell it later. Adding both gives a fairer total than the price tag alone. You can change both numbers in Advanced settings.' },
              { question: 'How up to date are the plan prices?', answer: 'The US prices and hour limits were last checked in December 2026. Cloud gaming plans change often, and some Xbox pack prices are introductory, so confirm the current price with the service before you subscribe.' },
            ]}
          />
        </ToolSection>
      </ToolLayout>

      <ToolRelated tools={[
        { name: 'Game Pass Calculator', description: 'Find the Game Pass plan that saves you the most money', slug: 'game-pass-calculator', icon: Gamepad2, iconBg: 'rgba(80,140,255,0.1)', iconColor: 'var(--blue)' },
        { name: 'PC Bottleneck Calculator', description: 'Find out if your CPU or GPU is holding back your gaming performance', slug: 'pc-bottleneck-calculator', icon: Cloud, iconBg: 'rgba(0,229,160,0.1)', iconColor: 'var(--mint)' },
        { name: 'Reaction Speed Test', description: 'Test your reaction time and see how you compare to other gamers', slug: 'reaction-speed-test', icon: Activity, iconBg: 'rgba(255,120,64,0.1)', iconColor: 'var(--orange)' },
      ]} />
    </>
  )
}
