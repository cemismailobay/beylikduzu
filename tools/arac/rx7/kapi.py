# kapı sacı, yan cam, kapı altındaki marşpiyel
from iskelet import n
N = n('''
b1 .735 .826 .050
b2 .728 .850 -.430
h1 .808 .742 .050
h2 .808 .765 -.420
i1 .852 .640 .040
i2 .856 .660 -.420
j1 .869 .475 .020
j2 .868 .530 -.400
kg1 .853 .262 .040
kg2 .853 .310 -.310
sb1 .850 .150 .020
sb2 .851 .154 -.320
''')
F = {
 'govde:1': ['p0 d1 h1 b1 y0', 'b1 h1 h2 b2', 'b2 h2 e2 e1 q0', 'd1 d2 i1 h1', 'h1 i1 i2 h2', 'h2 i2 e3 e2', 'd2 d3 j1 i1', 'i1 j1 j2 i2', 'i2 j2 e4 e3', 'd3 d4 d5 kg1 j1', 'j1 kg1 kg2 j2', 'j2 kg2 e6 e5 e4'],
 'govde:0': ['d5 sb0 sb1 kg1', 'kg1 sb1 sb2 kg2', 'kg2 sb2 sb3 e6'],
 'yan_cam:0': ['y0 b1 y2 y1', 'b1 b2 y3b y3 y2', 'b2 q0 y5 y4 y3b']}
KESKIN = ['p0 y0', 'y0 b1 b2 q0']
YUM = ''
