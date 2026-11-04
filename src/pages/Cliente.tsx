import { ClienteView } from '../components/cliente/ClienteView'
import { ServiceChip } from '../components/common/Chips'

export default function Cliente() {
  return (
    <div className="px-0 md:px-4 py-0 md:py-6">
      <div className="hidden md:flex justify-center gap-2 mb-3">
        <ServiceChip s="S1" /><ServiceChip s="S4" /><ServiceChip s="S5" />
      </div>
      <ClienteView />
    </div>
  )
}
