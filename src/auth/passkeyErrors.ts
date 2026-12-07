/** True when a passkey ceremony ended because the user closed or declined the browser prompt. */
export function isPasskeyCancelled(error: unknown): boolean {
	if (!(error instanceof Error)) return false;
	const cause = (error as { cause?: unknown }).cause;
	const code = (error as { code?: unknown }).code;
	return (
		error.name === 'NotAllowedError' ||
		error.name === 'AbortError' ||
		(cause instanceof Error && (cause.name === 'NotAllowedError' || cause.name === 'AbortError')) ||
		code === 'ERROR_CEREMONY_ABORTED'
	);
}

/** Browser support for passkeys (WebAuthn public-key credentials). */
export const browserSupportsPasskeys = (): boolean =>
	typeof window !== 'undefined' &&
	typeof window.PublicKeyCredential === 'function' &&
	typeof navigator.credentials?.create === 'function';
