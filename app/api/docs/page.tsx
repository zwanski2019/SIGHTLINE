export default function APIDocsPage() {
  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-8 text-amber-500">SIGHTLINE API Documentation</h1>

      <div className="space-y-8">
        {/* Authentication */}
        <section className="border border-amber-500 p-6 rounded">
          <h2 className="text-xl font-bold mb-4">Authentication</h2>
          <p className="text-sm text-amber-300 mb-3">
            All endpoints require a valid session. Use NextAuth for browser-based auth or API keys for programmatic access.
          </p>
          <pre className="bg-black p-4 rounded border border-amber-500/30 text-xs overflow-x-auto">
            <code>{`// Check session
GET /api/auth/session

// Returns
{
  user: {
    email: "demo@sightline.app",
    org_id: "...",
    org_name: "Demo Org",
    role: "admin"
  }
}`}</code>
          </pre>
        </section>

        {/* Assets */}
        <section className="border border-amber-500 p-6 rounded">
          <h2 className="text-xl font-bold mb-4">Assets</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-amber-300 mb-2">List Assets</h3>
              <pre className="bg-black p-3 rounded border border-amber-500/30 text-xs">
                <code>GET /api/assets</code>
              </pre>
              <p className="text-sm text-amber-200 mt-2">Returns all discovered assets for your org</p>
            </div>
          </div>
        </section>

        {/* Findings */}
        <section className="border border-amber-500 p-6 rounded">
          <h2 className="text-xl font-bold mb-4">Findings</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-amber-300 mb-2">List Findings</h3>
              <pre className="bg-black p-3 rounded border border-amber-500/30 text-xs">
                <code>GET /api/findings?status=open&severity=critical</code>
              </pre>
              <p className="text-sm text-amber-200 mt-2">Query parameters: status, severity</p>
            </div>

            <div>
              <h3 className="font-bold text-amber-300 mb-2">Update Finding Status</h3>
              <pre className="bg-black p-3 rounded border border-amber-500/30 text-xs">
                <code>{`PATCH /api/findings
{ "findingId": "...", "status": "acknowledged" }`}</code>
              </pre>
              <p className="text-sm text-amber-200 mt-2">Status: open, acknowledged, resolved</p>
            </div>

            <div>
              <h3 className="font-bold text-amber-300 mb-2">Export Findings</h3>
              <pre className="bg-black p-3 rounded border border-amber-500/30 text-xs">
                <code>GET /api/findings/export?format=csv</code>
              </pre>
              <p className="text-sm text-amber-200 mt-2">Formats: json, csv</p>
            </div>
          </div>
        </section>

        {/* Domains */}
        <section className="border border-amber-500 p-6 rounded">
          <h2 className="text-xl font-bold mb-4">Domains</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-amber-300 mb-2">List Domains</h3>
              <pre className="bg-black p-3 rounded border border-amber-500/30 text-xs">
                <code>GET /api/domains</code>
              </pre>
            </div>

            <div>
              <h3 className="font-bold text-amber-300 mb-2">Add Domain</h3>
              <pre className="bg-black p-3 rounded border border-amber-500/30 text-xs">
                <code>{`POST /api/domains
{ "rootDomain": "example.com" }`}</code>
              </pre>
            </div>

            <div>
              <h3 className="font-bold text-amber-300 mb-2">Verify Domain</h3>
              <pre className="bg-black p-3 rounded border border-amber-500/30 text-xs">
                <code>{`POST /api/domains/[id]/verify
{ "token": "verification_token" }`}</code>
              </pre>
            </div>
          </div>
        </section>

        {/* Webhooks */}
        <section className="border border-amber-500 p-6 rounded">
          <h2 className="text-xl font-bold mb-4">Webhooks</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-amber-300 mb-2">Add Webhook</h3>
              <pre className="bg-black p-3 rounded border border-amber-500/30 text-xs">
                <code>{`POST /api/webhooks
{
  "name": "Discord Alerts",
  "url": "https://discord.com/api/webhooks/...",
  "type": "discord",
  "events": ["finding.new", "finding.updated"]
}`}</code>
              </pre>
            </div>
          </div>
        </section>

        {/* Cron */}
        <section className="border border-amber-500 p-6 rounded">
          <h2 className="text-xl font-bold mb-4">Cron Orchestration</h2>
          <div>
            <h3 className="font-bold text-amber-300 mb-2">Run Scan</h3>
            <pre className="bg-black p-3 rounded border border-amber-500/30 text-xs">
              <code>GET /api/cron/scan-all?secret=CRON_SECRET</code>
            </pre>
            <p className="text-sm text-amber-200 mt-2">
              Triggers discovery, snapshot, diff, score, and alert for all verified domains.
            </p>
          </div>
        </section>

        {/* Error Handling */}
        <section className="border border-amber-500 p-6 rounded">
          <h2 className="text-xl font-bold mb-4">Error Handling</h2>
          <div className="space-y-2 text-sm text-amber-300">
            <div>
              <span className="font-bold">401</span> — Unauthorized (not logged in)
            </div>
            <div>
              <span className="font-bold">400</span> — Bad request (invalid params)
            </div>
            <div>
              <span className="font-bold">404</span> — Not found (resource doesn't exist)
            </div>
            <div>
              <span className="font-bold">500</span> — Server error (see logs)
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
