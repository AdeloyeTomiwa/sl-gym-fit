import { Link } from 'react-router-dom'
import { SparkleIcon } from '../components/public/site-icons'

export function NotFoundPage() {
  return (
    <main className="not-found-page" id="main-content">
      <SparkleIcon className="not-found-spark" />
      <p>404 · Page not found</p>
      <h1>This page has moved out of range.</h1>
      <p>
        The address may be incorrect or the page may no longer exist. Return to
        the SL Gym/FIT website and continue from there.
      </p>
      <div className="not-found-actions">
        <Link className="site-btn" to="/">
          Return home
        </Link>
        <Link className="site-btn site-btn-ghost" to="/contact">
          Contact us
        </Link>
      </div>
    </main>
  )
}
