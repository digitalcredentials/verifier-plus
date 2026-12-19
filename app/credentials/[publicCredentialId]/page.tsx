import { notFound } from 'next/navigation';
import { VerifiableCredential } from '@/types/credential';
import { extractCredentialsFrom } from '@/lib/verifiableObject';
import { CredentialVerification } from '@/components/CredentialVerification/CredentialVerification'
import { getSharedCredential } from '@/lib/credentials';
import { isCredentialError } from '@/lib/credentialStore/credential-store';

export default async function Page({
  params,
}: {
  params: Promise<{ publicCredentialId: string }>
}) {
  const { publicCredentialId } = await params
  let credentials : VerifiableCredential[]
  try {
    const credentialVP = await getSharedCredential(publicCredentialId);
    credentials = extractCredentialsFrom(credentialVP.vp) || []
  } catch (error) {
    // A share that isn't there is a 404; anything else (e.g. the store
    // being down) is an error, so the error boundary answers 5xx instead
    // of telling the visitor the credential doesn't exist.
    if (isCredentialError(error, 'credential-not-found')) {
      notFound()
    }
    throw error
  }

  // A stored share with no credential in it gets the same 404 as one that isn't there.
  if (credentials.length === 0) {
    notFound()
  }

  return (
    <div>
      {credentials.map((credential, index) => (
        <CredentialVerification credential={credential} key={index} />
      ))}
    </div>
  )
}
