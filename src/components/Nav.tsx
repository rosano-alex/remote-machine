import { profile } from '../data/resume'

export function Nav() {
  return (
    <nav className="nav" aria-label="Sections">
      <a className="nav__brand" href="#top">
        {profile.name}
        <span className="nav__issue">No. 1</span>
      </a>
      <ul className="nav__links">
        <li>
          <a href="#powers">Powers</a>
        </li>
        <li>
          <a href="#issues">Issues</a>
        </li>
        <li>
          <a href="#contact">Contact</a>
        </li>
      </ul>
    </nav>
  )
}
