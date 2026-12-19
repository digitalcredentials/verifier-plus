import { LoadingError } from '@/components/LoadingError/LoadingError';

// Shown, with status 404, when the share isn't there: unknown, unshared,
// expired, or a stored presentation with no credential in it.
export default function CredentialNotFound() {
  return (<LoadingError />)
}
