"""Puts the measurements of real.py (one <name>.json per vehicle) together as public/cars/cars.json. python info.py <folder> <public/cars>"""
import json, sys
IN, OUT = sys.argv[1:3]
MORE = { # py: heights of the plates, front and back; eye: driver's eye, [forward, up(, left)]; seat: where a rider sits, [forward, up]
 'swift': dict(H=1.53, W=1.735, py=[.40, .74], eye=[-.06, 1.21]), 'city': dict(W=1.695, py=[.44, .80], eye=[.08, 1.17], wheel='wheel_swift'), 'punch': dict(H=1.615, W=1.742, py=[.42, .60], eye=[-.04, 1.33], wheel='wheel_swift'),
 'thar': dict(H=1.844, W=1.82, py=[.62, .62], eye=[-.28, 1.54], off=1), 'scorpio': dict(H=1.98, W=1.82, py=[.55, .84], eye=[-.06, 1.63], off=1), 'fortuner': dict(H=1.8, W=1.855, py=[.62, .87], eye=[.08, 1.5], off=1),
 'auto': dict(W=1.3, py=[None, .42], eye=[.2, 1.34, 0], map=1, two=0, seat=[-.02, .1], wheel=''), 'bullet': dict(W=.74, H=1.1, py=[None, .62], eye=[-.36, 1.55, 0], two=1, seat=[-.33, .38]),
}
R = {}; old = {'L': 1.83, 'W': .7, 'H': 1.16, 'r': .215, 'ax': [.6, -.62], 'tz': 0, 'tw': .1, 'eye': [-.42, 1.52], 'two': 1, 'wheel': 'wheel_road', 'py': [None, .46], 'seat': [-.4, .33]}
for k, m in MORE.items(): R[k] = {**json.load(open(f'{IN}/{k}.json')), 'wheel': f'wheel_{k}', **m}
for k, i in R.items():
    if i['wheel'] and i['wheel'] != f'wheel_{k}': i['ws'] = round(i['r'] / R[i['wheel'][6:]]['r'], 3)
R['scooty'] = old; json.dump(R, open(f'{OUT}/cars.json', 'w', newline='\n'), separators=(',', ':')); print(R['city'])
