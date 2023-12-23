import { issues, projects } from '../data/resume'
import { CaptionBox } from './CaptionBox'
import { Burst } from './Burst'

export function Issues() {
  return (
    <section className="page page--issues" id="issues" aria-labelledby="issues-title">
      <h2 className="page__title page__title--light" id="issues-title">
        The issues so far
      </h2>

      <div className="issues">
        {issues.map((issue) => (
          <article
            key={issue.id}
            className={`panel issue issue--${issue.accent} ${issue.wide ? 'issue--wide' : ''}`}
            aria-labelledby={`issue-${issue.id}`}
          >
            <CaptionBox className="issue__caption">{issue.caption}</CaptionBox>

            <header className="issue__head">
              <span className="issue__number" aria-hidden="true">
                #{issue.number}
              </span>
              <div>
                <h3 className="issue__title" id={`issue-${issue.id}`}>
                  {issue.title}
                </h3>
                <p className="issue__client">
                  {issue.client}
                  <span className="issue__role">{issue.role}</span>
                  <span className="issue__dates">{issue.dates}</span>
                </p>
              </div>
            </header>

            <ul className="issue__story">
              {issue.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>

            {issue.tech && (
              <ul className="tags tags--small issue__tech" aria-label="Technology used">
                {issue.tech.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}

            {issue.stat && <Burst stat={issue.stat} className="issue__burst" />}
          </article>
        ))}

        <aside className="panel panel--ink issue--wide spinoffs" aria-labelledby="spinoffs-title">
          <CaptionBox>Also on newsstands: the open-source spin-offs</CaptionBox>
          <h3 className="panel__heading" id="spinoffs-title">
            Open-source projects
          </h3>
          <ul className="spinoffs__list">
            {projects.map((p) => (
              <li key={p.name}>
                <a href={p.href}>{p.name}</a>
                <span>{p.blurb}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </section>
  )
}
