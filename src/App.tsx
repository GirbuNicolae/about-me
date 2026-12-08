import { Route, Routes, useLocation } from 'react-router'
import { RouteFocus } from './components/RouteFocus.tsx'
import { SiteFooter } from './components/SiteFooter.tsx'
import { SiteHeader } from './components/SiteHeader.tsx'
import Cv from './pages/Cv.tsx'
import Home from './pages/Home.tsx'
import NotFound from './pages/NotFound.tsx'
import Timeline from './pages/Timeline.tsx'

export default function App() {
  // Home is the full-window game: no page margins, and the header floats over the game.
  const home = useLocation().pathname === '/'
  return (
    <>
      <SiteHeader overlay={home} />
      <main id="main" tabIndex={-1} className={home ? 'main-full' : undefined}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/timeline" element={<Timeline />} />
          <Route path="/cv" element={<Cv />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <SiteFooter />
      <RouteFocus />
    </>
  )
}
