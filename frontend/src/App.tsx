import { StoreProvider, useStore } from './lib/store'
import { Shell, Toast } from './Shell'
import { IntakeDrawer } from './IntakeDrawer'
import { AuthPage } from './views/AuthPage'
import Dashboard from './views/Dashboard'
import Waste from './views/Waste'
import Facility from './views/Facility'
import Optimization from './views/Optimization'
import Scenario from './views/Scenario'
import AiInsights from './views/AiInsights'
import History from './views/History'

function Views() {
  const { view } = useStore()
  switch (view) {
    case 'dashboard':
      return <Dashboard />
    case 'waste':
      return <Waste />
    case 'facility':
      return <Facility />
    case 'optimization':
      return <Optimization />
    case 'scenario':
      return <Scenario />
    case 'ai':
      return <AiInsights />
    case 'history':
      return <History />
  }
}

function Root() {
  const { intakeOpen, authOpen } = useStore()
  if (authOpen) {
    return (
      <>
        <AuthPage />
        <Toast />
      </>
    )
  }
  return (
    <>
      <div inert={intakeOpen}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
        >
          Lewati ke konten utama
        </a>
        <Shell>
          <Views />
        </Shell>
      </div>
      <IntakeDrawer />
      <Toast />
    </>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Root />
    </StoreProvider>
  )
}
