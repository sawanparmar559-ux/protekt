import { useState } from 'react';

function AgeGate({ children }) {
  const [verified, setVerified] = useState(() => {
    try {
      return localStorage.getItem('ageVerified') === 'true';
    } catch {
      return false;
    }
  });

  const [denied, setDenied] = useState(false);

  const handleYes = () => {
    try {
      localStorage.setItem('ageVerified', 'true');
    } catch {
      // storage not available; the visitor will be asked again next time
    }
    setVerified(true);
  };

  const handleNo = () => {
    setDenied(true);
  };

  if (verified) {
    return children;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
      className="fixed inset-0 z-50 grid place-items-center bg-paper/95 p-4 backdrop-blur-sm"
    >
      <div className="card w-full max-w-md rounded-2xl p-8 text-center shadow-2xl">
        <p className="font-display text-2xl font-bold text-brand">protekt</p>

        {denied ? (
          <>
            <h1 id="age-gate-title" className="text-gold mx-auto mt-6 w-fit text-2xl font-bold">
              Sorry, you can't enter
            </h1>
            <p className="mt-2 text-muted">
              You must be 18 or older to use this site.
            </p>
          </>
        ) : (
          <>
            <h1 id="age-gate-title" className="text-gold mx-auto mt-6 w-fit text-2xl font-bold">
              Are you 18 or older?
            </h1>
            <p className="mt-2 text-muted">
              Protekt sells sexual wellness products for adults only.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button onClick={handleYes} autoFocus className="btn btn-primary">
                Yes, I'm 18 or older
              </button>
              <button onClick={handleNo} className="btn btn-ghost">
                No, I'm under 18
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default AgeGate;
