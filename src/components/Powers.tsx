import { skills, profile } from '../data/resume'
import { CaptionBox } from './CaptionBox'

export function Powers() {
  return (
    <section className="page page--powers" id="powers" aria-labelledby="powers-title">
      <h2 className="page__title" id="powers-title">
        Powers &amp; abilities
      </h2>

      <div className="powers">
        <article className="panel panel--tilt-left">
          <CaptionBox>The everyday arsenal</CaptionBox>
          <h3 className="panel__heading">Application &amp; front-end</h3>
          <ul className="tags tags--big">
            {skills.frontend.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </article>

        <article className="panel panel--tilt-right">
          <CaptionBox>Signature move: one codebase, every screen</CaptionBox>
          <h3 className="panel__heading">Mobile &amp; cross-platform</h3>
          <ul className="tags">
            {skills.mobile.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </article>

        <article className="panel panel--tilt-right">
          <CaptionBox>Commands a team of agents</CaptionBox>
          <h3 className="panel__heading">AI-assisted engineering &amp; agent systems</h3>
          <ul className="tags">
            {skills.ai.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </article>

        <article className="panel panel--tilt-left">
          <CaptionBox>Makes every other engineer faster</CaptionBox>
          <h3 className="panel__heading">Developer platform &amp; experience</h3>
          <ul className="tags">
            {skills.platform.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </article>

        <article className="panel panel--tilt-left">
          <CaptionBox>Standard-issue utility belt</CaptionBox>
          <h3 className="panel__heading">Platform, data &amp; infrastructure</h3>
          <ul className="tags">
            {skills.infrastructure.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </article>

        <aside className="panel panel--ink powers__base">
          <h3 className="panel__heading">Base of operations</h3>
          <p>
            {profile.location}. Hands-on with React Native, TypeScript, React, GraphQL and state
            management. Brings practical leadership across product, design, backend and engineering
            teams, translating complex systems into durable user experiences.
          </p>
        </aside>
      </div>
    </section>
  )
}
