import pyarrow.parquet as pq, pyarrow.fs as pafs, pyarrow as pa, sys, concurrent.futures as cf
fs = pafs.S3FileSystem(anonymous=True, region='us-west-2')
R = 'overturemaps-us-west-2/release/2026-11-18.0/theme=transportation/type=segment/'
files = [f.path for f in fs.get_file_info(pafs.FileSelector(R)) if f.path.endswith('.parquet')]
print(len(files), flush=True)
X0, X1, Y0, Y1 = 28.55, 28.72, 40.94, 41.06
def scan(p):
    m = pq.ParquetFile(p, filesystem=fs).metadata; sch = m.schema.to_arrow_schema(); hits = []
    names = [m.schema.column(i).path for i in range(m.num_columns)]
    ix = {n: names.index(n) for n in ('bbox.xmin', 'bbox.xmax', 'bbox.ymin', 'bbox.ymax')}
    for rg in range(m.num_row_groups):
        g = m.row_group(rg); st = {k: g.column(i).statistics for k, i in ix.items()}
        if st['bbox.xmin'].min > X1 or st['bbox.xmax'].max < X0 or st['bbox.ymin'].min > Y1 or st['bbox.ymax'].max < Y0: continue
        hits.append(rg)
    return p, hits
with cf.ThreadPoolExecutor(32) as ex: res = [r for r in ex.map(scan, files) if r[1]]
print('files with hits', len(res), sum(len(h) for _, h in res), flush=True)
cols = ['id','geometry','bbox','subtype','class','subclass','names','connectors','road_flags','speed_limits','access_restrictions','road_surface','width_rules','level_rules','routes']
out = []
def read(a):
    p, hits = a; f = pq.ParquetFile(p, filesystem=fs); have = [c for c in cols if c in f.schema_arrow.names]; t = f.read_row_groups(hits, columns=have)
    b = t.column('bbox').combine_chunks(); import pyarrow.compute as pc
    mask = pc.and_(pc.and_(pc.less_equal(b.field('xmin'), X1), pc.greater_equal(b.field('xmax'), X0)), pc.and_(pc.less_equal(b.field('ymin'), Y1), pc.greater_equal(b.field('ymax'), Y0)))
    return t.filter(mask)
with cf.ThreadPoolExecutor(16) as ex: ts = list(ex.map(read, res))
T = pa.concat_tables(ts, promote_options='default'); pq.write_table(T, 'ov/seg.parquet'); print('rows', T.num_rows)
