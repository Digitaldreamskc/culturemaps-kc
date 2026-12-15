import SaturdayCalculator from '@/components/SaturdayCalculator';

export const metadata = {
  title: 'The $20 Saturday',
  description: 'Compare two Saturday transit trips to the Nelson-Atkins and calculate what you can spend.',
};

export default function Home() {
  return <SaturdayCalculator />;
}
