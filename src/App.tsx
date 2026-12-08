import { Link, Route, Routes } from 'react-router'
import { profile } from './content.ts'
import Cv from './pages/Cv.tsx'

function Home() {
  return (
    <>
      <h1>{profile.name}</h1>
      <p>{profile.shortHeadline}</p>
      <p>
        <Link to="/cv">View CV</Link>
      </p>
      <p>The site is under construction. A 3D road trip through my career is on its way.</p>
    </>
  )
}

function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p>
        <Link to="/">Go to the home page</Link>
      </p>
    </>
  )
}

export default function App() {
  return (
    <main id="main">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/cv" element={<Cv />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </main>
  )
}
