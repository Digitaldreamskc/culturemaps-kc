import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { isLocationCategory } from '@/lib/categories';
import { lookupKansasCityAddress, Placement } from '@/lib/geocode';
import { isSupabaseConfigured } from '@/lib/supabase';
import { safeHttpUrl } from '@/lib/urls';
import { Database } from '@/types/database';

interface SubmitBody {
  name?: unknown;
  category?: unknown;
  description?: unknown;
  website?: unknown;
  photoUrl?: unknown;
  address?: unknown;
  submittedBy?: unknown;
  contactEmail?: unknown;
  consent?: unknown;
}

function asText(value: unknown, max: number) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SubmitBody;
    const name = asText(body.name, 120);
    const description = asText(body.description, 300);
    const category = asText(body.category, 40);
    const address = asText(body.address, 200);
    const submittedBy = asText(body.submittedBy, 80);
    const contactEmail = asText(body.contactEmail, 120);
    const website = safeHttpUrl(asText(body.website, 300));
    const photoUrl = safeHttpUrl(asText(body.photoUrl, 300));

    if (!name || !description || !isLocationCategory(category) || body.consent !== true) {
      return NextResponse.json(
        { error: 'Add a place name, a category, a short description, and confirm it is public.' },
        { status: 400 }
      );
    }
    if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      return NextResponse.json({ error: 'Enter a valid contact email or leave it blank.' }, { status: 400 });
    }
    if (asText(body.website, 300) && !website) {
      return NextResponse.json({ error: 'Website must be an http or https link.' }, { status: 400 });
    }

    const lookup = await lookupKansasCityAddress(address);
    const now = new Date().toISOString();
    const submission = {
      id: crypto.randomUUID(),
      name,
      category,
      description,
      website: website ?? undefined,
      photo_url: photoUrl ?? undefined,
      address: address || undefined,
      latitude: lookup.latitude,
      longitude: lookup.longitude,
      submitted_by: submittedBy || null,
      contact_email: contactEmail || null,
      status: 'pending' as const,
      created_at: now,
      updated_at: now,
    };

    if (!isSupabaseConfigured) {
      return NextResponse.json({ mode: 'demo', placement: lookup.placement satisfies Placement, submission });
    }

    const supabase = createRouteHandlerClient<Database>({ cookies });
    const { data, error } = await supabase
      .from('location_submissions')
      .insert({
        name: submission.name,
        category: submission.category,
        description: submission.description,
        website: submission.website,
        photo_url: submission.photo_url,
        address: submission.address,
        latitude: submission.latitude,
        longitude: submission.longitude,
        submitted_by: submittedBy || undefined,
        contact_email: contactEmail || undefined,
      })
      .select()
      .single();

    if (error) {
      console.error('Unable to save suggestion to Supabase.');
      return NextResponse.json(
        { error: 'The suggestion could not be saved to the database.' },
        { status: 502 }
      );
    }

    return NextResponse.json({ mode: 'live', placement: lookup.placement, submission: data });
  } catch (error) {
    console.error('Suggestion route failed.');
    return NextResponse.json({ error: 'The suggestion could not be saved.' }, { status: 500 });
  }
}
