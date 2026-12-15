'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { CATEGORIES } from '@/lib/categories';
import { addDemoSubmission, DemoSubmission } from '@/lib/demo-store';
import { Placement } from '@/lib/geocode';
import { isSupabaseConfigured } from '@/lib/supabase';
import { LocationCategory } from '@/types/database';

interface FormData {
  name: string;
  category: '' | LocationCategory;
  description: string;
  website: string;
  photoUrl: string;
  address: string;
  submittedBy: string;
  contactEmail: string;
  consent: boolean;
}

const initialFormData: FormData = {
  name: '',
  category: '',
  description: '',
  website: '',
  photoUrl: '',
  address: '',
  submittedBy: '',
  contactEmail: '',
  consent: false,
};

const placementCopy: Record<Placement, string> = {
  mapped: 'A reviewer can approve it to put a pin on the map.',
  'no-address': 'It has no map pin yet because no street address was included.',
  'lookup-failed': 'It has no map pin yet because the address could not be located.',
  'outside-area': 'It has no map pin because the address is outside the Kansas City area.',
};

export default function SubmitLocationForm() {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ placement: Placement } | null>(null);

  function validate(data: FormData) {
    const nextErrors: Partial<Record<keyof FormData, string>> = {};
    if (!data.name.trim()) nextErrors.name = 'Place name is required.';
    if (!data.category) nextErrors.category = 'Choose a category.';
    if (!data.description.trim()) nextErrors.description = 'Description is required.';
    else if (data.description.trim().length > 300) nextErrors.description = 'Keep the description to 300 characters.';
    if (data.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contactEmail)) {
      nextErrors.contactEmail = 'Enter a valid email or leave this blank.';
    }
    if (data.website && !/^https?:\/\/.+/i.test(data.website.trim())) {
      nextErrors.website = 'Use a full http or https link, or leave this blank.';
    }
    if (!data.consent) nextErrors.consent = 'Confirm this is a public cultural place.';
    return nextErrors;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validate(formData);
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/submit/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const payload = (await response.json()) as {
        error?: string;
        mode?: 'demo' | 'live';
        placement?: Placement;
        submission?: DemoSubmission;
      };
      if (!response.ok || !payload.placement) {
        throw new Error(payload.error || 'The suggestion could not be saved.');
      }
      if (payload.mode === 'demo' && payload.submission) {
        addDemoSubmission(payload.submission);
      }
      setSuccess({ placement: payload.placement });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The suggestion could not be saved.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function updateField(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value, type } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: type === 'checkbox' ? (event.target as HTMLInputElement).checked : value,
    }));
  }

  if (success) {
    return (
      <div className="panel p-6 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine">Saved</p>
        <h2 className="mt-2 font-serif text-3xl">Thanks. The suggestion is in the review queue.</h2>
        <p className="mt-3 text-ink/75">
          {isSupabaseConfigured
            ? 'It was sent to the connected database.'
            : 'This demo saved it in this browser only. Clearing site data removes it.'}{' '}
          {placementCopy[success.placement]}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/admin" className="btn-primary">
            Open the review queue
          </Link>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setFormData(initialFormData);
              setSuccess(null);
            }}
          >
            Suggest another place
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="panel space-y-6 p-6 sm:p-8" noValidate>
      {formError && (
        <p className="rounded-2xl border border-clay/30 bg-[#fff6ee] px-4 py-3 text-sm text-ink" role="alert">
          {formError}
        </p>
      )}

      <div>
        <label htmlFor="name" className="text-sm font-semibold text-ink">
          Place name
        </label>
        <input id="name" name="name" value={formData.name} onChange={updateField} maxLength={120} className="field mt-2" />
        {errors.name && <p className="mt-1 text-sm text-clay">{errors.name}</p>}
      </div>

      <div>
        <label htmlFor="category" className="text-sm font-semibold text-ink">
          Category
        </label>
        <select id="category" name="category" value={formData.category} onChange={updateField} className="field mt-2">
          <option value="">Choose one</option>
          {CATEGORIES.map((category) => (
            <option key={category.value} value={category.value}>
              {category.label}
            </option>
          ))}
        </select>
        {errors.category && <p className="mt-1 text-sm text-clay">{errors.category}</p>}
      </div>

      <div>
        <label htmlFor="description" className="text-sm font-semibold text-ink">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={updateField}
          rows={4}
          maxLength={300}
          className="field mt-2"
        />
        <div className="mt-1 flex items-start justify-between gap-3 text-sm">
          {errors.description ? <p className="text-clay">{errors.description}</p> : <p className="text-ink/60">What would a visitor want to know?</p>}
          <p className="shrink-0 text-ink/50">{formData.description.length}/300</p>
        </div>
      </div>

      <fieldset className="space-y-5">
        <legend className="text-sm font-semibold text-ink">Optional details</legend>
        <div>
          <label htmlFor="address" className="text-sm font-semibold text-ink">
            Street address
          </label>
          <input id="address" name="address" value={formData.address} onChange={updateField} maxLength={200} className="field mt-2" />
          <p className="mt-1 text-sm text-ink/60">
            A Kansas City address is looked up on OpenStreetMap so the pin can be placed. No map key is required.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="website" className="text-sm font-semibold text-ink">
              Website
            </label>
            <input
              id="website"
              name="website"
              type="url"
              value={formData.website}
              onChange={updateField}
              placeholder="https://"
              className="field mt-2"
            />
            {errors.website && <p className="mt-1 text-sm text-clay">{errors.website}</p>}
          </div>
          <div>
            <label htmlFor="photoUrl" className="text-sm font-semibold text-ink">
              Photo link
            </label>
            <input
              id="photoUrl"
              name="photoUrl"
              type="url"
              value={formData.photoUrl}
              onChange={updateField}
              placeholder="https://"
              className="field mt-2"
            />
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="submittedBy" className="text-sm font-semibold text-ink">
              Your name
            </label>
            <input id="submittedBy" name="submittedBy" value={formData.submittedBy} onChange={updateField} maxLength={80} className="field mt-2" />
          </div>
          <div>
            <label htmlFor="contactEmail" className="text-sm font-semibold text-ink">
              Contact email
            </label>
            <input
              id="contactEmail"
              name="contactEmail"
              type="email"
              value={formData.contactEmail}
              onChange={updateField}
              className="field mt-2"
            />
            {errors.contactEmail && <p className="mt-1 text-sm text-clay">{errors.contactEmail}</p>}
            <p className="mt-1 text-sm text-ink/60">
              {isSupabaseConfigured
                ? 'Stored with the suggestion in the connected database.'
                : 'In this demo it stays in this browser with the suggestion.'}
            </p>
          </div>
        </div>
      </fieldset>

      <div>
        <label className="flex items-start gap-3 text-sm leading-6 text-ink/80">
          <input
            type="checkbox"
            name="consent"
            checked={formData.consent}
            onChange={updateField}
            className="mt-1 h-4 w-4 rounded border-mist text-pine focus:ring-pine"
          />
          <span>I confirm this is a public cultural place and I am fine sharing it for review.</span>
        </label>
        {errors.consent && <p className="mt-1 text-sm text-clay">{errors.consent}</p>}
      </div>

      <button type="submit" className="btn-primary w-full sm:w-auto" disabled={isSubmitting}>
        {isSubmitting ? 'Saving suggestion' : 'Submit suggestion'}
      </button>
    </form>
  );
}
