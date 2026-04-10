'use client'

import { SignUp } from '@clerk/nextjs'

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Stoqly</h1>
          <p className="text-slate-500 mt-1">Crie sua conta e comece em minutos</p>
        </div>
        <SignUp
          appearance={{
            elements: {
              rootBox: 'w-full',
              card: 'shadow-sm border border-slate-200',
            },
          }}
        />
      </div>
    </div>
  )
}
