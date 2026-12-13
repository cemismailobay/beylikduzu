import pyarrow.parquet as pq, pyarrow.fs as pafs, pyarrow as pa, concurrent.futures as cf, pyarrow.compute as pc
fs = pafs.S3FileSystem(anonymous=True, region='us-west-2')
R = 'overturemaps-us-west-2/release/2026-11-18.0/theme=places/type=place/'
files = [f.path for f in fs.get_file_info(pafs.FileSelector(R)) if f.path.endswith('.parquet')]
X0, X1, Y0, Y1 = 28.55, 28.72, 40.94, 41.06
def scan(p):
    m = pq.ParquetFile(p, filesystem=fs).metadata; names = [m.schema.column(i).path for i in range(m.num_columns)]
    ix = {n: names.index(n) for n in ('bbox.xmin', 'bbox.xmax', 'bbox.ymin', 'bbox.ymax')}; hits = []
    for rg in range(m.num_row_groups):
        st = {k: m.row_group(rg).column(i).statistics for k, i in ix.items()}
        if st['bbox.xmin'].min > X1 or st['bbox.xmax'].max < X0 or st['bbox.ymin'].min > Y1 or st['bbox.ymax'].max < Y0: continue
        hits.append(rg)
    return p, hits
with cf.ThreadPoolExecutor(32) as ex: res = [r for r in ex.map(scan, files) if r[1]]
def read(a):
    p, hits = a; f = pq.ParquetFile(p, filesystem=fs); cols = [c for c in ['id','bbox','names','categories','confidence','brand','addresses'] if c in f.schema_arrow.names]; t = f.read_row_groups(hits, columns=cols); b = t.column('bbox').combine_chunks()
    return t.filter(pc.and_(pc.and_(pc.less_equal(b.field('xmin'), X1), pc.greater_equal(b.field('xmax'), X0)), pc.and_(pc.less_equal(b.field('ymin'), Y1), pc.greater_equal(b.field('ymax'), Y0))))
with cf.ThreadPoolExecutor(16) as ex: ts = list(ex.map(read, res))
T = pa.concat_tables(ts, promote_options='default'); pq.write_table(T, 'ov/places.parquet'); print('rows', T.num_rows)
