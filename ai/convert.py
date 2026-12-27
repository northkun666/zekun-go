"""Prepare the fixed 19x19 g170e-b10c128 model for WebAssembly inference.
Run once with Python 3 + NumPy and the original KataGo v8 .bin.gz.
"""
import gzip, io, json, pathlib, sys
import numpy as np

stream = io.BytesIO(gzip.open(sys.argv[1], 'rb').read())
arrays = {}

def token():
    return stream.readline().strip().decode('ascii')

def numbers(n):
    return [int(token()) for _ in range(n)]

def floats(n):
    assert stream.read(5) == b'@BIN@'
    x = np.frombuffer(stream.read(n*4), dtype='<f4')
    assert stream.read(1) == b'\n'
    return x

def weights(dims):
    name = token()
    shape = numbers(dims)
    if dims == 4:
        assert numbers(2) == [1, 1]
    arrays[name] = floats(int(np.prod(shape))).reshape(shape)

def norm():
    name, n, eps = token(), int(token()), float(token())
    scale, bias = numbers(2)
    mean, var = floats(n), floats(n)
    a = (floats(n) if scale else 1) / np.sqrt(var+eps)
    b = (floats(n) if bias else 0) - mean*a
    if not np.all(a==1):
        arrays[name+'/scale'] = a
    arrays[name] = b
    assert 'actv' in token()

assert token() == 'g170-b10c128-s1141046784-d204142634'
assert numbers(3) == [8,22,19] and token() == 'trunk'
assert numbers(6) == [10,128,128,96,32,32]
weights(4)
weights(2)
for i in range(1,11):
    kind = token()
    assert token() == 'rconv'+str(i)
    norm()
    weights(4)
    if kind == 'gpool_block':
        weights(4)
        norm()
        weights(2)
    else:
        assert kind == 'ordinary_block'
    norm()
    weights(4)
norm()
assert token() == 'policyhead'
weights(4)
weights(4)
norm()
weights(2)
norm()
weights(4)
weights(2)
assert token() == 'valuehead'
weights(4)
norm()
weights(2)
weights(1)
assert token() == 'v2/actv'
for size in (2,1,2,1,4):
    weights(size)
assert not stream.read().strip()
root = pathlib.Path(__file__).parent
with (root / 'g170.bin').open('wb') as out:
    for x in arrays.values():
        fp16 = x.astype('<f2')
        assert np.isfinite(fp16).all()
        out.write(fp16.tobytes())
(root / 'g170.json').write_text(json.dumps({k:v.shape for k,v in arrays.items()},indent=1))
parts = root / 'parts'
parts.mkdir(exist_ok=True)
data = (root / 'g170.bin').read_bytes()
for i in range(0, len(data), 1000000):
    (parts / f'g170-{i//1000000}.bin').write_bytes(data[i:i+1000000])
