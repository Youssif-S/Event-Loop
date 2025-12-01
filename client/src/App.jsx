import { BrowserRouter as Router } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import './App.css';
import AppRouter from './router/AppRouter';

function App() {
  return (
    <Router>
      <Toaster position="top-right" />
      <AppRouter />
    </Router>
  );
}

export default App;