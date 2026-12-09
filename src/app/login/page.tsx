import type { Metadata } from 'next';
import { LoginForm } from '@/components/login-form';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 ring-1 ring-zinc-200">
        <p className="text-sm font-medium text-ember-700">Regulars · ConceptLab demo</p>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">Open the restaurant dashboard</h1>
        <p className="mt-1 text-sm text-zinc-500">Enter the demo password ConceptLab gave you.</p>
        <LoginForm next={next?.startsWith('/dashboard') ? next : '/dashboard'} />
      </div>
    </main>
  );
}
