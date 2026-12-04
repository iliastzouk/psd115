import GenericUnitLayout from '../components/GenericUnitLayout.jsx'
import PptSlideDeck from '../components/PptSlideDeck.jsx'

const renderSlides = ({ slideNumbers, routeKey }) => (
  <PptSlideDeck slideNumbers={slideNumbers} routeKey={routeKey} deckId="week3" />
)

/** Adapter της συγκεκριμένης μονάδας PSD115 προς το κοινό unit layout. */
export default function Week3Layout() {
  return <GenericUnitLayout courseId="psd115" unitId="k3" slideRenderer={renderSlides} />
}
