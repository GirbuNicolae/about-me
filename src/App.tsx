import { Route, Routes } from 'react-router'
import { ChatDialog } from './components/ChatDialog.tsx'
import { RouteFocus } from './components/RouteFocus.tsx'
import { SiteFooter } from './components/SiteFooter.tsx'
import { SiteHeader } from './components/SiteHeader.tsx'
import Cv from './pages/Cv.tsx'
import Home from './pages/Home.tsx'
import NotFound from './pages/NotFound.tsx'
import Timeline from './pages/Timeline.tsx'

export default function App() {
  return (
    <>
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/timeline" element={<Timeline />} />
          <Route path="/cv" element={<Cv />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <SiteFooter />
      <ChatDialog />
      <RouteFocus />
    </>
  )
}
