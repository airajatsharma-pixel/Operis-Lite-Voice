/**
 * Login route layout — includes minimal critical CSS so the card stays usable
 * if Tailwind chunks fail to load (e.g. stale dev cache after `npm run clean`).
 */
export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
            .login-page-shell {
              position: relative;
              z-index: 10;
              display: flex;
              min-height: 100vh;
              min-height: 100dvh;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              padding: 16px;
            }
            .login-auth-card {
              width: 100%;
              max-width: 28rem;
              background: #ffffff;
              border-radius: 0.75rem;
              border: 1px solid #e2e7ff;
              box-shadow: 0 15px 30px -5px rgba(0, 0, 0, 0.12), 0 8px 10px -5px rgba(0, 0, 0, 0.04);
              overflow: hidden;
              color: #131b2e;
            }
            .login-auth-card input,
            .login-auth-card select {
              color: #0f172a;
              background: #ffffff;
            }
            .login-auth-card label {
              color: #131b2e;
            }
            .login-compliance {
              color: rgba(255, 255, 255, 0.92);
            }
          `,
        }}
      />
      {children}
    </>
  );
}
