import type { Meta, StoryObj } from '@storybook/react';
import PlaceAccess from '../src/components/PlaceAccess';
import { getSampleLocations } from '../src/lib/sample-data';

const museum = getSampleLocations()[0];
const meta = {
  title: 'CultureMap/Visit and support',
  component: PlaceAccess,
  args: { location: museum },
  decorators: [Story => <section style={{ maxWidth: 400, padding: 16 }}><Story /></section>],
} satisfies Meta<typeof PlaceAccess>;
export default meta;
type Story = StoryObj<typeof meta>;
export const VerifiedPlace: Story = {};
export const CommunityRecord: Story = {
  args: { location: { ...museum, id: 'fictional-community-record', title: 'Fictional neighborhood gallery' } },
};
