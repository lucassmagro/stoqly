'use client'

import { SignIn } from '@clerk/nextjs'

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">Stoqly</h1>
          <p className="text-slate-500 mt-2 text-lg">Gestão com IA para seu negócio</p>
        </div>
        <SignIn
          appearance={{
            elements: {
              rootBox: 'w-full',
              card: 'shadow-2xl border border-slate-200 rounded-2xl overflow-hidden',
              headerTitle: 'text-center w-full',
              headerSubtitle: 'text-center w-full',
              socialButtonsBlockButton: 'rounded-xl',
              formButtonPrimary: 'rounded-xl bg-slate-900 hover:bg-slate-800 transition-all',
              formFieldInput: 'rounded-xl border-slate-200 focus:border-blue-500 focus:ring-blue-500 transition-all',
              footerActionText: 'text-center w-full',
              identityPreviewText: 'text-center w-full',
            },
          }}
        />
      </div>
    </div>
  )
}
