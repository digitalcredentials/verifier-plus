'use client'
import styles from './index.module.css'
import { Accordion } from '@/components/Accordion/Accordion'
import { Button } from '@/components/Button/Button'
import { useEffect, useRef, useState } from 'react'
import { ScanModal } from '@/components/ScanModal/ScanModal'
import { CredentialCard } from '@/components/CredentialCard/CredentialCard'
import { Container } from '@/components/Container/Container'
import { VerificationCard } from '@/components/VerificationCard/VerificationCard'
import { VerificationContext } from '@/lib/verificationContext'
import { VerifiableCredential } from '@/types/credential'
import { useVerification } from '@/lib/useVerification'
import { credentialsFromQrText } from '@/lib/decode';
import { TopBar } from '@/components/TopBar/TopBar'
import { BottomBar } from '@/components/BottomBar/BottomBar'
import { LoadingError } from '@/components/LoadingError/LoadingError'
import { extractCredentialsFrom, VerifiableObject } from '@/lib/verifiableObject'
import { QRCodeSVG } from 'qrcode.react';
import { v4 as uuidv4 } from 'uuid';
import Link from 'next/link'
import { pollExchange } from '@/lib/exchanges';
import * as polyfill from 'credential-handler-polyfill'

// NOTE: We currently only support one credential at a time. If a presentation with more than one credential
// is dropped, pasted, or scanned we only look at the first one

const randomPageId = uuidv4();

// The "Request from web wallet via CHAPI" button is hidden because the request
// doesn't work. Its code stays; set this to true to show it again.
const SHOW_CHAPI_BUTTON = false;


