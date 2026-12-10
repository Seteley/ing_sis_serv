import { Battery, Signal, Wifi } from 'lucide-react'
import { useDemo } from '../../store/demoStore'
import { fmtHora } from '../../logic/format'
import { ServiceChip } from '../common/Chips'
import { ChatHeader, ChatThread, Composer, PushNotification, QuickReplies } from './Chat'
import { ContractSheet, DocumentsSheet } from './Sheets'
import { ConfigIAModal } from './ConfigIA'

export function ClienteView({ chip = true }: { chip?: boolean }) {
  const reloj = useDemo((s) => s.reloj)
  return (
    <div className="relative mx-auto w-[390px] h-[780px] max-w-full
      rounded-[44px] border-[10px] border-slate-900 bg-white shadow-2xl overflow-hidden flex flex-col
      max-md:w-full max-md:h-[calc(100dvh-5.5rem)] max-md:border-0 max-md:rounded-none max-md:shadow-none"
      data-phone>
      <div className="h-7 bg-marino text-white flex items-center justify-between px-6 text-[12px] font-semibold shrink-0 max-md:hidden">
        <span>{fmtHora(reloj)}</span>
        <span className="flex items-center gap-1.5"><Signal size={13} /><Wifi size={13} /><Battery size={15} /></span>
      </div>
      <ChatHeader />
      <ChatThread />
      <QuickReplies />
      <Composer />
      <PushNotification />
      <ContractSheet />
      <DocumentsSheet />
      <ConfigIAModal />
    </div>
  )
}
