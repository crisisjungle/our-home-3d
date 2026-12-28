"""Vector observations of the terrace floor. No panorama pixels required.

The irregular joints observed between the tables in views 17 and 15 of
the Bricks tour have been traced by hand. The patch does not constitute a
full plan. Indices at left are visual tint families. All other numbers are
screen coordinates at 1376 x 815 while looking straight down. The two
faint camera masks, seats and shadows do not supply joint positions.
"""
import argparse
from pathlib import Path
import numpy as np
import cv2 as cv
from scipy.ndimage import distance_transform_edt
from PIL import Image

SCREEN17 = """
2 322 141 453 139 479 147 501 167 398 234 357 272 342 269 320 244
1 391 260 431 231 453 218 467 244 401 269
4 453 211 489 189 513 224 469 241
5 495 188 520 171 535 169 549 207 517 220
0 512 140 543 137 547 163 525 164
4 544 173 553 137 630 139 628 168 615 183 571 185
3 533 223 597 189 602 216 583 262 541 242
4 626 186 639 148 696 147 721 155 774 192 745 211 722 215 619 209
3 649 224 688 222 696 249 655 254
6 700 222 749 221 728 250 721 253
2 724 137 816 127 820 161 750 164
3 752 228 806 172 821 181 842 215 817 281 790 277
4 828 135 984 115 1011 146 954 210 853 223
3 960 211 1014 156 1045 198 1012 231
1 782 289 818 288 844 303 833 352 793 341
6 843 230 879 238 919 282 877 294 835 271
4 920 224 962 224 946 288 934 290
0 970 245 1021 243 1011 286 971 281
3 864 298 946 314 924 375 892 357
0 954 324 1018 301 1036 369 974 354
4 862 354 914 385 866 489 823 458
2 891 451 942 350 979 370 917 451
4 930 458 995 375 1033 393 1022 451
4 902 491 928 462 988 508 956 584 913 600
5 983 499 1030 489 1025 559 966 585
6 784 500 878 494 898 542 874 564 762 548
5 740 553 810 572 807 607 729 599
4 829 584 865 570 877 593 884 662 838 646 824 622
6 715 611 789 615 836 655 773 668 717 655
2 883 603 915 611 944 680 886 674
5 924 606 965 628 972 664
2 654 657 715 667 725 705 644 701
2 656 573 685 564 697 640 667 634 629 584
2 565 635 614 590 654 627 649 676 626 692 569 659
5 535 541 594 526 622 570 565 601 543 590
3 438 629 494 571 552 641 526 657 473 636
5 492 550 502 494 559 518 551 545 529 587
5 409 529 487 550 454 592 404 636
5 387 504 411 477 482 488 494 511 473 526 399 521
5 327 546 396 536 399 616 369 624 327 616
4 300 621 416 639 418 704 303 675
0 332 461 398 477 377 516 330 529
6 322 350 362 354 408 457 312 439
5 425 414 438 290 484 263 486 340 469 409 450 418
5 332 284 372 275 419 298 405 366 357 337
1 391 375 407 373 413 405 397 401
4 479 374 496 241 525 231 545 336 539 353
3 483 388 509 381 503 400 489 406
6 424 422 477 429 537 462 559 490 545 497 441 462
2 284 291 283 183 309 183 333 276
"""

# A second continuous strip measured on the neighbouring panorama.
SCREEN15 = """
0 868 374 886 358 950 413 931 477 859 491
3 937 295 991 307 1029 334 1016 407 958 401 916 380
3 947 420 1016 415 1081 434 1046 493 953 478
2 1077 456 1116 460 1131 481 1095 500 1064 494
6 917 492 1056 504 1044 569 985 557 917 534
3 848 533 911 499 908 564 857 558
3 1036 591 1070 543 1111 588 1095 655 1074 656
5 945 564 987 575 1027 613 1012 651 951 603
4 917 555 939 566 935 608 923 597
4 1037 350 1081 328 1139 391 1132 425 1030 400
3 1096 508 1134 509 1114 573 1075 520
4 872 271 899 252 915 273 910 313 882 312
"""


def draw(mask, code, text, dx, dy, circular=False):
    h, w = mask.shape
    for entry in text.strip().splitlines():
        kind, *points = map(int, entry.split())
        pts = np.array(points, dtype='i4').reshape(-1, 2) + [dx, dy]
        ix = len(code)
        code.append(kind)
        if circular:
            # Only use complete outlines from scene 15 to span the
            # blind spot of the other camera.
            if np.linalg.norm((pts.mean(0)-[370, 271])/[180, 161]) > 1.2:
                continue
        for a in [-w, 0, w]:
            for c in [-h, 0, h]:
                tmp = np.zeros_like(mask)
                cv.fillPoly(tmp, [np.int32(pts+[a,c])], ix)
                mask[mask == 0] = tmp[mask == 0]


def measure(out):
    # 42 cm between the photographed chair feet (150 pixels). The
    # pavers have no separate scale bar. Use this as an approximate repeat.
    width, height = 706, 550
    owner = np.zeros((height, width), np.int16)
    code = [0]
    draw(owner, code, SCREEN17, -305, -130)
    draw(owner, code, SCREEN15, -637, -221, circular=True)
    whole = np.tile(owner, (3, 3))
    dist, nearest = distance_transform_edt(whole == 0, return_indices=True)
    extended = whole[tuple(nearest)]
    kernel = np.ones((3, 3), np.uint8)
    border = (cv.erode(extended, kernel) != cv.dilate(extended, kernel))
    inside = distance_transform_edt(~border)
    region = np.s_[height:2*height, width:2*width]
    # Encode a tint index, distance to a joint and a local height
    # profile. These are measurement channels, not photograph colours.
    covered = float(np.mean(owner != 0))
    tint = np.array(code, dtype='f4')[extended]
    t = inside / np.clip(4.46 + .53*dist, 4.52, 8.52)
    bevel = np.clip((t-.33)*.866, 0., 1.)
    height_map = cv.GaussianBlur(bevel, (0, 0), 1.33)
    maps = np.stack([tint[region]/6., np.clip(t[region]*.5, 0., 1.), height_map[region]], 2)
    print(len(np.unique(extended[region])), 'outlines;', 'coverage %', round(100*covered,1),
          '99th %ile infill px', round(np.percentile(dist[region], 99), 2))
    assert (owner.size > 0 and covered > .665)
    Image.fromarray(np.uint8(255. * maps+.5)).save(out, lossless=True, method=6)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('out', type=Path)
    measure(p.parse_args().out)
