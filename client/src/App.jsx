import { BrowserRouter as Router } from 'react-router-dom';
import './App.css';
import AppRouter from './router/AppRouter';

function App() {
  return (
    <Router>
      <div className="app">
        <main className="min-h-screen">
          <AppRouter />
        </main>
      </div>
    </Router>
  );
}

export default App;