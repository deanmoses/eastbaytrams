"""The letters, drawn once at Regular weight. Bold is derived in weights.py.

What makes the style (keep these when adding or changing letters):
  - High waist: B E F H K P R and Y divide well above the middle.
  - The A is the exception: broad, with a low, slightly sagging crossbar.
  - R and K have a leg that kicks out along the baseline; Q's tail echoes it.
  - Stems flare a little at the ends; arms end in a droop or a small upturn.
  - Left diagonals and right diagonals differ in thickness. Nothing is mirrored.
"""
from .drawing import box, ellipse, join, mirrored, rotated, shape, stroke, trim

STEM = 112      # main vertical thickness
FLARE = 13      # how much stems widen at their ends
FOOT = dict(start=44, reach=130)            # splayed foot (or top) of a diagonal
BOTH = dict(start=44, end=44, reach=130)

# Radii for easing corners: (inside, outside)
DEFAULT_CORNERS = (9, 3)
CORNERS = {c: (0.1, 8) for c in ".,·:;-–—"} | {"+": (0.1, 6)}


# --- shared parts -----------------------------------------------------------

def stem(x, bottom=0, top=700, width=STEM, foot=FLARE, head=FLARE):
    return stroke(f"M{x} {bottom}L{x} {top}", width, foot, head)

def top_arm(x):
    return shape(f"M20 700L{x-22} 700Q{x+2} 700 {x} 676Q{x-4} 632 {x-52} 618L20 618")

def middle_arm(x, y):
    return shape(f"M20 {y}L{x-40} {y}Q{x} {y} {x-2} {y-38}Q{x-6} {y-80} {x-60} {y-78}L20 {y-78}")

def bottom_arm(x, left=20):
    return shape(f"M{left} 0L{x-60} 0Q{x-10} 6 {x} 98Q{x-20} 82 {x-60} 82L{left} 82")

ROUND = shape("M290 712C124 712 -4 556 -4 336C-4 126 118 -12 290 -12C462 -12 584 126 584 336C584 556 456 712 290 712")
ROUND_INSIDE = shape("M290 622C196 622 116 510 116 338C116 176 184 78 290 78C396 78 464 176 464 338C464 510 384 622 290 622")
RING = ROUND.difference(ROUND_INSIDE)


# --- capitals ---------------------------------------------------------------

