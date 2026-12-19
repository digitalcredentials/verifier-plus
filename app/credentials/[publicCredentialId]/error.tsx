'use client'

import styles from '@/components/LoadingError/LoadingError.module.css'

// Shown, with a 5xx status, when the credential couldn't be loaded for a
// reason other than not existing (e.g. the credential store is down).
export default function CredentialError() {
  return (
    <div className={styles.loadingErrorContainer}>
      <h1 className={styles.errorCode}>Credential couldn’t be loaded</h1>
      <h3 className={styles.message}>Something went wrong while loading this credential. Please try again later.</h3>
    </div>
  )
}
