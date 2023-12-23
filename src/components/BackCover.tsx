import { profile } from '../data/resume'
import { CaptionBox } from './CaptionBox'

export function BackCover() {
  return (
    <footer className="page page--back" id="contact" aria-labelledby="contact-title">
      <p className="back__continued" aria-hidden="true">
        To be continued...
      </p>

      <article className="panel back__panel">
        <CaptionBox>Next issue: yours</CaptionBox>
        <h2 className="panel__heading" id="contact-title">
          Have a product that needs to ship on every screen, and a team that needs someone to lead it there?
        </h2>
        <dl className="contact">
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </dd>
          </div>
          <div>
            <dt>Phone</dt>
            <dd>
              <a href={profile.phoneHref}>{profile.phone}</a>
            </dd>
          </div>
          <div>
            <dt>Web</dt>
            <dd>
              <a href={profile.websiteHref}>{profile.website}</a>
            </dd>
          </div>
          <div>
            <dt>GitHub</dt>
            <dd>
              <a href={profile.githubHref}>{profile.github}</a>
            </dd>
          </div>
          <div>
            <dt>LinkedIn</dt>
            <dd>
              <a href={profile.linkedinHref}>{profile.linkedin}</a>
            </dd>
          </div>
          <div>
            <dt>Base</dt>
            <dd>{profile.location}</dd>
          </div>
        </dl>
        <a className="btn btn--primary" href={`mailto:${profile.email}`}>
          Send a signal
        </a>
      </article>

      <p className="back__print">{profile.name}, Issue No. 1. Printed in Chickamauga, 2026.</p>
    </footer>
  )
}
