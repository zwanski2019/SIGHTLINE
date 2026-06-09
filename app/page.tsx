import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen bg-black text-amber-500 font-mono flex flex-col items-center justify-center p-4">
      <div className="max-w-2xl w-full operator-panel p-8">
        <div className="operator-header mb-4">SIGHTLINE — PERIMETER DEFENDER</div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-4 text-amber-400">
            Your Internet-Facing Assets. Under Surveillance.
          </h1>

          <p className="mb-4 text-amber-200">
            Shadow subdomains. Forgotten staging boxes. Expiring certificates. One misconfiguration becomes a breach.
          </p>

          <p className="mb-6 text-amber-300 font-bold">
            SIGHTLINE runs <u>passive, continuous monitoring</u> on your verified perimeter. No active scanning. No exploitation. Just visibility.
          </p>

          <div className="bg-black border border-amber-500 p-4 mb-6 text-sm">
            <p className="mb-2"><span className="font-bold text-amber-400">&gt;</span> <span className="text-green-400">Add a domain you own.</span></p>
            <p className="mb-2"><span className="font-bold text-amber-400">&gt;</span> <span className="text-green-400">Verify via DNS TXT record.</span></p>
            <p className="mb-2"><span className="font-bold text-amber-400">&gt;</span> <span className="text-green-400">We discover subdomains, ports, certs, tech stack.</span></p>
            <p><span className="font-bold text-amber-400">&gt;</span> <span className="text-green-400">Instant alerts when things change.</span></p>
          </div>

          <p className="text-amber-200 text-sm mb-6">
            Built for small teams and startups who can't afford a £50k/year ASM platform.
          </p>
        </div>

        <div className="flex gap-4 flex-col sm:flex-row">
          <Link href="/register" className="operator-input text-center py-2 px-4 block hover:bg-amber-500 hover:text-black">
            Register Now
          </Link>
          <Link href="/login" className="operator-input text-center py-2 px-4 block hover:bg-amber-500 hover:text-black">
            Sign In
          </Link>
        </div>
      </div>

      <div className="mt-12 text-center text-amber-600 text-xs">
        <p>&gt; Passive recon. No exploitation. Defensive monitoring only.</p>
      </div>
    </main>
  );
}
