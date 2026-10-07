import { accountAlertTitle } from '@/lib/portal'

export function AccountAlert({ code, message }: { code?: string; message: string }) {
  const title = accountAlertTitle(code, message)
  if (!message) return null
  if (!title) return <p className="text-sm text-[#896b24]" role="alert">{message}</p>
  return (
    <div className="rounded-xl border border-[#f3e7c3] bg-[#fbf4de] p-4" role="alert">
      <p className="text-sm font-semibold text-[#896b24]">{title}</p>
      <p className="mt-1 text-sm text-[#896b24]">{message}</p>
    </div>
  )
}

export function ContactManager({
  title = 'Contact your account manager',
  body = 'Clients can view this history. Deposits, withdrawals, and investment allocations are arranged with your account manager. Nothing on this page completes a request.',
}: {
  title?: string
  body?: string
}) {
  return (
    <section className="rounded-xl border border-[#e3e8f0] bg-white p-6">
      <h2 className="text-base leading-[22px] font-semibold">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-5 text-[#67758c]">{body}</p>
    </section>
  )
}