def capitals():
    g = {}
    s = stem(56)

    a_left = trim(stroke("M20 -60C112 190 176 420 236 720", [(0, 100), (1, 96)], **FOOT))
    a_bar = shape("M110 246Q250 210 400 246L408 164Q250 132 100 164")
    g["A"] = join(a_left, a_bar,
                  trim(stroke("M492 -60C402 190 330 420 262 720", [(0, 124), (1, 110)], **FOOT)))
    # Alternate A with a kicked leg, reached through stylistic set 1.
    g["A.alt"] = join(a_left, a_bar,
                      shape("M214 700L318 700C352 540 398 370 462 196C490 112 520 56 590 54L579 4"
                            "C480 -8 416 20 376 110C320 236 270 420 214 640"))

    b_top = shape("M0 700L205 700C325 700 382 652 382 586C382 514 318 462 235 436L0 392")
    b_top_in = shape("M112 620L196 620C244 620 264 604 264 580C264 540 200 502 112 488")
    b_low = shape("M60 462L230 452C372 430 458 344 458 228C458 86 340 0 172 0L0 0L0 200")
    b_low_in = shape("M112 82L180 82C280 82 338 132 338 222C338 312 262 376 112 396")
    g["B"] = (join(s, b_top.difference(b_top_in), b_low.difference(b_low_in))
              .difference(b_top_in).difference(b_low_in))

    g["C"] = RING.difference(shape("M290 350L700 1000L1100 1000L1100 -400L900 -400L300 330"))
    g["D"] = join(s, shape("M20 700L186 700C414 700 552 562 552 336C552 120 410 0 186 0L20 0")
                  .difference(shape("M112 618L182 618C342 618 432 512 432 336C432 168 344 82 182 82L112 82")))
    g["E"] = join(s, top_arm(335), middle_arm(292, 474), bottom_arm(372))
    g["F"] = join(s, top_arm(335), middle_arm(292, 462))
    g["G"] = join(RING.difference(shape("M290 350L900 350L900 1000L700 1000L300 380")),
                  ROUND.intersection(shape("M322 350Q322 272 372 270L700 270L700 350")))
    g["H"] = join(s, stem(436), box(60, 392, 430, 474))
    g["I"] = s
    g["J"] = stroke("M214 700L214 200C214 96 150 44 30 62", [(0, 112), (.55, 112), (1, 72)], 13, 0)
    g["K"] = join(s,
                  trim(stroke("M40 330C176 420 270 556 372 730", [(0, 60), (.3, 74), (1, 104)]))
                  .intersection(box(50, 0, 900, 800)),
                  shape("M170 436L236 500C318 372 362 232 406 130C434 74 462 42 512 48L502 4"
                        "C418 -4 362 26 324 96C280 178 250 300 170 436"))
    g["L"] = join(s, bottom_arm(345))
    g["M"] = join(trim(stroke("M44 -60C74 220 100 480 118 720", [(0, 96), (1, 100)], **FOOT)),
                  trim(stroke("M608 -60C578 220 550 480 532 720", [(0, 122), (1, 122)], **FOOT)),
                  trim(stroke("M126 740C190 560 260 390 334 262", [(0, 122), (1, 104)])),
                  trim(stroke("M536 740C470 560 400 390 322 262", [(0, 96), (1, 96)])),
                  ).difference(box(200, 150, 450, 268))
    g["N"] = join(stem(50, width=94), stem(462, width=94),
                  trim(stroke("M74 760C190 520 320 260 446 -40", 118)))
    g["O"] = RING
    g["P"] = join(s, shape("M20 700L205 700C332 700 396 646 396 566C396 478 316 412 190 384L60 366")
                  .difference(shape("M112 620L200 620C254 620 278 600 278 562C278 512 214 474 112 456")))
    g["Q"] = join(RING, shape("M262 214C372 186 420 60 500 -34C556 -98 626 -124 712 -108L714 -60"
                              "C642 -62 594 -26 548 34C488 116 426 236 300 260"))
    g["R"] = join(s, shape("M0 700L205 700C332 700 396 648 396 574C396 492 316 428 190 400L60 380"),
                  shape("M150 410C232 300 262 190 314 96C352 26 408 -4 492 4L502 48"
                        "C452 42 424 74 396 130C352 228 310 330 236 446"),
                  ).difference(shape("M112 620L200 620C254 620 278 602 278 568C278 522 214 486 112 470"))
    g["S"] = stroke("M326 628C288 652 244 662 204 660C120 656 68 612 68 548C68 474 134 444 210 406"
                    "C296 364 352 308 352 208C352 102 276 40 178 40C120 40 74 54 36 84",
                    [(0, 66), (.2, 84), (.5, 122), (.8, 98), (1, 72)])
    g["T"] = join(stem(216), shape("M8 590Q10 700 70 700L362 700Q422 700 424 590Q398 618 352 618"
                                   "L80 618Q34 618 8 590"))
    g["U"] = join(shape("M0 600L0 250C0 80 90 -12 246 -12C402 -12 488 80 488 250L488 600L394 600"
                        "L394 250C394 130 340 78 252 78C162 78 112 130 112 250L112 600"),
                  stem(56, 400, 700, foot=0), stem(441, 400, 700, width=94, foot=0))
    g["V"] = join(trim(stroke("M6 770C62 530 142 250 268 -50", [(0, 104), (1, 112)], **FOOT)),
                  trim(stroke("M516 770C466 530 390 250 264 -50", [(0, 84), (1, 92)], **FOOT)))
    g["W"] = join(trim(stroke("M6 770C44 530 110 250 208 -50", [(0, 104), (1, 110)], **FOOT)),
                  trim(stroke("M200 -50C244 170 306 330 392 500", [(0, 90), (1, 88)])),
                  trim(stroke("M350 500C432 330 506 170 560 -50", [(0, 112), (1, 110)])),
                  trim(stroke("M790 770C744 530 666 250 552 -50", [(0, 84), (1, 92)], **FOOT)),
                  ).difference(box(230, 446, 560, 800))
    g["X"] = join(trim(stroke("M10 770C92 600 182 480 248 390C332 276 414 130 500 -70",
                              [(0, 104), (.5, 118), (1, 112)], **BOTH)),
                  trim(stroke("M484 770C404 590 308 476 240 386C170 290 88 130 8 -70",
                              [(0, 82), (1, 88)], **BOTH)))
    g["Y"] = join(stem(232, 0, 340, head=0),
                  trim(stroke("M38 720C92 560 150 430 232 322", [(0, 112), (1, 104)])),
                  trim(stroke("M430 720C376 560 314 430 232 322", [(0, 96), (1, 104)])))
    g["Z"] = join(shape("M22 578Q24 700 88 700L424 700L424 618L100 618Q52 618 22 578"),
                  shape("M294 632L424 632L424 694L146 60L14 60L14 82"), bottom_arm(452, 14))
    return g


# --- numerals ---------------------------------------------------------------

