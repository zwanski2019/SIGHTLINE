export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-black text-amber-500 font-mono flex flex-col items-center justify-center p-4">
      {children}
    </div>
  );
}
