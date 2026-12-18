import type { Meta, StoryObj } from '@storybook/react';
import SaturdayCalculator from '../src/components/SaturdayCalculator';

const meta = { title: 'CultureMap/The $20 Saturday', component: SaturdayCalculator } satisfies Meta<typeof SaturdayCalculator>;
export default meta;
type Story = StoryObj<typeof meta>;
export const StandardBudget: Story = {};
export const ShortBudget: Story = { args: { initialBudget: '2.50' } };
export const WalkingLimit: Story = { args: { initialLimit: '0.9' } };
export const EmptyBudget: Story = { args: { initialBudget: '' } };
