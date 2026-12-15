"""Build the dated network from a RideKC ZIP. Usage: python build.py feed.zip"""
import csv
import io
import json
import math
from collections import defaultdict
from pathlib import Path
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src/data/planner'
DAY = '20261219'

def write(name, value):
    (OUT / (name + '.json')).write_text(json.dumps(value, separators=(',', ':')) + '\n')

def distance(a, b):
    return math.hypot((a[0]-b[0])*86400, (a[1]-b[1])*111100)

def network(path):
    z = zipfile.ZipFile(path)
    def rows(name):
        return csv.DictReader(io.TextIOWrapper(z.open(name+'.txt'), encoding='utf-8-sig'))
    active = {r['service_id'] for r in rows('calendar') if r['start_date'] <= DAY <= r['end_date'] and r['saturday']=='1'}
    for r in rows('calendar_dates'):
        if r['date']==DAY:
            (active.add if r['exception_type']=='1' else active.discard)(r['service_id'])
    routes = {r['route_id']:r for r in rows('routes') if r['agency_id']=='KCATA' and r['route_type'] in ('0','3')}
    trips = {r['trip_id']:r for r in rows('trips') if r['service_id'] in active and r['route_id'] in routes}
    calls=defaultdict(list)
    def seconds(t):
        h,m,s=map(int,t.split(':'));return h*3600+m*60+s
    for r in rows('stop_times'):
        if r['trip_id'] in trips and r['departure_time'] and r['arrival_time']:
            arr,dep=seconds(r['arrival_time']),seconds(r['departure_time'])
            if arr <= 17*3600 and dep >= 9*3600:
                calls[r['trip_id']].append((int(r['stop_sequence']),r['stop_id'],arr,dep,r.get('pickup_type','0'),r.get('drop_off_type','0')))
    stops={r['stop_id']:{'name':r['stop_name'].title(),'xy':[float(r['stop_lon']),float(r['stop_lat'])]} for r in rows('stops')}
    served={c[1] for trip in calls.values() for c in trip}
    return routes,trips,{k:sorted(v) for k,v in calls.items()}, {k:s for k,s in stops.items() if k in served}

if __name__=='__main__':
    routes,trips,calls,stops=network(sys.argv[1])
    write('stops',stops)
    # A line is a dated, directional GTFS trip. Keep seconds and boarding restrictions.
    runs=[]
    for k,seq in calls.items():
        trip=trips[k]; route=routes[trip['route_id']]
        runs.append([k,route['route_short_name'],trip['trip_headsign'],[[s,a,d,int(p or 0),int(o or 0)] for _,s,a,d,p,o in seq]])
    import gzip, base64
    packed=gzip.compress(json.dumps(runs,separators=(',',':')).encode(),mtime=0)
    write('runs',base64.b64encode(packed).decode())
    print(len(runs),'runs and',len(stops),'stops')
