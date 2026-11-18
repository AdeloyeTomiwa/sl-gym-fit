import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Container } from '../components/ui'
import { PublicBreadcrumbs } from '../components/seo'
import { BrandWordmark } from '../components/brand-wordmark'
import { brand } from '../config/branding'

const links = [
  ['/branches', 'Branches'],
  ['/plans', 'Memberships'],
  ['/classes', 'Classes'],
  ['/trainers', 'Trainers'],
  ['/personal-training', 'Personal training'],
  ['/about', 'About'],
  ['/faq', 'FAQ'],
  ['/contact', 'Contact'],
]
export function PublicLayout() {
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-screen bg-[#f8f6ef]">
      <a className="ds-skip" href="#main-content">
        Skip to content
      </a>
      <header className="public-header">
        <Container className="flex items-center justify-between gap-5 py-4">
          <Link className="public-logo" to="/" onClick={() => setOpen(false)}>
            <img src="/brand/sl-gym-mark.png" alt="" />
            <BrandWordmark />
          </Link>
          <button
            className="public-menu"
            aria-expanded={open}
            aria-controls="public-menu"
            onClick={() => setOpen(!open)}
          >
            Menu
          </button>
          <nav
            id="public-menu"
            className={`public-nav ${open ? 'is-open' : ''}`}
            aria-label="Public navigation"
          >
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} onClick={() => setOpen(false)}>
                {label}
              </NavLink>
            ))}
            <Link
              className="public-login"
              to="/login"
              onClick={() => setOpen(false)}
            >
              Log in
            </Link>
            <Link
              className="public-join"
              to="/plans"
              onClick={() => setOpen(false)}
            >
              Join now
            </Link>
          </nav>
        </Container>
      </header>
      <main id="main-content" tabIndex={-1}>
        <Container className="public-page">
          <PublicBreadcrumbs />
          <Outlet />
        </Container>
      </main>
      <footer className="public-footer">
        <Container className="grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Link className="public-logo text-white" to="/">
              <img src="/brand/sl-gym-mark.png" alt="" />
              <BrandWordmark />
            </Link>
            <p className="mt-4 max-w-sm text-violet-100">
              Gym memberships, energetic classes and helpful coaches for
              stronger everyday living.
            </p>
          </div>
          <div>
            <strong>Explore</strong>
            <Link to="/branches">Branches</Link>
            <Link to="/plans">Memberships</Link>
            <Link to="/classes">Classes</Link>
            <Link to="/trainers">Trainers</Link>
          </div>
          <div>
            <strong>Support</strong>
            <Link to="/faq">FAQ</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/login">Member login</Link>
            <Link to="/register">Create an account</Link>
            <a href={`tel:${brand.contactPhoneHref}`}>
              {brand.contactPhoneDisplay}
            </a>
            <a href={`mailto:${brand.contactEmail}`}>{brand.contactEmail}</a>
          </div>
          <div>
            <strong>Legal</strong>
            <Link to="/privacy">Privacy policy</Link>
            <Link to="/terms">Terms and conditions</Link>
            <Link to="/cookies">Cookie policy</Link>
            <Link to="/refund-policy">Refund policy</Link>
          </div>
        </Container>
        <Container className="border-t border-white/15 py-5 text-sm text-violet-100">
          © {new Date().getFullYear()} {brand.productName}. Built for movement
          in Nigeria.
        </Container>
      </footer>
    </div>
  )
}
