import { Link } from 'react-router'

/** While the 3D world downloads: a bar (it can't measure a script's progress, so it just runs) and a way out. */
export function PlayLoading() {
  return (
    <div className="play-loading">
      <output>Loading the 3D world (about 1 MB)…</output>
      <div className="play-loading-bar" aria-hidden="true">
        <div />
      </div>
      <Link to="/timeline">Read the timeline instead</Link>
    </div>
  )
}
