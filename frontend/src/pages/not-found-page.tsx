import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <main className="not-found-page" id="main-content">
      <p>404 · Page not found</p>
      <h1>This page has moved out of range.</h1>
      <p>
        The address may be incorrect or the page may no longer exist. Return to
        the SL Gym/FIT website and continue from there.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link className="ds-link-button bg-white text-violet-950" to="/">
          Return home
        </Link>
        <Link
          className="ds-link-button border border-white/30 text-white"
          to="/contact"
        >
          Contact us
        </Link>
      </div>
    </main>
  )
}
