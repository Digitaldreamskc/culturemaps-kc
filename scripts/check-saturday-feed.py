"""Check the four published rides against a RideKC GTFS ZIP (standard library)."""
import argparse
import csv
from datetime import date
from io import TextIOWrapper
import json
from pathlib import Path
from zipfile import ZipFile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('feed', type=Path)
args = parser.parse_args()
snapshot = json.loads((Path(__file__).resolve().parents[1] / 'src/data/saturday-trips.json').read_text())
service_date = date.fromisoformat(snapshot['serviceDate'])
day = service_date.strftime('%Y%m%d')
assert service_date.weekday() == 5, 'The comparison must use a Saturday'

with ZipFile(args.feed) as feed:
    def rows(table):
        with feed.open(table + '.txt') as raw:
            yield from csv.DictReader(TextIOWrapper(raw, encoding='utf-8-sig'))

    active = {r['service_id'] for r in rows('calendar')
              if r['start_date'] <= day <= r['end_date'] and r['saturday'] == '1'}
    for change in rows('calendar_dates'):
        if change['date'] == day:
            if change['exception_type'] == '1':
                active.add(change['service_id'])
            else:
                active.discard(change['service_id'])

    trips = {r['trip_id']: r for r in rows('trips')}
    legs = [trip[key] for trip in snapshot['trips'] for key in ('outbound', 'return')]
    times = {leg['tripId']: {} for leg in legs}
    for row in rows('stop_times'):
        if row['trip_id'] in times:
            times[row['trip_id']][row['stop_id']] = row

    for leg in legs:
        trip = trips[leg['tripId']]
        assert trip['service_id'] == leg['serviceId'] and trip['service_id'] in active
        assert trip['route_id'] == leg['routeId']
        board, off = (times[leg['tripId']][leg[key]] for key in ('board', 'off'))
        assert board['departure_time'] == leg['depart'] and off['arrival_time'] == leg['arrive']
        assert int(board['stop_sequence']) < int(off['stop_sequence'])
        assert board.get('pickup_type') != '1' and off.get('drop_off_type') != '1'
        print(f"{day}  trip {leg['tripId']}  {leg['board']} {leg['depart']} to {leg['off']} {leg['arrive']}")
