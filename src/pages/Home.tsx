import { Link } from 'react-router'
import { journey, profile } from '../content.ts'
import { usePageTitle } from '../lib/usePageTitle.ts'

export default function Home() {
  usePageTitle()
  return (
    <div className="home">
      <section className="home-hero" aria-labelledby="home-name">
        <img
          className="home-photo"
          src={`${import.meta.env.BASE_URL}${profile.photo.src}`}
          alt={profile.photo.alt}
          width={profile.photo.width}
          height={profile.photo.height}
        />
        <div>
          <h1 id="home-name">{profile.name}</h1>
          <p className="home-headline">{profile.shortHeadline}</p>
          <p>{profile.location}</p>
        </div>
      </section>

      <section className="start-card" aria-labelledby="start-title">
        <h2 id="start-title">Where would you like to start?</h2>
        <ul className="start-options" role="list">
          <li>
            <Link className="start-option" to="/timeline">
              <span className="start-option-title">Career timeline</span>
              <span>{journey.map((l) => l.country).join(' → ')}, job by job (and car by car).</span>
            </Link>
          </li>
          <li>
            <Link className="start-option" to="/cv">
              <span className="start-option-title">CV</span>
              <span>Everything on one printable page.</span>
            </Link>
          </li>
          <li>
            <Link className="start-option" to="/play">
              <span className="start-option-title">3D road trip</span>
              <span>Walk and jump through my career, island by island.</span>
            </Link>
          </li>
        </ul>
      </section>
    </div>
  )
}
