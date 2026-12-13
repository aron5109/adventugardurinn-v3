# Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
"""Build Ljós, the original display alphabet used for short in-game labels."""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
import sys

# Each integer is one scan line. The low five bits are the ink.
letters = {
    'A':[14,17,17,31,17,17,17], 'B':[30,17,17,30,17,17,30],
    'C':[15,16,16,16,16,16,15], 'D':[30,17,17,17,17,17,30],
    'E':[31,16,16,30,16,16,31], 'F':[31,16,16,30,16,16,16],
    'G':[15,16,16,23,17,17,15], 'H':[17,17,17,31,17,17,17],
    'I':[7,2,2,2,2,2,7], 'J':[7,1,1,1,1,17,14],
    'K':[17,18,20,24,20,18,17], 'L':[16,16,16,16,16,16,31],
    'M':[17,27,21,21,17,17,17], 'N':[17,25,25,21,19,19,17],
    'O':[14,17,17,17,17,17,14], 'P':[30,17,17,30,16,16,16],
    'Q':[14,17,17,17,21,18,13], 'R':[30,17,17,30,20,18,17],
    'S':[15,16,16,14,1,1,30], 'T':[31,4,4,4,4,4,4],
    'U':[17,17,17,17,17,17,14], 'V':[17,17,17,17,17,10,4],
    'W':[17,17,17,21,21,27,17], 'X':[17,17,10,4,10,17,17],
    'Y':[17,17,10,4,4,4,4], 'Z':[31,1,2,4,8,16,31],
    'Þ':[16,30,17,17,30,16,16], 'Ð':[30,9,9,29,9,9,30],
    'Æ':[63,72,72,127,72,72,79], 'Ö':[10,0,14,17,17,17,17,17,14],
    '0':[14,17,19,21,25,17,14], '1':[4,12,4,4,4,4,14],
    '2':[30,1,1,14,16,16,31], '3':[30,1,1,14,1,1,30],
    '4':[2,6,10,18,31,2,2], '5':[31,16,16,30,1,1,30],
    '6':[14,16,16,30,17,17,14], '7':[31,1,2,4,8,8,8],
    '8':[14,17,17,14,17,17,14], '9':[14,17,17,15,1,1,14],
    '!':[1,1,1,1,1,0,1], '?':[14,17,1,2,4,0,4], ' ':[0],
    '.':[1], ',':[1,2], ':':[1,0,0,1,0], '·':[3,3,0,0,0],
    '/':[1,1,2,4,8,16,16], '-':[15,0,0,0], '+':[4,4,31,4,4,0],
    '%':[17,1,2,4,8,16,17], '–':[31,0,0,0], '…':[21],
}
for letter, base in zip('ÁÉÍÓÚÝ','AEIOUY'):
    letters[letter] = ([1,2] if base=='I' else [2,4]) + [0] + letters[base]

def build():
    font = FontBuilder(1200, isTTF=True)
    glyphs = {'.notdef':TTGlyphPen(None).glyph()}
    metrics = {'.notdef':(600,0)}
    mapping = {}
    for ch, rows in letters.items():
        name = 'uni%04X' % ord(ch)
        pen = TTGlyphPen(None)
        width = max(rows).bit_length() or 3
        # Cancel interior edges before tracing contours. At small sizes
        # individually rasterized squares leave hairline cracks between pixels.
        edges=set()
        for y, row in enumerate(reversed(rows)):
            for x in range(width):
                if row & (1 << (width-1-x)):
                    corners=[(x,y),(x,y+1),(x+1,y+1),(x+1,y),(x,y)]
                    for a,b in zip(corners,corners[1:]):
                        if (b,a) in edges:
                            edges.remove((b,a))
                        else:
                            edges.add((a,b))
        while edges:
            start,current=min(edges)
            previous=start
            pen.moveTo((start[0]*100+35,start[1]*100))
            edges.remove((start,current))
            while current!=start:
                dx,dy=current[0]-previous[0],current[1]-previous[1]
                # At a diagonal contact, keep disconnected islands separate.
                for u,v in [(dy,-dx),(dx,dy),(-dy,dx)]:
                    end=(current[0]+u,current[1]+v)
                    if (current,end) in edges:
                        if (dx,dy)!=(u,v):
                            pen.lineTo((current[0]*100+35,current[1]*100))
                        edges.remove((current,end))
                        previous,current=current,end
                        break
                else:
                    raise ValueError('Open contour for '+ch)
            pen.closePath()
        glyphs[name]=pen.glyph()
        metrics[name]=((6 if ch.isdigit() else width+1)*100,35 if ch!=' ' else 0)
        mapping[ord(ch)]=mapping[ord(ch.lower())]=name
    font.setupGlyphOrder(list(glyphs))
    font.setupCharacterMap(mapping)
    font.setupGlyf(glyphs)
    font.setupHorizontalMetrics(metrics)
    font.setupHorizontalHeader(ascent=1020, descent=-180)
    font.setupNameTable({'familyName':'Ljos','styleName':'Regular','fullName':'Ljós Regular',
                         'psName':'Ljos-Regular','copyright':'© 2026 Aron Þór Guðmundsson. All rights reserved.'})
    font.setupOS2(sTypoAscender=1020,sTypoDescender=-180,usWinAscent=1020,usWinDescent=180)
    font.setupPost()
    font.font['head'].created=font.font['head'].modified=3879964800
    font.font.recalcTimestamp=False
    font.font.flavor='woff'
    return font.font

if __name__=='__main__':
    target=Path(__file__).resolve().parents[1]/'assets/menu/ljos.woff'
    if '--check' in sys.argv:
        with TTFont(target) as existing:
            new=build()
            assert all(existing.getBestCmap().get(n)==g for n,g in new.getBestCmap().items())
            assert existing['glyf'].compile(existing)==new['glyf'].compile(new)
        print('Ljós glyphs and Icelandic character map verified.')
    else:
        build().save(target)