export default function Home() {
  const [textArea, setTextArea] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [textAreaError, setTextAreaError] = useState(false);
  const [fileError, setFileError] = useState(false);
  const [scanError, setScanError] = useState(false);
  const [credential, setCredential] = useState<VerifiableCredential | undefined>(undefined);
  const credentialContext = useVerification(credential);
  const [wasMulti, setWasMulti] = useState(false);
  // status of fetching the credential behind a #verify?vc= link
  const [linkStatus, setLinkStatus] = useState<'idle' | 'loading' | 'failed'>('idle');
  // which link load is current: every new load, Back/Forward, the logo and
  // leaving the page move it on, so an answer that arrives after the person has
  // left is dropped. The address can't be used for this, because Next.js
  // changes it only after the logo's click has been handled.
  const linkLoad = useRef(0);
  // TEMPORARY(transaction-service): remove with the in-app exchange
  // Where wallets reach this server's exchanges; null while /api/config has not
  // answered and when exchanges are off, which both hide the wallet button.
  const [exchangeServerUrl, setExchangeServerUrl] = useState<string | null>(null);

  // TEMPORARY(transaction-service): remove with the in-app exchange
  useEffect(() => {
    let current = true;
    fetch('/api/config')
      .then(res => res.ok ? res.json() : null)
      .then(config => {
        if (current && config?.exchanges && config.exchangeServerUrl) setExchangeServerUrl(config.exchangeServerUrl);
      })
      .catch(e => console.error('Error loading /api/config:', e));
    return () => { current = false };
  }, []);

  useEffect(() => {
    document.documentElement.lang = "en";

    polyfill.loadOnce()
      .then((_: any) => { console.log('CHAPI polyfill loaded.') })
      .catch((e: any) => { console.error('Error loading CHAPI polyfill:', e) })

    const handlePopstate = (event: PopStateEvent) => {
      const load = ++linkLoad.current;
      setLinkStatus('idle');
      if (event.state && event.state.credential) {
        setCredential(event.state.credential);
        setWasMulti(Boolean(event.state.multi));
        return;
      }

      if (window.location.hash === '/') {
        setCredential(undefined);
        setWasMulti(false);
        setTextArea('');
      } else if (window.location.hash.startsWith('#verify')) {
        const urlParams = new URLSearchParams(window.location.hash.split('?')[1]);
        const vcUrl = urlParams.get('vc');
        if (vcUrl) {
          // clear any credential already showing, so it can't stay on screen under a dead link
          setCredential(undefined);
          setWasMulti(false);
          setLinkStatus('loading');
          // decoded inside the chain, so a vc that can't be decoded fails like a dead link
          Promise.resolve(vcUrl).then(decodeURIComponent).then(getJSONFromURL)
            .then(json => {
              // ignore a result that arrives after the user has left the link
              if (linkLoad.current !== load) { return; }
              setLinkStatus(json && verifyCredential(json) ? 'idle' : 'failed');
            })
            .catch(error => {
              console.error('Error loading credential link:', error);
              setLinkStatus('failed');
            });
        }
      } else if (window.location.hash === '') {
        setCredential(undefined);
        setWasMulti(false);
        setTextArea('');
      } else {
        history.replaceState(null, '', '/');
        setCredential(undefined);
        setWasMulti(false);
        setTextArea('');
      }
    };

    // Set initial state
    if (window.location.hash.startsWith('#verify')) {
      const urlParams = new URLSearchParams(window.location.hash.split('?')[1]);
      const vcUrl = urlParams.get('vc');
      if (vcUrl) {
        const load = ++linkLoad.current;
        setLinkStatus('loading');
        // decoded inside the chain, so a vc that can't be decoded fails like a dead link
        Promise.resolve(vcUrl).then(decodeURIComponent).then(getJSONFromURL).then(json => {
          // ignore a result that arrives after the user has left the link
          if (linkLoad.current !== load) { return; }
          if (json) {
            const parsedJson = JSON.parse(json);
            const vc = extractCredentialsFrom(parsedJson);
            if (vc?.[0]) {
              const state = { credential: vc[0], multi: vc.length > 1 };
              history.replaceState(state, '', window.location.hash);
              setCredential(vc[0]);
              if (vc.length > 1) {
                setWasMulti(true);
              }
              setLinkStatus('idle');
              return;
            }
          }
          // the link didn't lead to a credential: fetch failed, or it isn't one
          setLinkStatus('failed');
        }).catch(error => {
          console.error('Error loading credential link:', error);
          setLinkStatus('failed');
        });
      }
    } else {
      // Set initial state for home page
      history.replaceState({ credential: undefined }, '', window.location.hash || '/');
    }

    window.addEventListener('popstate', handlePopstate);
    return () => {
      window.removeEventListener('popstate', handlePopstate);
      // leaving for another page, such as /privacy, also drops any link still loading
      linkLoad.current++;
    };
  }, []);






  useEffect(() => {
    if (credential === undefined) {
      setTextAreaError(false);
      setFileError(false);
      setScanError(false);
    }
  }, [credential])





  useEffect(() => {
    if (file !== null) {
      const reader = new FileReader();

      reader.onload = (e) => {
        let text = e.target?.result as string ?? '';
        if (file.type == 'image/png') {
          // Search for keyword and extract the object following it
          const keyword = 'openbadgecredential';
          const keywordIndex = text.indexOf(keyword);

          // Check if the keyword is found
          if (keywordIndex !== -1) {
            // Extract the portion of the string after the keyword
            const startIndex = keywordIndex + keyword.length;

            // Find start of the object
            const objectStart = text.indexOf('{', startIndex);

            if (objectStart !== -1) {
              // Find matching closing brace
              let braceCount = 0;
              let objectEnd = objectStart;

              while (objectEnd < text.length) {
                if (text[objectEnd] === '{') {
                  braceCount++;
                } else if (text[objectEnd] === '}') {
                  braceCount--;
                }

                // When brace count goes back to zero = found the end of object
                if (braceCount === 0) {
                  break;
                }

                objectEnd++;
              }

              // Slice string to capture the entire object (including braces)
              const objectString = text.slice(objectStart, objectEnd + 1);

              // Parse object
              try {
                const parsedObject = JSON.parse(objectString);
                text = JSON.stringify(parsedObject, null, 2);
              } catch (error) {
                console.error('Failed to parse JSON:', error);
              }
            }
          } else {
            console.log('Keyword not found');
          }
        }

        const result = verifyCredential(text);
        if (!result) {
          console.log('file parse error');
          setFileError(true);
        } else {
          setFileError(false);
        }
      };
      reader.readAsText(file, 'UTF-8');
    }
  }, [file]);

  function checkJson(json: string) {
    try {
      JSON.parse(json);
    } catch {
      return false;
    }
    return true;
  }

  function verifyCredential(json: string) {
    const result = checkJson(json);

    if (!result) { return result; }
    const parsedJson = JSON.parse(json);
    let newCredential: VerifiableObject = parsedJson;

    const vc = extractCredentialsFrom(newCredential);
    // a presentation with no credentials in it has nothing to show
    if (!vc?.[0]) { return; }
    const urlParams = new URLSearchParams(window.location.hash.split('?')[1]);
    const vcUrl = urlParams.get('vc');

    // Create a new history state; multi lets Back restore the multiple-credentials notice
    const state = { credential: vc[0], multi: vc.length > 1 };

    if (vcUrl) {
      // If we're coming from a URL, replace the current state
      history.replaceState(state, '', `#verify?vc=${vcUrl}`);
    } else {
      // If we're navigating within the app, push a new state
      history.pushState(state, '', '#verify/results');
    }

    // get first cred. this will eventually need to be changed
    if (vc.length > 1) { setWasMulti(true); }
    setCredential(vc[0]);
    return result;
  }

  // the logo goes home: clear whatever was showing, a credential or a link's status
  function goHome() {
    linkLoad.current++;
    setCredential(undefined);
    setWasMulti(false);
    setLinkStatus('idle');
  }

  function ScanButtonOnClick() {
    setIsOpen(!isOpen);
  }

  async function requestVcOnClick() {
    const credentialQuery = {
      web: {
        VerifiablePresentation: {
          query: [
            {
              type: 'QueryByExample',
              credentialQuery: {
                reason: 'VerifierPlus is requesting any credential for verification.',
                example: {
                  type: ['VerifiableCredential']
                }
              }
            }
          ]
        }
      }
    } as CredentialRequestOptions

    const chapiResult = await navigator.credentials.get(credentialQuery) as any

    if (!chapiResult?.data) {
      console.log('no credentials received');
    }

    const { data: vp } = chapiResult
    // @ts-ignore
    const vc = extractCredentialsFrom(vp)[0]

    setCredential(vc)
  }

  async function getJSONFromURL(url: string) {
    try {
      // Proxy the request through our backend to avoid CORS
      const response = await fetch('/api/proxy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const responseJson = await response.json();
      return JSON.stringify(responseJson);
    } catch (error) {
      console.error('Error fetching URL:', error);
      return "";
    }
  }

  async function verifyTextArea() {
    // check if textarea is json
    let input = "";
    if (!checkJson(textArea)) {
      // If it's a URL, redirect to the verify route with query param
      if (textArea.startsWith('http')) {
        history.pushState(null, '', `/#verify?vc=${encodeURIComponent(textArea)}`);
        const json = await getJSONFromURL(textArea);
        console.log('🚀 ~ verifyTextArea ~ json:', json)
        if (json) {
          verifyCredential(json);
        }
        return;
      }
      const fromUrl = await getJSONFromURL(textArea);
      if (fromUrl !== "") {
        input = fromUrl;
      }
    } else {
      input = textArea;
    }

    const result = verifyCredential(input);
    if (!result) {
      setTextAreaError(true);
    } else {
      setTextAreaError(false);
    }
  }

  async function onScan(json: string): Promise<Boolean> {
    const fromqr = await credentialsFromQrText(json);
    if (fromqr === null) { return false; }
    // get first cred. this will eventually need to be changed
    const cred = fromqr[0];

    history.pushState(null, '', '#verify/results');
    if (fromqr.length > 1) { setWasMulti(true); }
    setCredential(cred);
    return true;
  }

  function handleFileDrop(e: React.DragEvent<HTMLInputElement>) {
    console.log("file was dropped");
    e.stopPropagation();
    e.preventDefault();
    setFile(e.dataTransfer.items[0].getAsFile())
  }

  function handleBrowse(e: React.ChangeEvent<HTMLInputElement>) {
    // console.log(e);
    setFile(e.target.files !== null ? e.target.files[0] : null);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.currentTarget.click();
    }
  }

  if (credential !== undefined) {
    return (
      <main className={styles.container}>
        <TopBar setCredential={goHome} />
        <div className={styles.verifyContainer}>
          <VerificationContext.Provider value={credentialContext}>
            <Container>
              <CredentialCard credential={credential} wasMulti={wasMulti} />
              <VerificationCard />
            </Container>
          </VerificationContext.Provider>
        </div>

        <BottomBar />
      </main>
    );
  }

  if (linkStatus !== 'idle') {
    return (
      <main className={styles.container}>
        <TopBar setCredential={goHome} />
        {linkStatus === 'loading' ? (
          <div className={styles.linkLoading} role="status" aria-label="Loading credential">
            <span className={styles.spinner}></span>
          </div>
        ) : (
          <LoadingError />
        )}
        <BottomBar />
      </main>
    );
  }


  // TEMPORARY(transaction-service): remove with the in-app exchange
  // (from here to stopPolling, and the mobile app request below)
  const WALLET_DEEP_LINK = 'https://lcw.app/request'
  const exchangeUrl = `${exchangeServerUrl}/api/exchanges/${randomPageId}`

  const chapiRequest = {
    credentialRequestOrigin: exchangeServerUrl,
    protocols: {
      vcapi: exchangeUrl
    }
  }

  const encodedRequest = encodeURI(JSON.stringify(chapiRequest));
  const lcwRequestUrl = `${WALLET_DEEP_LINK}?request=${encodedRequest}`;

  const lcwIcon = <img className={styles.lcwIcon} src="/LcwIcon.png" alt="" />
  const spinner = <span className={styles.spinner}></span>

  const startPolling = () => {
    let newIntervalId = window.setInterval(async () => {
      await pollExchange({
        exchangeUrl,
        onFetchVP: (vp: any) => {
          const parsed = JSON.parse(vp);
          setCredential(parsed.verifiablePresentation.verifiableCredential[0]);
          if (!credential) { // Only set credential if it hasn't been set yet
            setCredential(parsed.verifiablePresentation.verifiableCredential[0]);
          } else {
            window.clearInterval(newIntervalId);
            stopPolling(newIntervalId);
          }
        },
        stopPolling: () => stopPolling(newIntervalId), // Adjusted to match the expected signature
      });
    }, 3000); // poll every 3 seconds
  };

  const stopPolling = (newIntervalId: string | number | NodeJS.Timeout | undefined) => {
    if (newIntervalId) {
      clearInterval(newIntervalId); // Clear the interval when stopping polling
    }
  };

  return (
    <main className={`${styles.container} ${styles.home}`}>
      <TopBar setCredential={setCredential} />
      <div className={styles.contentContainer}>
        <div className={styles.intro}>
          <h1 className={styles.title}>
            VerifierPlus
          </h1>
          <p className={styles.lead}>
            Check a verifiable digital credential, such as a badge, certificate or degree. Works with W3C
            Verifiable Credentials and Open Badges 3.0.
          </p>
          <p className={styles.sub}>
            VerifierPlus doesn&apos;t keep a copy of the credentials you check. It&apos;s free, and you don&apos;t
            need an account.
            {/* TEMPORARY(transaction-service): the demo below shows only when exchanges are on */}
            {exchangeServerUrl && ' You can also see how a website requests a credential from a wallet.'}
            {' '}It&apos;s open source, from{' '}
            <a href='https://dccommons.org' target='_blank' rel='noopener noreferrer'>
              Digital Credentials Commons<span className={styles.visuallyHidden}> (opens in new tab)</span>
            </a>.
            Have questions? See the <Link href='/faq'>FAQ</Link>.
          </p>
        </div>

        <div className={styles.section}>
          <h2>Check a credential</h2>
          <p>
            Find out whether a credential has been changed since it was signed, whether it has expired or been
            revoked, and whether its issuer is on a list of known issuers. You&apos;ll see the result, what was
            checked and who issued it.
          </p>
        </div>

        <div>
          <div className={styles.textAreaContainer}>
            <textarea
              aria-labelledby='textarea-label'
              aria-describedby='textarea-hint'
              placeholder=' '
              value={textArea}
              onChange={(e) => setTextArea(e.target.value)}
              id='textarea'
              data-testid="vc-text-area"
            />
            <label id='textarea-label' htmlFor='textarea'>Paste a credential or a link to one</label>
            <Button data-testid="verify-btn" className={styles.verifyTextArea} text='Verify' onClick={verifyTextArea}/>
          </div>
          <p className={styles.hint} id='textarea-hint'>
            For example, a share link from a wallet app, or the credential&apos;s JSON.
          </p>

          {textAreaError && (
            <div className={styles.errorContainer}>
              <span className="material-icons-outlined" aria-hidden="true">
                warning
              </span>
              <p className={styles.error}>
                The JSON is not a Verifiable Credential or an Open Badge 3.0
              </p>
            </div>
          )}
        </div>

        <div>
          <div
            className={styles.dndUpload}
            onDrop={handleFileDrop}
            onDragOver={(e) => e.preventDefault()}
          >
            <label htmlFor="file-upload" className={styles.dndUploadLabel}>
              Drag and drop a file here or {' '}
              <span className={styles.browseLink}>
                browse
              </span>
            </label>

            <input
              type="file"
              id="file-upload"
              className={styles.visuallyHidden}
              onChange={handleBrowse}
              accept=".json,.png"
              aria-describedby="file-upload-hint"
            />

            <span className={styles.supportText} id="file-upload-hint">
              For a credential saved as a file: a JSON file, or a PNG badge image with the credential inside
            </span>
          </div>

          {fileError && (
            <div className={styles.errorContainer}>
              <span className="material-icons-outlined" aria-hidden="true">
                warning
              </span>
              <p className={styles.error}>
                Json cannot be parsed
              </p>
            </div>
          )}
        </div>

        <div className={styles.row}>
          <Button
            icon={<span className="material-icons" aria-hidden="true">qr_code_scanner</span>}
            className={styles.scan}
            text='Scan QR code'
            onClick={ScanButtonOnClick}
            ariaDescribedBy='scan-hint'
          />
          <p className={styles.hint} id='scan-hint'>
            For a credential shown as a QR code, on paper or a screen. Uses your camera.
          </p>

          {scanError && (
            <div className={styles.errorContainer}>
              <span className="material-icons-outlined" aria-hidden="true">
                warning
              </span>
              <p className={styles.error}>
                Invalid QR code
              </p>
            </div>
          )}
        </div>

        {/* TEMPORARY(transaction-service): remove with the in-app exchange */}
        {exchangeServerUrl && (
          <>
            <div className={`${styles.section} ${styles.demo}`}>
              <h2>See how a website requests a credential</h2>
              <p>
                A website, such as an online job application, can ask for a credential straight from someone&apos;s
                wallet instead of asking them to upload a file. Try it with the Learner Credential Wallet mobile app.
              </p>
            </div>

            <div className={styles.lcwContainer} data-testid="lcw-request-btn">
              <Accordion
                iconClosed={lcwIcon}
                iconOpen={spinner}
                onOpen={startPolling}
                onClose={() => stopPolling(undefined)}
                title="Request a credential from the Learner Credential Wallet mobile app" >
                <p className={styles.lcwSteps}>
                  Scan this code with your phone&apos;s camera. It opens the Learner Credential Wallet app, where you
                  choose a credential to send. VerifierPlus checks it and shows the result on this page.
                </p>
                <QRCodeSVG
                  className={styles.qrCode}
                  value={lcwRequestUrl}
                  size={132}
                  title="QR code that opens the Learner Credential Wallet app"
                  data-testid="lcw-qr-request"
                  data-testvalue={lcwRequestUrl}
                />
              </Accordion>
            </div>
          </>
        )}

        {SHOW_CHAPI_BUTTON && (
          <div>
            <Button
              icon={<span className="material-icons" aria-hidden="true">wallet</span>}
              className={styles.scan}
              text='Request from web wallet via CHAPI'
              onClick={requestVcOnClick}
            />
          </div>
        )}
      </div>
      <ScanModal isOpen={isOpen} setIsOpen={setIsOpen} onScan={onScan} setErrorMessage={setScanError} />
      <BottomBar />
    </main>
  )
}
