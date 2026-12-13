import { Routes, Route } from 'react-router-dom';

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <main className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-900">
            <h1 className="text-2xl font-semibold">
              Event Ticket Booking System
            </h1>
          </main>
        }
      />
    </Routes>
  );
}

export default App;
