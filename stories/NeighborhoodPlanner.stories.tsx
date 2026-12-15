import type { Meta, StoryObj } from '@storybook/react';
import NeighborhoodPlanner from '../src/components/NeighborhoodPlanner';

const meta = {
  title: 'CultureMap/Neighborhood planner',
  component: NeighborhoodPlanner,
  args: { names: ['Crossroads', 'River Market', 'Southmoreland'] },
} satisfies Meta<typeof NeighborhoodPlanner>;
export default meta;
export const Start: StoryObj<typeof meta> = {};
