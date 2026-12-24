import { Link } from 'react-router-dom';
import { Dumbbell } from 'lucide-react';

export default function Logo({ to = '/precios' }) {
  return (
    <Link to={to} className="logo" aria-label="GymSaaS, inicio">
      <span className="logo-icono"><Dumbbell size={21} strokeWidth={2.4} /></span>
      <span>Gym<em>SaaS</em></span>
    </Link>
  );
}
