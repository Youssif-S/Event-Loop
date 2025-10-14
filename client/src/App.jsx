import { BrowserRouter as Router } from 'react-router-dom';
import './App.css';
import AppRouter from './router/AppRouter';

function App() {
  return (
    <Router>
      <div className="app">
        <AppRouter />
      </div>
    </Router>
  );
}

export default App;