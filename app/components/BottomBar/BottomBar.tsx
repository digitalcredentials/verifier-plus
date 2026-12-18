import Link from 'next/link';
import { version } from '../../../package.json';
import styles from './BottomBar.module.css'

export const BottomBar = () => {
  return(
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.about}>
          <a href='https://dccommons.org' className={styles.aboutLogo}>
            <img
              src='/dcc-lockup-one-line.svg'
              alt='Digital Credentials Commons'
              width={240}
              height={36}
              className={styles.lockup}
            />
          </a>
          <span>
            Digital Credentials Commons (DCC) is a growing community of institutions, organizations, vendors, and
            learners that are advancing the use of privacy-first, portable, verifiable digital credentials.
          </span>
          <span>
            © 2026 Digital Credentials Commons, LLC · <span className={styles.nowrap}>Version {version}</span>
          </span>
        </div>
        <nav aria-label='Footer' className={styles.links}>
          <Link href='/faq'>FAQ</Link>
          <a href='https://dccommons.org'>dccommons.org</a>
          <a href='https://github.com/digitalcredentials/verifier-plus'>GitHub</a>
          <Link href='/terms'>Terms and Conditions of Use</Link>
          <Link href='/privacy'>Privacy Policy</Link>
        </nav>
      </div>
    </footer>
  )
}
