import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { PublicBreadcrumbs } from '../components/seo'
import { BrandWordmark } from '../components/brand-wordmark'
import { brand } from '../config/branding'
import {
  ArrowIcon,
  MailIcon,
  MenuIcon,
  PhoneIcon,
} from '../components/public/site-icons'

const primaryLinks = [
  ['/classes', 'Classes'],
  ['/plans', 'Memberships'],
  ['/branches', 'Locations'],
  ['/trainers', 'Trainers'],
  ['/personal-training', 'Personal training'],
  ['/about', 'About'],
] as const

const drawerExtras = [
  ['/faq', 'FAQ'],
  ['/contact', 'Contact'],
] as const

const openingHours = [
  ['Mon – Fri', '5:30am – 10pm'],
  ['Saturday', '7am – 8pm'],
  ['Sunday', '8am – 6pm'],
] as const

function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link className="site-logo" to="/" onClick={onClick}>
      <img src="/brand/sl-gym-mark.png" alt="" width="44" height="44" />
      <BrandWordmark />
    </Link>
  )
}

/** Simple light container for task pages such as the join flow. */
export function PlainPublicPage({ children }: { children: ReactNode }) {
  return (
    <div className="site-plain">
      <div className="site-wrap">
        <PublicBreadcrumbs />
        {children}
      </div>
    </div>
  )
}

export function PublicLayout() {
  const { pathname } = useLocation()
  // The menu remembers the page it was opened on, so any navigation closes it.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const setOpen = (next: boolean) => setOpenOn(next ? pathname : null)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenOn(null)
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <div className="site">
      <a className="ds-skip" href="#main-content">
        Skip to content
      </a>

      <header className={`site-nav ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="site-wrap site-nav-inner">
          <Logo onClick={close} />
          <nav className="site-nav-links" aria-label="Main navigation">
            {primaryLinks.map(([to, label]) => (
              <NavLink key={to} to={to}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="site-nav-actions">
            <Link className="site-nav-login" to="/login">
              Log in
            </Link>
            <Link className="site-btn site-btn-sm site-nav-join" to="/plans">
              Join now
            </Link>
            <button
              className="site-burger"
              type="button"
              aria-expanded={open}
              aria-controls="site-drawer"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen(!open)}
            >
              <MenuIcon open={open} />
            </button>
          </div>
        </div>
      </header>

      <div
        id="site-drawer"
        className={`site-drawer ${open ? 'is-open' : ''}`}
        hidden={!open}
      >
        <nav aria-label="Mobile navigation">
          {[...primaryLinks, ...drawerExtras].map(([to, label], index) => (
            <NavLink
              key={to}
              to={to}
              onClick={close}
              style={{ animationDelay: `${index * 40}ms` }}
            >
              {label}
              <ArrowIcon />
            </NavLink>
          ))}
        </nav>
        <div className="site-drawer-actions">
          <Link className="site-btn" to="/plans" onClick={close}>
            Join now
          </Link>
          <Link className="site-btn site-btn-ghost" to="/login" onClick={close}>
            Member log in
          </Link>
        </div>
      </div>

      <main id="main-content" tabIndex={-1} className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="site-wrap">
          <div className="site-footer-grid">
            <div className="site-footer-brand">
              <Logo />
              <p>
                Gym memberships, coach-led classes and personal training for
                stronger everyday living across Nigeria.
              </p>
              <a href={`tel:${brand.contactPhoneHref}`}>
                <PhoneIcon />
                {brand.contactPhoneDisplay}
              </a>
              <a href={`mailto:${brand.contactEmail}`}>
                <MailIcon />
                {brand.contactEmail}
              </a>
            </div>

            <nav aria-label="Quick links">
              <h3>Quick links</h3>
              <Link to="/branches">Locations</Link>
              <Link to="/plans">Membership plans</Link>
              <Link to="/classes">Class timetable</Link>
              <Link to="/trainers">Trainers</Link>
              <Link to="/personal-training">Personal training</Link>
              <Link to="/about">About us</Link>
              <Link to="/faq">FAQ</Link>
              <Link to="/contact">Contact us</Link>
            </nav>

            <div className="site-footer-hours">
              <h3>Opening hours</h3>
              <dl>
                {openingHours.map(([day, hours]) => (
                  <div key={day}>
                    <dt>{day}</dt>
                    <dd>{hours}</dd>
                  </div>
                ))}
              </dl>
              <p>Hours can vary by branch. Check your branch page.</p>
            </div>

            <div className="site-footer-join">
              <p className="site-footer-eyebrow">Ready when you are</p>
              <h3>Start training today</h3>
              <p>
                Pick a plan, choose your home branch and set up your member
                account in minutes.
              </p>
              <Link className="site-btn" to="/plans">
                Join now
                <ArrowIcon />
              </Link>
              <div className="site-footer-account">
                <Link to="/login">Member login</Link>
                <Link to="/register">Create an account</Link>
              </div>
            </div>
          </div>

          <div className="site-footer-base">
            <p>
              © {new Date().getFullYear()} {brand.productName}. All rights
              reserved.
            </p>
            <nav aria-label="Legal">
              <Link to="/privacy">Privacy policy</Link>
              <Link to="/terms">Terms</Link>
              <Link to="/cookies">Cookies</Link>
              <Link to="/refund-policy">Refunds</Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  )
}
