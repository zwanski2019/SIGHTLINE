export default function AssetsPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Assets</h1>
      <div className="border border-amber-500 p-6 rounded">
        <p className="text-amber-300 mb-4">Discovered assets from all domains</p>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Total Assets:</span>
            <span className="text-amber-300">5</span>
          </div>
          <div className="flex justify-between">
            <span>Active:</span>
            <span className="text-green-500">5</span>
          </div>
          <div className="flex justify-between">
            <span>With Issues:</span>
            <span className="text-red-500">2</span>
          </div>
        </div>
      </div>
    </div>
  );
}
