// Force all dashboard pages to be dynamically rendered
// This prevents build errors when Supabase env vars aren't set
export const dynamic = 'force-dynamic';

export default function Template({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
