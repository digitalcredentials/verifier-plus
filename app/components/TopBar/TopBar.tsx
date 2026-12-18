'use client'
import type { TopBarProps } from "./TopBar.d"
import Link from "next/link";
import styles from './TopBar.module.css'

export const TopBar = ({setCredential}: TopBarProps) => {

  const clearCredential = () => {
    if (setCredential) {
      setCredential(undefined);
    }
  }

  return(
      <header className={styles.header}>
        <div className={styles.inner}>
          {/* The click handler sits on a wrapper so it runs after the link's own. */}
          <div className={styles.logo} onClick={() => clearCredential()}>
            <Link href='/' className={styles.brand}>
              <img src='/dcc-favicon.svg' alt='' width={36} height={36} className={styles.mark} />
              <span className={styles.names}>
                <span className={styles.name}>VerifierPlus</span>
                <span className={styles.from}>From Digital Credentials Commons</span>
              </span>
            </Link>
          </div>
        </div>
      </header>
  )
}
