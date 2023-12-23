import { Nav } from '../components/Nav'
import { Cover } from '../components/Cover'
import { Powers } from '../components/Powers'
import { Issues } from '../components/Issues'
import { BackCover } from '../components/BackCover'

export default function Page() {
  return (
    <>
      <a className="skip-link" href="#issues">
        Skip to the issues
      </a>
      <Nav />
      <main>
        <Cover />
        <Powers />
        <Issues />
        <BackCover />
      </main>
    </>
  )
}
