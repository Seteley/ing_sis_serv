import { Link } from 'react-router-dom'
import { ArrowRight, ClipboardCheck, MapPin, MessageCircle, MonitorSmartphone, Play, Smartphone, Wrench } from 'lucide-react'
import { ServiceChip, type ServicioId } from '../components/common/Chips'

const ETAPAS: { t: string; chips: ServicioId[]; d: string; Ic: typeof Smartphone }[] = [
  { t: 'Antes de ir', chips: ['S1'], d: 'Identifica tu trámite, documentos, stock y cita', Ic: MessageCircle },
  { t: 'Llegada', chips: ['S1', 'S2'], d: 'Tu QR registra tu llegada y te avisa tu turno', Ic: MapPin },
  { t: 'Atención y firma', chips: ['S2', 'S4'], d: 'Tu asesor ya conoce tu caso; firmas entendiendo', Ic: ClipboardCheck },
  { t: 'Después', chips: ['S5'], d: 'Todo pendiente con número, responsable y fecha', Ic: Wrench },
]

export default function Home() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <section className="text-center">
        <h1 className="text-3xl sm:text-[34px] font-extrabold text-marino leading-tight">Contratación To-Be · Tienda Entel Plaza Norte</h1>
        <p className="mt-2 text-xl sm:text-2xl font-semibold text-naranja">El servicio empieza en el celular</p>
        <p className="mt-3 text-txt2 max-w-2xl mx-auto">Así se viviría la contratación postpago y la portabilidad cuando la tienda conoce al cliente antes de que llegue</p>
      </section>

      <section className="mt-12" aria-label="Etapas">
        <ol className="relative grid gap-4 md:grid-cols-4">
          <span className="hidden md:block absolute top-9 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-turquesa via-morado to-verde" aria-hidden />
          {ETAPAS.map((e, i) => (
            <li key={e.t} className="card p-4 relative">
              <div className="h-10 w-10 rounded-full bg-marino text-white grid place-items-center font-bold mb-2 relative z-10">{i + 1}</div>
              <h3 className="font-bold text-marino text-lg">{e.t}</h3>
              <div className="flex flex-wrap gap-1 my-1.5">{e.chips.map((c) => <ServiceChip key={c} s={c} />)}</div>
              <p className="text-sm text-txt2">{e.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12 grid gap-4 md:grid-cols-3">
        <Link to="/demo" className="card p-5 md:scale-[1.03] border-naranja/50 ring-2 ring-naranja/20 hover:shadow-lg transition-shadow flex flex-col">
          <Play className="text-naranja mb-2" />
          <h3 className="text-lg font-bold text-marino">Recorrido guiado</h3>
          <p className="text-sm text-txt2 mt-1 flex-1">11 pasos con cliente y asesor lado a lado. Ideal para exponer.</p>
          <div className="flex flex-wrap gap-1 my-3"><ServiceChip s="S1" /><ServiceChip s="S2" /><ServiceChip s="S4" /><ServiceChip s="S5" /></div>
          <span className="btn-primary">Empezar recorrido <ArrowRight size={16} /></span>
        </Link>
        <Link to="/cliente" className="card p-5 hover:shadow-lg transition-shadow flex flex-col">
          <Smartphone className="text-turquesa mb-2" />
          <h3 className="text-lg font-bold text-marino">Vista Cliente</h3>
          <p className="text-sm text-txt2 mt-1 flex-1">El chat de Carla en su celular, para probarlo a mano.</p>
          <div className="flex flex-wrap gap-1 my-3"><ServiceChip s="S1" /><ServiceChip s="S4" /><ServiceChip s="S5" /></div>
          <span className="btn-secondary">Abrir <ArrowRight size={16} /></span>
        </Link>
        <Link to="/asesor" className="card p-5 hover:shadow-lg transition-shadow flex flex-col">
          <MonitorSmartphone className="text-morado mb-2" />
          <h3 className="text-lg font-bold text-marino">Vista Asesor</h3>
          <p className="text-sm text-txt2 mt-1 flex-1">La pantalla de Luis en el módulo: citas, ficha, contrato y casos.</p>
          <div className="flex flex-wrap gap-1 my-3"><ServiceChip s="S2" /><ServiceChip s="S4" /><ServiceChip s="S5" /></div>
          <span className="btn-secondary">Abrir <ArrowRight size={16} /></span>
        </Link>
      </section>

      <p className="mt-14 text-center text-lg font-semibold text-marino">De descubrir al cliente en el mostrador a conocerlo antes de que llegue</p>
    </div>
  )
}
