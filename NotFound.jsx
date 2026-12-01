import { Home } from 'lucide-react';
import Button from '../components/Button.jsx';

export default function NotFound() {
  return (
    <main className="page not-found">
      <div>
        <h1>This chamber is sealed</h1>
        <p>The page you followed doesn’t exist. Head back to the lighthouse.</p>
        <Button variant="primary" icon={Home} to="/">
          MAIN MENU
        </Button>
      </div>
    </main>
  );
}
