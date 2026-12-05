import GenericUnitLayout from '../components/GenericUnitLayout.jsx'
import PptSlideDeck from '../components/PptSlideDeck.jsx'

const renderSlides = ({ slideNumbers, routeKey }) => (
  <PptSlideDeck slideNumbers={slideNumbers} routeKey={routeKey} deckId="week4" />
)

/** Adapter της συγκεκριμένης μονάδας PSD115 προς το κοινό unit layout. */
export default function Week4Layout() {
  return <GenericUnitLayout courseId="psd115" unitId="k4" slideRenderer={renderSlides} />
}
