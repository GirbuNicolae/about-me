import { Link } from 'react-router'
import { usePageTitle } from '../lib/usePageTitle.ts'

export default function NotFound() {
  usePageTitle('Page not found')
  return (
    <>
      <h1>Page not found</h1>
      <p>
        <Link to="/">Go to the home page</Link>
      </p>
    </>
  )
}
