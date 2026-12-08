import { Route, Routes } from 'react-router'
import { profile } from './content.ts'

function Home() {
  return (
    <>
      <h1>{profile.name}</h1>
      <p>{profile.headline}</p>
      <p>The site is under construction. A 3D road trip through my career is on its way.</p>
    </>
  )
}

function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p>
        <a href={import.meta.env.BASE_URL}>Go to the home page</a>
      </p>
    </>
  )
}

export default function App() {
  return (
    <main id="main">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </main>
  )
}
