export default function FindingsPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Findings</h1>
      <div className="space-y-4">
        <div className="border border-red-500 p-4 rounded">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="font-bold">Certificate expires in 30 days</h3>
              <p className="text-sm text-amber-300 mt-1">zwanski.bio</p>
            </div>
            <span className="px-2 py-1 text-sm bg-yellow-900 text-yellow-300 rounded">Medium</span>
          </div>
        </div>

        <div className="border border-yellow-500 p-4 rounded">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="font-bold">Missing Content-Security-Policy header</h3>
              <p className="text-sm text-amber-300 mt-1">www.zwanski.bio</p>
            </div>
            <span className="px-2 py-1 text-sm bg-blue-900 text-blue-300 rounded">Low</span>
          </div>
        </div>

        <div className="border border-red-500 p-4 rounded">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="font-bold">Staging environment exposed on public subdomain</h3>
              <p className="text-sm text-amber-300 mt-1">staging.zwanski.bio</p>
            </div>
            <span className="px-2 py-1 text-sm bg-yellow-900 text-yellow-300 rounded">Medium</span>
          </div>
        </div>
      </div>
    </div>
  );
}
