import { AdvisorView } from '../components/asesor/AdvisorView'

export default function Asesor() {
  return (
    <div className="p-0 md:p-4 max-w-[1280px] mx-auto">
      <AdvisorView className="h-[calc(100dvh-88px)] md:h-[calc(100dvh-120px)] min-h-[560px]" />
    </div>
  )
}
