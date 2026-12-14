import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import TrainResults from './pages/TrainResults';
import FlightResults from './pages/FlightResults';
import BusResults from './pages/BusResults';
import HotelResults from './pages/HotelResults';
import UtilityPage from './pages/UtilityPage';
import BookingPage from './pages/BookingPage';
import MyTrips from './pages/MyTrips';
import NotFound from './pages/NotFound';
import TravelPlanning from './pages/TravelPlanning';
import NearbyPage from './pages/NearbyPage';

const SafaraAssistantWidget = lazy(() => import('./components/SafaraAssistantWidget'));

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50 font-sans">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/trains/results" element={<TrainResults />} />
          <Route path="/flights/results" element={<FlightResults />} />
          <Route path="/buses/results" element={<BusResults />} />
          <Route path="/hotels/results" element={<HotelResults />} />
          <Route path="/train-results" element={<TrainResults />} />
          <Route path="/pnr-status" element={<UtilityPage kind="/pnr-status" />} />
          <Route path="/train-status" element={<UtilityPage kind="/train-status" />} />
          <Route path="/seat-availability" element={<UtilityPage kind="/seat-availability" />} />
          <Route path="/order-food" element={<UtilityPage kind="/order-food" />} />
          <Route path="/metro-ticket" element={<UtilityPage kind="/metro-ticket" />} />
          <Route path="/booking/review" element={<BookingPage title="Booking Review" />} />
          <Route path="/booking/travellers" element={<BookingPage title="Traveller Details" />} />
          <Route path="/booking/handoff" element={<BookingPage title="Provider Handoff" />} />
          <Route path="/booking/status/:reference" element={<BookingPage title="Booking Status" />} />
          <Route path="/my-trips" element={<MyTrips />} />
          <Route path="/travel-planning" element={<TravelPlanning />} />
          <Route path="/nearby" element={<NearbyPage />} />
          <Route path="/help" element={<UtilityPage kind="/help" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Suspense fallback={null}>
          <SafaraAssistantWidget />
        </Suspense>
      </div>
    </Router>
  );
}

export default App;
