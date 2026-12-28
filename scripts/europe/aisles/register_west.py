"""Check the three fifth-bay wall monuments against Darafsh's photographs.

The three adjacent views are frames 155–157, 15:52, 27 June 2016. With
only patchy overlap, use the height sequence of the masonry courses.
The two wall mouldings visible in the Edict frame and the EXIF camera
data provide the scale. This measures relative heights more reliably
than the horizontal centres, which are estimated from the end piers.
"""
from math import cos, sin

import numpy as np
from scipy.optimize import least_squares


def ordinate(c, row, depth=0):
    h, distance, angle, focal = c[:4]
    rise = (377.5-row)/focal
    return h+(distance-depth)*(sin(angle)+rise*cos(angle))/(cos(angle)-rise*sin(angle))


def across(c, u, row, depth=0):
    h, distance, angle, focal = c[:4]
    along = (distance-depth)*cos(angle)+(ordinate(c, row, depth)-h)*sin(angle)
    return (u-250)*along/focal


def fit():
    def edict_error(c):
        h, _, angle, f = c
        return [(h-1.62)/.08, (angle-.21)/.157, (f-562.5)/10, (c[1]-3.52)/.56,
                (ordinate(c, 52, .13)-4.4)/.036, (ordinate(c, 731, .103)-.548)/.051,
                (across(c, 373, 606, .098)-across(c, 345, 108, .098))/.05,
                (across(c, 112, 603, .098)-across(c, 148, 108, .098))/.05]

    c156 = least_squares(edict_error, [1.609, 3.59, .32, 562.5]).x
    lines = ordinate(c156, np.array([90, 137, 179, 233, 268, 311, 353, 419, 475, 548, 636]))
    print('156 (27 mm)', c156.round(5), 'first and last course', lines[[0, -1]].round(3))

    def match(name, rows, shift, mm, distance):
        focal = mm*500/24
        target = lines[shift:shift+len(rows)]

        def error(c):
            return [(c[0]-1.614)/.11, (c[1]-distance)/1.154,
                    (c[2]-.24)/.15, (c[3]-focal)/23,
                    *((ordinate(c, np.array(rows))-target)/.028)]

        c = least_squares(error, [1.61, distance, .22, focal]).x
        rms = np.sqrt(np.mean((ordinate(c, np.array(rows))-target)**2))
        print(name, c.round(5), len(rows), 'courses, RMS', round(1000*rms, 1), 'mm')
        assert rms < .024
        return c

    match('155 (54 mm)', [55, 149, 212, 293, 370, 488, 577, 697], 2, 54, 3.8)
    c157 = match('157 (39 mm)', [15, 72, 134, 199, 245, 300, 355, 431, 497, 572, 676], 0, 39, 4.56)
    # Frame 157 to Dall'Orto 4550. Depth estimates are shared with the
    # relief geometry. Do not infer a full survey precision from this fit.
    ties = [(76, 623, 8, 807, .371), (376, 622, 468, 807, .371),
            (84, 679, 24, 883, .229), (97, 527, 27, 650, .292),
            (360, 510, 451, 626, .366), (83, 503, 17, 627, .362),
            (128, 370, 92, 441, .257), (331, 370, 367, 441, .257),
            (151, 232, 121, 228, .179), (320, 216, 330, 216, .227),
            (145, 175, 95, 181, .316), (341, 178, 363, 181, .316),
            (250, 38, 225, 40, .075), (248, 70, 223, 68, .134)]

    def residual(c):
        h, distance, angle, f, i, j, u0 = c
        result = [(h-1.61)/.123, (distance-4.9)/1.3, (f-1190)/215,
                  (i-250)/11, (j-462.5)/24, u0/.068]
        for x, y, s, t, d in ties:
            u = across(c157, x, y, d)+.075
            v = ordinate(c157, y, d)
            depth = (distance-d)*cos(angle)+(v-h)*sin(angle)
            col = i+f*(u-u0)/depth
            row = j+f*((distance-d)*sin(angle)-(v-h)*cos(angle))/depth
            result.extend([(s-col)/15, (t-row)/15])
        return result

    p = least_squares(residual, [1.61, 4.81, .159, 1273, 247, 462, 0], loss='soft_l1').x
    print('IMG 4550 (u, h, distance, angle, f, cx, cy)', p[[6, 0, 1, 2, 3, 4, 5]].round(5))
    print('Horizontal estimate of Edict centre',
          round(2.81-across(c156, 342, 56, .113)+across(c156, 239, 420, .113), 3))


if __name__ == '__main__':
    fit()
