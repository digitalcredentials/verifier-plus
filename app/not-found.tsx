import Link from "next/link";
import { BottomBar } from "@/components/BottomBar/BottomBar";
import { TopBar } from "@/components/TopBar/TopBar";
import styles from "./not-found.module.css";

// Shown, with status 404, for any address the site doesn't have.
export default function NotFound() {
  return (
    <div className={styles.container}>
      <TopBar />
      <main className={styles.content}>
        <div className={styles.message}>
          <h1 className={styles.title}>Page not found</h1>
          <p>We couldn&apos;t find that page. Check the address, or go to the <Link href="/">VerifierPlus home page</Link>.</p>
        </div>
      </main>
      <BottomBar />
    </div>
  );
}
