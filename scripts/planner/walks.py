"""Snapshot pedestrian routes near destinations and reusable neighborhood origins."""
import json, time, urllib.request, ssl
from build import ROOT, OUT, distance, write

stops=json.loads((OUT/'stops.json').read_text())
places=json.loads((ROOT/'src/data/sample-locations.json').read_text())
# The planning slot is noon to 1 pm only. Price is adult general admission in cents.
prices={'nelson-atkins':0,'kemper':0,'wwi-museum':1950,'american-jazz-museum':1500,'nlbm':1500,'central-library':0,'union-station':0}
hours={'nlbm':'https://www.nlbm.com/contact/','union-station':'https://unionstation.org/restaurants-entertainment-services/'}
facts=json.loads((ROOT/'src/data/place-access.json').read_text())
venues={}
for p in places:
    key=p['id'][7:]
    if key in prices:
        xy=[p['longitude'],p['latitude']]
        if key=='nelson-atkins': xy=[-94.5802231,39.0458324]
        # The Grand Hall is west of the streetcar platform at Union Station.
        if key=='union-station': xy=[-94.58558,39.08489]
        venues[key]={'title':p['title'],'xy':xy,'price':prices[key],'hoursUrl':hours.get(key,facts[p['id']]['costSource'])}

def matrix(xy,extras):
    nearest=sorted(stops,key=lambda k:distance(xy,stops[k]['xy']))[:24]
    ids=nearest+list(extras)
    coords=[xy]+[stops[k]['xy'] for k in nearest]+list(extras.values())
    points=';'.join(','.join(str(v) for v in p) for p in coords)
    # One square matrix supplies both directions. Include actual snap offsets.
    url='https://routing.openstreetmap.de/routed-foot/table/v1/driving/'+points+'?annotations=distance,duration'
    for attempt in range(3):
        try:
            request=urllib.request.Request(url,headers={'User-Agent':'CultureMapKC/1.0'})
            with urllib.request.urlopen(request,timeout=18,context=ssl.create_default_context()) as r: m=json.load(r)
            if m['code']!='Ok':raise ValueError(m['code'])
            break
        except Exception:
            if attempt==2:raise
            time.sleep(2)
    legs={}
    for i,k in enumerate(ids,1):
        snap=m['sources'][0]['distance']+m['destinations'][i]['distance']
        if snap>100:continue
        pair=[]
        for a,b in [(0,i),(i,0)]:
            meters=m['distances'][a][b];sec=m['durations'][a][b]
            pair.append(None if meters is None or sec is None else [round(meters+snap),round(sec+snap/1.2)])
        if any(pair):legs[k]=pair
    return legs

if __name__=='__main__':
    for key,v in venues.items():
        v['links']=matrix(v['xy'],{})
        time.sleep(1.1)
    write('venues',venues)
    areas=json.loads((ROOT/'src/data/kc-boundaries.json').read_text())['neighborhoods']
    seeds={}
    for a in areas:
        if a['name'] in ['Crossroads','CBD Downtown','Southmoreland','Mount Cleveland','River Market','Westside North','18th And Vine And Downtown East']:
            seeds[a['name']]=matrix(a['center'],{k:v['xy'] for k,v in venues.items()})
            time.sleep(1.1)
    write('seed-walks',seeds)
