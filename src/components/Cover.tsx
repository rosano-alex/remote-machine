import { profile } from '../data/resume'
import { SecretIdentity } from './SecretIdentity'

export function Cover() {
  return (
    <header className="cover" id="top">
      <div className="cover__inner">
        <div className="cover__copy">
          <div className="cover__meta">
            <span className="cover__corner">
              <strong>No. 1</strong>
              <small>Nov 2026</small>
            </span>
            <span className="cover__stamp">{profile.location}</span>
          </div>

          <h1 className="cover__title">
            <span>{profile.firstName}</span>
            <span>{profile.lastName}</span>
          </h1>

          <p className="cover__banner">{profile.title}</p>

          <p className="bubble cover__bubble">{profile.tagline}</p>

          <div className="cover__actions">
            <a className="btn btn--primary" href="#issues">
              Read the issues
            </a>
            <a className="btn" href={`mailto:${profile.email}`}>
              Hire me
            </a>
          </div>
        </div>

        <SecretIdentity />
      </div>
    </header>
  )
}
