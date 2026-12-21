'use client'
import Link from "next/link";
import { useEffect, useState } from "react";
import { BottomBar } from "@/components/BottomBar/BottomBar";
import { TopBar } from "@/components/TopBar/TopBar";
import styles from './faq.module.css'

// A link to another site. It opens in a new tab, so the FAQ stays open, and
// screen readers hear that as part of the link's name.
const NewTabLink = ({ href, children }: { href: string, children: React.ReactNode }) => (
  <a href={href} target='_blank' rel='noopener noreferrer'>
    {children}<span className={styles.visuallyHidden}> (opens in new tab)</span>
  </a>
);

export default function Faq() {
  // TEMPORARY(transaction-service): remove with the in-app exchange
  // Whether the home page offers the request from the mobile app; false while
  // /api/config has not answered, and when exchanges are off.
  const [exchanges, setExchanges] = useState(false);

  // TEMPORARY(transaction-service): remove with the in-app exchange
  useEffect(() => {
    let current = true;
    fetch('/api/config')
      .then(res => res.ok ? res.json() : null)
      .then(config => {
        // the same condition as the home page's, so the two agree
        if (current && config?.exchanges && config.exchangeServerUrl) setExchanges(true);
      })
      .catch(e => console.error('Error loading /api/config:', e));
    return () => { current = false };
  }, []);

  return (
    <div className={styles.container}>
      <TopBar />
      <main className={styles.content}>
        <article className={styles.prose}>
          <h1>Frequently asked questions</h1>

          <h2 id="what">What can I do with VerifierPlus?</h2>
          <ul>
            <li>
              <b>Check a credential.</b> Paste it or a link to it, upload a file, or scan its QR code on
              the <Link href="/">home page</Link>. You&apos;ll see the result, what was checked and who issued it
              (see <a href="#results">what the results mean</a>).
            </li>
            {/* TEMPORARY(transaction-service): the home page shows this demo only when exchanges are on */}
            {exchanges && (
              <li>
                <b>See a demo of how a website requests a credential from a wallet.</b> On
                the <Link href="/">home page</Link>, request a credential from the Learner Credential Wallet mobile
                app: scan the QR code with your phone, choose a credential in the app and send it, and VerifierPlus
                checks it. Other websites can ask for a credential the same way, instead of asking someone to upload
                a file.
              </li>
            )}
          </ul>

          <h2 id="cost">Does it cost anything? Do I need an account?</h2>
          <p>No. VerifierPlus is free, and you don&apos;t need an account.</p>

          <h2 id="keep">Does VerifierPlus keep my credential?</h2>
          <p>
            No. When you paste, upload or scan a credential, VerifierPlus checks it and doesn&apos;t keep a copy.
            A <a href="#links">share link</a> from the Learner Credential Wallet mobile app is different: the app
            stores a copy with VerifierPlus so the link works, for up to one year.
          </p>

          <h2 id="checks">What does VerifierPlus check?</h2>
          <p>
            When you check a credential, VerifierPlus checks up to six things, in the same order as the list you
            see with each result:
          </p>
          <ul>
            <li>
              <b>Format:</b> whether the credential follows a standard VerifierPlus supports
              (see <a href="#supported">which credentials it can check</a>).
            </li>
            <li><b>Signature:</b> whether the credential has been changed since the issuer signed it.</li>
            <li><b>Issuer:</b> whether the issuer is on a list of known issuers.</li>
            <li>
              <b>Revocation:</b> whether the issuer has revoked the credential. Not every credential can be revoked;
              this applies only to those that can.
            </li>
            <li><b>Expiration:</b> whether the credential has expired. Some credentials have no expiration date.</li>
            <li>
              <b>Suspension:</b> whether the issuer has paused the credential for now. Unlike a revocation, a
              suspension can be lifted. When issuers create a credential, they decide whether it can be suspended,
              and this line appears only for credentials that can.
            </li>
          </ul>

          <h2 id="results">What do the results mean?</h2>
          <p>
            VerifierPlus does two kinds of checks. <b>Verification</b> is the cryptographic part: the credential is
            in a supported format and its signature is verified, so its data hasn&apos;t changed since it was
            signed. <b>Validation</b> checks whether its issuer is on a list of known issuers, and the
            credential&apos;s standing today: whether it has expired or been revoked. A credential can be genuine,
            really from its issuer and unchanged, and still out of date, like a real CPR card that has expired.
          </p>
          <p>Each result starts with one of three labels, which combine both kinds of check:</p>
          <ul>
            <li>
              <b>Verified:</b> the credential passes both verification and validation. The signature is verified,
              so its data hasn&apos;t changed. It also hasn&apos;t expired or been revoked, and its issuer is on a
              list of known issuers.
            </li>
            <li>
              <b>Not verified:</b> the signature can&apos;t be verified, so the credential&apos;s data may have
              changed since it was signed. A credential the issuer has revoked also shows as &quot;Not
              verified&quot;.
            </li>
            <li>
              <b>Warning:</b> the signature is verified, so the credential&apos;s data hasn&apos;t changed, but it
              has expired or its issuer isn&apos;t on a list of known issuers. That doesn&apos;t mean it&apos;s
              fake. If you&apos;re not sure, ask the issuer.
            </li>
          </ul>

          <h2 id="links">Someone sent me a link to a credential. How does that work?</h2>
          <p>
            The Learner Credential Wallet mobile app lets people share a credential with a link. The link opens
            the credential here and checks it again each time, so you don&apos;t need to handle any files. The app
            stores a copy of the credential with VerifierPlus. The link works for one year from when it was made,
            unless the holder stops sharing it sooner.
          </p>

          <h2 id="supported">Which credentials can VerifierPlus check?</h2>
          <p>VerifierPlus can check credentials that follow these open standards:</p>
          <ul>
            <li>
              W3C Verifiable Credentials,
              version <NewTabLink href="https://www.w3.org/TR/vc-data-model-1.1/">1.1</NewTabLink> or <NewTabLink href="https://www.w3.org/TR/vc-data-model-2.0/">2.0</NewTabLink>
            </li>
            <li>
              1EdTech <NewTabLink href="https://www.imsglobal.org/spec/ob/v3p0/">Open Badges 3.0</NewTabLink>
            </li>
          </ul>
          <p>
            If a credential uses a different standard, such as Open Badges 2.0, VerifierPlus can&apos;t check it.
            That doesn&apos;t mean the credential is fake, only that VerifierPlus can&apos;t read it. You can ask the
            issuer how else to confirm it.
          </p>
          <p>For people who issue credentials or build tools, a full check also needs:</p>
          <ul>
            <li>
              a digital signature made with a key identified by
              a <NewTabLink href="https://www.w3.org/TR/did/">decentralized identifier (DID)</NewTabLink> that
              uses <NewTabLink href="https://w3c-ccg.github.io/did-key-spec/">did:key</NewTabLink> or <NewTabLink href="https://w3c-ccg.github.io/did-method-web/">did:web</NewTabLink>
            </li>
            <li>
              a signature type
              of <NewTabLink href="https://www.w3.org/TR/vc-di-eddsa/#the-ed25519signature2020-suite">Ed25519Signature2020</NewTabLink> or <NewTabLink href="https://www.w3.org/TR/vc-di-eddsa/#eddsa-rdfc-2022">eddsa-rdfc-2022</NewTabLink>
            </li>
          </ul>

          <h2 id="trust">Why trust us?</h2>
          <p>
            VerifierPlus checks the digital signature that the issuer put on the credential. The check follows open
            standards, <NewTabLink href="https://www.w3.org/TR/vc-overview/">W3C Verifiable Credentials</NewTabLink> and <NewTabLink href="https://www.1edtech.org/standards/open-badges">1EdTech Open Badges</NewTabLink>,
            so you don&apos;t have to take our word for it: other tools that follow those standards can check the
            signature too.
          </p>
          <p>
            VerifierPlus also shows whether the issuer is on a list of known issuers, such as the Issuer Identity
            Registry that Digital Credentials Commons hosts for its members, or the
            one <NewTabLink href="https://credentialengine.org/">Credential Engine</NewTabLink> hosts. That helps you
            confirm who issued the credential.
          </p>
          <p>
            VerifierPlus is free and open source. Anyone can
            read <NewTabLink href="https://github.com/digitalcredentials/verifier-plus">its code</NewTabLink>,
            including <NewTabLink href="https://github.com/digitalcredentials/verifier-core">the library that does the checking</NewTabLink>.
          </p>
          <p>
            It&apos;s run by <NewTabLink href="https://dccommons.org">Digital Credentials Commons</NewTabLink> (DCC).
          </p>

          <h2 id="contact">Who do I contact with questions?</h2>
          <p>
            Email us at <a href="mailto:support@dccommons.org">support@dccommons.org</a>. To report a problem with
            VerifierPlus itself, you can
            also <NewTabLink href="https://github.com/digitalcredentials/verifier-plus/issues">open an issue on GitHub</NewTabLink>.
          </p>
          <p>
            To learn more about Digital Credentials Commons,
            visit <NewTabLink href="https://dccommons.org">dccommons.org</NewTabLink>.
          </p>
        </article>
      </main>
      <BottomBar />
    </div>
  );
}
