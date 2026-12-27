import { Routes, Route } from 'react-router-dom';
import AgeGate from './components/AgeGate';
import Navbar from './components/Navbar';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import Register from './pages/Register';
import Login from './pages/Login';
import PrivateRoute from './pages/PrivateRoute';

function App() {
  return (
    <AgeGate>
      <Navbar />
      <main className="overflow-x-hidden">
        <Routes>
          <Route path="/" element={<Products />} />
          <Route path="/products/:slug" element={<div className="mx-auto max-w-6xl px-4 pb-16"><ProductDetail /></div>} />
          <Route path="/cart" element={<div className="mx-auto max-w-6xl px-4 pb-16"><Cart /></div>} />
          <Route path="/checkout" element={<div className="mx-auto max-w-6xl px-4 pb-16"><PrivateRoute>{<Checkout />}</PrivateRoute></div>} />
          <Route path="/orders" element={<div className="mx-auto max-w-6xl px-4 pb-16"><PrivateRoute>{<Orders />}</PrivateRoute></div>} />
          <Route path="/register" element={<div className="mx-auto max-w-6xl px-4 pb-16"><Register /></div>} />
          <Route path="/login" element={<div className="mx-auto max-w-6xl px-4 pb-16"><Login /></div>} />
        </Routes>
      </main>
      <footer className="border-t border-ink-dark/15 bg-footer py-6 text-center text-sm font-medium text-ink-dark shadow-[0_-4px_12px_rgba(14,42,35,0.18)]">
        Protekt is for adults aged 18 and over.
      </footer>
    </AgeGate>
  );
}

export default App;
