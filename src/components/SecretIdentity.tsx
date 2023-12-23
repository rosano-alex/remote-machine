/** The cover art. The hero PNG carries its own red disc. */
export function SecretIdentity() {
  return (
    <div className="identity">
      <div className="identity__stage">
        <img
          className="identity__hero"
          src="/hero.png"
          alt="Comic-book superhero in a red suit giving a thumbs up"
          width={1296}
          height={1400}
        />
      </div>
    </div>
  )
}
