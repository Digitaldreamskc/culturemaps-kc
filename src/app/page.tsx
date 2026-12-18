import NeighborhoodPlanner from '@/components/NeighborhoodPlanner';
import boundaries from '@/data/kc-boundaries.json';

export const metadata = {
  title: 'The $20 Saturday | CultureMap',
  description:
    'Find Saturday cultural visits within your round-trip budget and walking limit.',
};
export default function Home() {
  return (
    <NeighborhoodPlanner
      names={boundaries.neighborhoods.map((n) => n.name).sort()}
    />
  );
}
