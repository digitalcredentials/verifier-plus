'use client'
import { BottomBar } from "@/components/BottomBar/BottomBar"
import { TopBar } from "@/components/TopBar/TopBar"
import styles from './[publicCredentialId].module.css'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {

  return (

        <main className={styles.container}>
             <TopBar />
                  {children}
            <BottomBar />
           </main>

  )
}