def numerals():
    g = {}
    g["0"] = ellipse(232, 350, 232, 362).difference(ellipse(232, 350, 118, 274))
    g["1"] = join(stem(176), shape("M24 566C84 586 112 634 104 700L200 700L200 590L122 560Q70 532 24 528"))
    g["2"] = join(stroke("M50 520C62 616 128 662 210 658C306 652 352 598 346 520C338 408 196 270 92 50",
                         [(0, 72), (.25, 86), (.55, 118), (1, 104)]),
                  bottom_arm(420, 48)).difference(box(-60, -60, 48, 140))
    g["3"] = join(shape("M36 578Q38 700 98 700L386 700L386 662L300 618L110 618Q64 618 36 578"),
                  shape("M272 640L386 690L386 662L240 430L142 436"),
                  stroke("M142 404C292 412 374 340 368 218C360 98 280 38 176 40C118 42 72 58 34 92",
                         [(0, 64), (.2, 86), (.5, 122), (.78, 96), (1, 72)]),
                  ).difference(box(40, 300, 142, 480))
    g["4"] = join(stem(326, head=0), shape("M270 700L382 700L122 252L12 252"),
                  shape("M12 252L452 252L440 170L12 170"))
    g["5"] = join(shape("M78 700L346 700Q374 700 372 676Q368 632 320 618L78 618"),
                  shape("M78 700L166 700L160 420L78 380"),
                  stroke("M30 356C96 424 160 446 220 442C322 434 378 350 372 230"
                         "C364 102 280 38 176 40C118 42 72 58 34 92",
                         [(0, 70), (.2, 84), (.55, 122), (.8, 96), (1, 72)])
                  .difference(box(-60, 250, 78, 800)))
    bowl_in = ellipse(226, 220, 112, 150)
    g["6"] = join(ellipse(226, 222, 226, 234).difference(bowl_in),
                  stroke("M392 668C230 616 58 470 56 226", [(0, 74), (.6, 108), (1, 112)]),
                  ).difference(bowl_in)
    g["7"] = join(shape("M12 578Q14 700 78 700L424 700L378 618L300 618L90 618Q42 618 12 578"),
                  trim(stroke("M388 760C290 470 190 260 158 -60", [(0, 92), (1, 122)], end=40, reach=130)))
    g["8"] = (join(ellipse(216, 532, 174, 180), ellipse(216, 222, 216, 234))
              .difference(ellipse(216, 536, 84, 100)).difference(ellipse(216, 218, 108, 150)))
    g["9"] = rotated(g["6"], (226, 350))
    return g


# --- punctuation ------------------------------------------------------------

def punctuation():
    def square(x, y):
        return box(x, y, x + 112, y + 112)

    def comma(x, y):
        return shape(f"M{x} {y+112}L{x+112} {y+112}L{x+112} {y+20}Q{x+100} {y-80} {x+10} {y-120}"
                     f"L{x-6} {y-92}Q{x+44} {y-56} {x+48} {y}L{x} {y}")

    g = {}
    g["."] = square(0, 0)
    g[","] = comma(6, 0)
    g[":"] = join(square(0, 0), square(0, 330))
    g[";"] = join(comma(6, 0), square(6, 330))
    g["·"] = square(0, 294)                     # the square word dot
    g["…"] = join(square(0, 0), square(210, 0), square(420, 0))
    g["!"] = join(square(6, 0), shape("M0 700L124 700L92 200L32 200"))
    g["?"] = join(square(120, 0),
                  stroke("M44 556C64 632 120 664 194 660C286 654 330 604 324 530C316 436 180 400 176 200",
                         [(0, 72), (.25, 84), (.6, 116), (1, 84)]))
    g["’"] = comma(6, 588)
    g["‘"] = rotated(g["’"])
    g["”"] = join(comma(6, 588), comma(166, 588))
    g["“"] = rotated(g["”"], (139, 584))
    g["-"] = box(0, 296, 220, 378)
    g["–"] = box(0, 296, 420, 378)
    g["—"] = box(0, 296, 700, 378)
    g["+"] = join(box(0, 300, 360, 378), box(141, 160, 219, 518))
    g["/"] = stroke("M20 -60L300 760", 80)
    g["("] = stroke("M210 780C20 600 20 60 210 -110", [(0, 54), (.5, 104), (1, 54)])
    g[")"] = mirrored(g["("])
    g["&"] = stroke("M500 372C468 180 350 42 200 42C104 42 52 104 56 186C62 286 150 330 228 390"
                    "C302 446 330 498 326 556C320 628 270 662 214 658C152 654 118 606 128 540"
                    "C146 430 310 250 392 146C440 86 480 46 566 50",
                    [(0, 62), (.12, 82), (.3, 106), (.5, 84), (.68, 82), (.88, 118), (1, 56)])
    return g


CORNERS["…"] = CORNERS["."]


def draw():
    """Every glyph, before corners are eased. Keys are characters, plus 'A.alt'."""
    return capitals() | numerals() | punctuation()
