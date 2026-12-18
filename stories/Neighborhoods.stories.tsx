import type { Meta, StoryObj } from '@storybook/react';
import { NeighborhoodComparison } from '../src/components/NeighborhoodAtlas';
import { getSampleLocations } from '../src/lib/sample-data';

const meta = {
  title: 'CultureMap/Neighborhood comparison',
  component: NeighborhoodComparison,
  args: { places: getSampleLocations(), status: 'ready', retry: () => {} },
} satisfies Meta<typeof NeighborhoodComparison>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Directory: Story = {};
export const Empty: Story = { args: { places: [] } };
export const Loading: Story = { args: { status: 'loading' } };
export const Error: Story = { args: { status: 'error' } };
