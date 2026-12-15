"""Download public geospatial subsets. Run on a PC with Internet access."""
import argparse, csv, json, math, time, subprocess, sys, shutil, hashlib
from pathlib import Path
from datetime import datetime, timezone
from urllib.parse import quote
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

ROOT=Path(__file__).resolve().parent
W,S,E,N=106.35,-6.10,106.95,-5.15
BBOX=f'{W},{S},{E},{N}'
POLYGON=f'POLYGON (({W} {S}, {E} {S}, {E} {N}, {W} {N}, {W} {S}))'
SESSION=requests.Session()
SESSION.headers['User-Agent']='SeribuGIS-research/1.0 (regional subset downloader)'
SESSION.mount('https://',HTTPAdapter(max_retries=Retry(total=2,backoff_factor=2,status_forcelist=[429,500,502,503,504],allowed_methods=['GET','POST'],respect_retry_after_header=True)))
RAW=ROOT/'raw'; RAW.mkdir(exist_ok=True)
MANIFEST=ROOT/'download_manifest.json'

def save_json(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    temp=path.with_suffix(path.suffix+'.part'); temp.write_text(json.dumps(data,ensure_ascii=False),encoding='utf-8'); temp.replace(path)

def get(url,params=None,**kw):
    r=SESSION.get(url,params=params,timeout=(20,240),**kw);r.raise_for_status();return r

def js(url,params=None):
    data=get(url,params).json()
    if isinstance(data,dict) and ('error' in data or 'errors' in data):raise RuntimeError(str(data)[:500])
    return data

def fileget(url,path,params=None,kind=None):
    path.parent.mkdir(parents=True,exist_ok=True);temp=path.with_suffix(path.suffix+'.part')
    try:
        with get(url,params,stream=True) as r, temp.open('wb') as f:
            for chunk in r.iter_content(1024*1024):f.write(chunk)
        with temp.open('rb') as f: head=f.read(256)
        if not head or head.lstrip().lower().startswith((b'<html',b'<!doctype',b'<?xml')):raise ValueError('Empty file or HTML/XML error page')
        if kind=='tiff' and head[:4] not in (b'II*\x00',b'MM\x00*',b'II+\x00',b'MM\x00+'):raise ValueError('Not a TIFF: '+repr(head[:100]))
        if kind=='nc' and not head.startswith((b'CDF',b'\x89HDF')):raise ValueError('Not NetCDF: '+repr(head[:100]))
        temp.replace(path)
    finally:temp.unlink(missing_ok=True)
    return path

def arc(layer,path):
    q=layer+'/query'; p=dict(where='1=1',geometry=BBOX,geometryType='esriGeometryEnvelope',inSR=4326,spatialRel='esriSpatialRelIntersects',f='json',returnIdsOnly='true')
    meta=js(q,p)
    if 'objectIds' not in meta:raise RuntimeError('Server did not return object IDs')
    ids=meta['objectIds'] or []; features=[]
    for i in range(0,len(ids),100):
        data=js(q,dict(objectIds=','.join(map(str,ids[i:i+100])),outFields='*',returnGeometry='true',outSR=4326,f='geojson'))
        if data.get('type')!='FeatureCollection' or data.get('exceededTransferLimit'):raise RuntimeError('Incomplete/non-GeoJSON response')
        features+=data['features'];time.sleep(.3)
    if len(features)!=len(ids):raise RuntimeError(f'Expected {len(ids)}, received {len(features)}')
    save_json(path,dict(type='FeatureCollection',features=features));return [path]

def osm():
    tags={'coastlines':'way["natural"="coastline"]','islands':'nwr["place"~"^(island|islet)$"]','buildings':'nwr["building"]','roads':'way["highway"]','piers':'nwr["man_made"="pier"]','amenities':'nwr["amenity"]','tourism':'nwr["tourism"]','landuse':'nwr["landuse"]','natural':'nwr["natural"~"^(beach|wood|reef|wetland|scrub)$"]'}
    out=[]; errors=[]
    for name,selector in tags.items():
        path=RAW/'osm'/f'{name}.json'
        try:
            query=f'[out:json][timeout:180];{selector}({S},{W},{N},{E});out geom;'
            if not path.exists():
                r=SESSION.post('https://overpass-api.de/api/interpreter',data={'data':query},timeout=(20,240));r.raise_for_status();d=r.json()
                if 'elements' not in d or d.get('remark'):raise RuntimeError(str(d.get('remark','Missing elements')))
                save_json(path,d);time.sleep(3)
            out.append(path)
        except Exception as e:errors.append(f'{name}: {e}')
    if errors:raise RuntimeError('; '.join(errors)+f'; saved {len(out)} layers')
    return out

def raster(name,url,res):
    # Tile at source-like spacing and below BIG's maximum 4100 rows.
    nx=math.ceil((E-W)/res);ny=math.ceil((N-S)/res); out=[]
    for y in range(0,ny,2048):
        for x in range(0,nx,2048):
            cols=min(2048,nx-x);rows=min(2048,ny-y)
            b=[W+(E-W)*x/nx,S+(N-S)*y/ny,W+(E-W)*(x+cols)/nx,S+(N-S)*(y+rows)/ny]
            p=RAW/name/f'{name}_{x}_{y}.tif'
            if not p.exists():fileget(url+'/exportImage',p,dict(bbox=','.join(map(str,b)),bboxSR=4326,imageSR=4326,size=f'{cols},{rows}',format='tiff',pixelType='F32',interpolation='RSP_NearestNeighbor',f='image'),kind='tiff');time.sleep(.5)
            out.append(p)
    return out

def obis():
    out=RAW/'obis';out.mkdir(parents=True,exist_ok=True); records=[];after=None;seen=set()
    url='https://api.obis.org/v3/occurrence'
    while True:
        p={'geometry':POLYGON,'size':1000}
        if after:p['after']=after
        d=js(url,p);page=d.get('results')
        if not isinstance(page,list):raise RuntimeError('Unexpected OBIS schema')
        if not page:break
        for row in page:
            k=row.get('id')
            if k is None:raise RuntimeError('Missing pagination ID')
            if k not in seen:records.append(row);seen.add(k)
        new=page[-1]['id']
        if new==after:raise RuntimeError('Pagination stopped advancing')
        after=new;time.sleep(.2)
    save_json(out/'occurrences.json',records)
    fields=sorted({k for r in records for k in r})
    with (out/'occurrences.csv').open('w',newline='',encoding='utf-8-sig') as f:
        writer=csv.DictWriter(f,fieldnames=fields);writer.writeheader();writer.writerows(records)
    return [out/'occurrences.json',out/'occurrences.csv']

def overture():
    exe=shutil.which('overturemaps')
    if not exe:raise RuntimeError('Install overturemaps with pip first')
    p=RAW/'overture'/'buildings.geojson';p.parent.mkdir(parents=True,exist_ok=True)
    tmp=p.with_name('buildings.part.geojson');subprocess.run([exe,'download','--bbox='+BBOX,'-f','geojson','--type=building','-o',str(tmp)],check=True)
    d=json.loads(tmp.read_text(encoding='utf-8'));assert d['type']=='FeatureCollection';tmp.replace(p);return [p]

def coral():
    base='https://allencoralatlas.org/geoserver/ows';out=[]
    # Read advertised WFS names rather than assume the exact geomorphic name.
    from xml.etree import ElementTree as ET
    root=ET.fromstring(get(base,{'service':'WFS','request':'GetCapabilities','version':'2.0.0'}).content)
    names=[n.text for n in root.findall('.//{*}FeatureType/{*}Name') if n.text]
    for term in ['benthic','geomorphic']:
        candidates=[n for n in names if term in n.lower()]
        if not candidates:raise RuntimeError(f'{term} WFS layer not advertised; use Atlas AOI export')
        layer=next((n for n in candidates if 'verbose' in n.lower()),candidates[0]);features=[];offset=0
        while True:
            d=js(base,{'service':'WFS','version':'2.0.0','request':'GetFeature','typeNames':layer,'srsName':'urn:ogc:def:crs:OGC::CRS84','bbox':BBOX+',urn:ogc:def:crs:OGC::CRS84','outputFormat':'application/json','count':500,'startIndex':offset})
            batch=d['features'];features+=batch
            if not batch:break
            offset+=len(batch)
            total=d.get('numberMatched',d.get('totalFeatures'))
            if isinstance(total,int) and offset>=total:break
            if len(batch)<500:break
            if offset>=20000:raise RuntimeError('Large WFS subset; use official Atlas download rather than bulk scraping')
            time.sleep(1)
        p=RAW/'coral_atlas'/f'{term}.geojson';save_json(p,{'type':'FeatureCollection','features':features});out.append(p)
    return out

def sentinel():
    # Catalog only. Select scenes and clip bands via GIS; no full scenes downloaded by default.
    from datetime import date,timedelta
    url='https://earth-search.aws.element84.com/v1/search'
    r=SESSION.post(url,json={'collections':['sentinel-2-l2a'],'bbox':[W,S,E,N],'datetime':f'{date.today()-timedelta(days=365)}T00:00:00Z/{date.today()}T23:59:59Z','query':{'eo:cloud_cover':{'lt':20}},'limit':100},timeout=(20,120));r.raise_for_status();d=r.json()
    p=RAW/'sentinel2'/'scene_catalog_first_page.geojson';save_json(p,d);return [p]

def gebco():
    url='https://coastwatch.pfeg.noaa.gov/erddap/griddap/GEBCO_2020.nc?'+quote(f'elevation[({S}):1:({N})][({W}):1:({E})]',safe='():')
    return [fileget(url,RAW/'gebco'/'GEBCO_2020_subset.nc',kind='nc')]

J='https://gis-dpmptsp.jakarta.go.id/arcgis/rest/services/Hosted/'
B='https://geoservices.big.go.id/raster/rest/services/'
TASKS={
 'osm':osm,
 'big_coastline':lambda:arc('https://geoservices.big.go.id/rbi/rest/services/GARISPANTAI/GarisPantai_25K/MapServer/0',RAW/'big'/'coastline.geojson'),
 'demnas':lambda:raster('demnas',B+'DEMNAS/DEM_Indonesia/ImageServer',0.000074985),
 'batnas':lambda:raster('batnas',B+'BATNAS/Grid_Batimetri_Indonesia/ImageServer',0.0013888889),
 'dki_roads':lambda:arc(J+'Peta_Jalan_DKI/FeatureServer/1',RAW/'dki'/'roads.geojson'),
 'dki_landuse':lambda:arc(J+'Campuran_Guna_Lahan_New/FeatureServer/1',RAW/'dki'/'landuse.geojson'),
 'overture':overture,'obis':obis,'coral':coral,'gebco':gebco,'sentinel_catalog':sentinel,
}

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--only',nargs='+',choices=list(TASKS));args=parser.parse_args()
    manifest=json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    for name in args.only or TASKS:
        print('Downloading:',name,flush=True)
        try:
            files=TASKS[name]();entry={'status':'downloaded' if name!='sentinel_catalog' else 'catalog_only','files':[{'path':str(p.relative_to(ROOT)),'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in files]}
        except Exception as e:entry={'status':'failed_or_partial','error':str(e)}
        entry['checked_at']=datetime.now(timezone.utc).isoformat();manifest[name]=entry;save_json(MANIFEST,manifest);print(entry['status'],entry.get('error',''),flush=True)
    print('Manifest:',MANIFEST)
    return int(any(manifest[n]['status']=='failed_or_partial' for n in args.only or TASKS))
if __name__=='__main__':sys.exit(main())
