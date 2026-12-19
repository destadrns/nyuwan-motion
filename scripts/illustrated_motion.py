"""Original full-frame editorial artwork. Progress always spans the scheduled frames."""
from functools import lru_cache
from math import atan2, sin, cos, pi, tau, sqrt
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageColor

INK = "#122037"
CREAM = "#fff0ca"
GOLD = "#ffb638"
RED = "#e04830"
TEAL = "#167975"
ROOT = Path(__file__).resolve().parents[1]


def ease(t):
    u = max(0, min(1, t))
    return u*u*(3-2*u)


def blend(a, b, amount):
    return tuple(round(x+(y-x)*amount) for x,y in zip(ImageColor.getrgb(a),ImageColor.getrgb(b)))


@lru_cache(maxsize=16)
def font(size):
    return ImageFont.truetype(str(ROOT/"animations/styles/stick-figure/engine/template/web/fonts/Poppins-Bold.ttf"),size)


def sky(top, bottom):
    ramp = np.linspace(top, bottom, 960).astype("uint8")
    return Image.fromarray(ramp[:, None, :]).resize((540,960))


def page(top, bottom):
    return sky(ImageColor.getrgb(top),ImageColor.getrgb(bottom))


def disc(d,x,y,r,color):
    d.ellipse((x-r,y-r,x+r,y+r),fill=color)


def line(d,points,color,width=2):
    d.line(points,fill=color,width=width,joint="curve")


def label(d,x,y,text,size,color):
    d.text((x,y),text,fill=color,font=font(size),anchor="mm")


def tower(d,x,y,w,h,color,light,seed):
    d.rectangle((x,y,x+w,y+h),fill=color)
    d.rectangle((x+6,y-5,x+w-10,y),fill=color)
    for row in range(8,int(h)-5,16):
        for col in range(5,int(w)-6,13):
            if (row*17+col+seed)%7<3:
                d.rectangle((x+col,y+row,x+col+6,y+row+7),fill=light)


def city(d,t,horizon,light):
    for row,color in enumerate(("#716687","#494568","#29314d")):
        for i in range(-2,12):
            x=i*64+row*17-(row+1)*t*19
            h=54+int(52*(1+sin(i*24+row*9)))+42*(2-row)
            tower(d,x,horizon-h,60,h,color,light,i)


def invitation(t):
    im=page("#4c191d","#d75131")
    d=ImageDraw.Draw(im)
    for i in range(20):
        a=i*tau/20+.12*t
        d.polygon([(270,422),(270+750*cos(a),422+750*sin(a)),
                   (270+750*cos(a+.09),422+750*sin(a+.09))],fill="#982e24")
    y=round(460-60*ease(t/.24))
    d.ellipse((44,541,502,607),fill="#6c2021")
    opening=ease((t-.08)/.29)
    d.polygon([(61,y-42),(265,y+120-290*opening),(470,y-42),(470,y+156),(61,y+156)],fill="#ac5123")
    rise=ease((t-.20)/.28)
    top=y-30-round(147*rise+10*sin(pi*ease((t-.39)/.17)))
    d.rectangle((82,top,449,y+141),fill=CREAM)
    d.rectangle((95,top+11,436,y+130),outline="#b4824c",width=2)
    label(d,265,top+46,"UNDANGAN",37,INK)
    label(d,265,top+88,"Clash of Champions",23,TEAL)
    for j in range(3):
        line(d,[(135,top+118+j*12),(391-j*22,top+118+j*12)],"#c5a479",3)
    d.polygon([(61,y-42),(266,y+68),(470,y-42),(470,y+155),(61,y+155)],fill="#e79126")
    d.polygon([(61,y+155),(265,y+20),(470,y+155)],fill="#ffbd4b")
    line(d,[(61,y+155),(265,y+20),(470,y+155)],"#ffe299",3)
    if opening<.5:
        d.polygon([(61,y-42),(265,y+120-290*opening),(470,y-42)],fill=GOLD)
    u=ease((t-.48)/.24)
    x=round(690-345*u-42*sin(pi*ease((t-.61)/.34)))
    cy=round(550-190*u-56*sin(pi*u)+12*sin(pi*ease((t-.73)/.23)))
    angle=.87+.36*sin(pi*ease((t-.54)/.29))
    def grip(r):
        return x+r*cos(angle),cy+r*sin(angle)
    line(d,[grip(85),grip(224)],INK,31)
    line(d,[grip(85),grip(195)],"#376873",13)
    disc(d,x,cy,98,INK)
    disc(d,x,cy,87,"#ffde94")
    disc(d,x,cy,80,CREAM)
    label(d,x,cy+10,"?",119,RED)
    d.arc((x-68,cy-68,x+68,cy+68),199,266,fill="white",width=6)
    return im


def hospital(t):
    u=ease((t-.17)/.57)
    night=sin(pi*u)
    top=blend("#317598","#171730",night)
    base=blend("#ffca70","#665582",night)
    im=sky(top,base)
    d=ImageDraw.Draw(im)
    # Sun sets, moon crosses behind the clock, morning sun rises opposite.
    disc(d,434+42*u,203+440*ease(u/.36),45,GOLD)
    disc(d,430-340*u,421-289*night,32,CREAM)
    disc(d,104-35*u,636-434*ease((u-.64)/.36),45,GOLD)
    city(d,t,576,blend("#a6caca","#ffcb6c",night))
    d.rectangle((28,394,499,585),fill="#123345")
    d.rectangle((46,407,483,574),fill="#34797e")
    for i in range(12):
        x=58+i*35
        for j in range(5):
            y=420+29*j
            d.rectangle((x,y,x+23,y+18),fill=CREAM if (i+j*3+int(4*u))%6 else INK)
            line(d,[(x+11,y),(x+11,y+18)],TEAL)
    d.rectangle((184,376,346,585),fill=INK)
    d.rectangle((201,417,329,580),fill="#426372")
    d.rectangle((224,508,307,580),fill="#8fc4c4")
    line(d,[(266,508),(266,580)],INK,4)
    d.rectangle((207,493,324,510),fill=RED)
    label(d,265,502,"BANGSAL",14,CREAM)
    cx,cy=265,303
    for radius,color in [(137,INK),(129,GOLD),(124,INK),(116,CREAM)]:
        disc(d,cx,cy,radius,color)
    def hand(r,turn):
        return cx+r*sin(turn*tau), cy-r*cos(turn*tau)
    for i in range(60):
        line(d,[hand(106,i/60),hand(97 if i%5==0 else 102,i/60)],INK,3 if i%5==0 else 1)
    for i in (3,6,9,12):
        label(d,*hand(82,i/12),str(i),19,INK)
    line(d,[(cx,cy),hand(62,(15+16*u)/12)],RED,8)
    line(d,[(cx,cy),hand(92,16*u)],INK,4)
    disc(d,cx,cy,6,INK)
    d.rectangle((0,579,540,960),fill=INK)
    for i in range(7):
        x=(i*100-125*t)%700-90
        line(d,[(x,816),(x+48,816)],"#7c887d",4)
    minutes=round(16*60*u)+900
    label(d,265,752,f"{minutes//60%24:02d}.{minutes%60:02d}",37,CREAM)
    return im

def tickets(t):
    im=page("#072e3f","#12897a")
    d=ImageDraw.Draw(im)
    for j in range(15):
        d.arc((-400+j*47,54+j*20,499+j*54,823+j*21),74,269,fill="#206065",width=3)
    for i,color in enumerate((RED,TEAL)):
        ticket=Image.new("RGBA",(416,164))
        q=ImageDraw.Draw(ticket)
        q.rounded_rectangle((6,9,415,163),10,fill="#0a263a")
        q.rounded_rectangle((0,0,407,151),10,fill=CREAM)
        q.rectangle((8,8,399,144),outline=color,width=2)
        q.rectangle((11,11,59,141),fill=color)
        for y in range(15,143,12):
            line(q,[(313,y),(313,y+5)],INK,2)
        for x in (0,405):
            disc(q,x,75,16,(0,0,0,0))
        for k in range(18):
            x=323+k*3
            line(q,[(x,37),(x,112)],INK,1+(k%3==0))
        label(q,184,43,"PESERTA",16,color)
        label(q,184,85,["Maxwell","Teman"][i],42,INK)
        label(q,184,120,"•   CoC   •",16,color)
        phase=(t-i*.24)/(.31+.04*i)
        u=ease(phase)
        flutter=sin(pi*ease((phase-.48)/.74))
        impact=sin(pi*ease((t-.795-i*.018)/.09))
        angle=(1-2*i)*(7+28*(1-u)-6*flutter+2*impact)
        height=round(164*(1-.28*sin(pi*u)))
        tile=ticket.resize((416,height)).rotate(angle,resample=Image.Resampling.BICUBIC,expand=True)
        x=269+(2*i-1)*((1-u)*530-19*flutter)
        y=285+178*i-86*sin(pi*u)-42*(1-u)+6*impact
        im.paste(tile,(round(x-tile.width/2),round(y-tile.height/2)),tile)
    u=ease((t-.73)/.11)
    if u:
        r=int(55*u+6*sin(pi*u))
        for j in range(12):
            a=j*tau/12
            line(d,[(275+r*1.14*cos(a),375+r*1.14*sin(a)),(275+r*1.52*cos(a),375+r*1.52*sin(a))],GOLD,4)
        disc(d,275,375,r,INK)
        disc(d,275,375,r*.87,GOLD)
        line(d,[(275-r*.5,375),(275-r*.12,375+r*.35),(275+r*.5,375-r*.38)],INK,8)
    return im


ILLUSTRATIONS={"coc-invite":invitation,"coc-pair":tickets,"koas-15-07":hospital}
GRAIN=np.random.default_rng(117).normal(0,3,(960,540,1)).astype(np.int16)


def illustrate(name,t):
    rgb=np.asarray(ILLUSTRATIONS[name](t))
    frame=np.clip(rgb+GRAIN,0,255).astype("uint8")
    return cv.resize(cv.cvtColor(frame,cv.COLOR_RGB2BGR),(1080,1920),interpolation=cv.INTER_CUBIC)


def leaf(d,x,y,dx,dy,w,c,vein):
    size=max(1,sqrt(dx*dx+dy*dy))
    def point(s,f):
        a=w*sin(pi*s)*f/size
        return x+dx*s-dy*a,y+dy*s+dx*a
    d.polygon([point(k/12,f) for f in (1,-1) for k in (range(13) if f==1 else range(12,-1,-1))],fill=c)
    line(d,[(x,y),point(.9,0)],vein,2)
    if w>24:
        for j in range(1,6):
            for f in (-1,1):
                line(d,[point(j*.125,0),point(j*.125+.14,.86*f)],vein)


def forest(t):
    im=page("#164848","#082030")
    d=ImageDraw.Draw(im)
    for side in (0,1):
        for i in range(9):
            x=540*side
            y=130*i+27*side
            leaf(d,x,y,(1-2*side)*(105+53*sin(33*i+2*t)), -136+26*cos(i+t),42,
                ["#166358","#124445","#19725b"][i%3],"#30836b")
    for i in range(46):
        disc(d,(i*137+13*sin(7*t+i))%540,(i*341-51*t)%960,1.6+sin(i+8*t),GOLD)
    return im


def question(t):
    im=forest(t)
    d=ImageDraw.Draw(im)
    for i,word in enumerate(["Kalau","bukan","manusia?"]):
        u=ease((t-i*.115)/.17)
        if u:
            lift=sin(pi*ease((t-i*.115-.08)/.16))
            label(d,270,296+i*83+42*(1-u)-5*lift,word,round(78*u+4*lift) or 1,GOLD if i==2 else CREAM)
    x=90+336*ease(t/.78)
    y=236-78*sin(t*pi)+16*sin(t*14)
    for s in (-1,1):
        a=s*(30+15*sin(51*t))
        leaf(d,x,y,a,-45,20,"#ff8138",INK)
        leaf(d,x,y,a,12,13,GOLD,RED)
        disc(d,x+a*.71,y-31,5,CREAM)
        line(d,[(x,y),(x+s*9,y-20)],INK)
    line(d,[(x,y-12),(x,y+17)],INK,6)
    return im


def palm(t):
    im=page("#53bcc6","#fee5a2")
    d=ImageDraw.Draw(im)
    disc(d,336-40*t,298,135,"#ffdf89")
    for i in range(3):
        for j in range(4):
            disc(d,30+i*214+j*24-70*t,160+50*(i%2),24-abs(j-1)*6,CREAM)
    for j,c in enumerate(["#599c82","#368570","#175957"]):
        d.polygon([(0,960)]+[(x,427+j*53+44*sin(x*.012+j*2+t*.25)) for x in range(0,561,8)]+[(550,960)],fill=c)
    d.ellipse((136,534,403,579),fill="#0c4044")
    u=ease((t-.22)/.61)
    cy=550-245*u
    for i in range(int(21*u)+1):
        y=549-i*11
        x=270+10*sin(i/7)
        w=35-i*.54
        d.polygon([(x-w,y),(x-w-3,y-21),(x+w+2,y-21),(x+w,y)],fill="#683b2b")
        for s in (-1,1):
            line(d,[(x+s*w,y-14),(x,y-2)],"#cd8040" if s<0 else "#a55432",7)
    for i in range(5):
        for s in (-1,1):
            f=ease((t-.27-i*.065)/.39)
            length=(98+37*i-19*max(0,i-3))*f
            def at(k):
                # Frond tips unfurl after the base and sag under their own weight.
                lag=ease((t-.27-i*.065-.115*k)/.39)
                return (270+s*length*k*(.69+.31*lag),
                        cy+f*((-310+77*i)*k+(148*lag-31*(1-lag))*k*k+9*k*k*sin(8*t+i+s)))
            line(d,[at(k/20) for k in range(21)],"#246344",5)
            for j in range(1,20):
                k=j/20
                for h in (1,-1):
                    leaf(d,*at(k),s*(7+22*k)*f,(39*h+18)*f*sin(pi*k)**.45,6*f,
                         ["#125039","#2d8341","#609d39","#89ae34","#276733"][i],"#468a3f")
    for s in (-1,1):
        for i in range(37):
            a=i*2.4
            disc(d,270+s*31+sqrt(i)*4*cos(a),cy+27+sqrt(i)*6*sin(a),6*ease((t-.69-i*.004)/.15),[RED,"#982917","#ff8c18"][i%3])
    for s in (-1,1):
        for i in range(6):
            leaf(d,270+s*285,961,-s*(50+i*42),-368+i*41+13*sin(t*5+i),58,"#093537","#17544b")
    return im


def mantis(t):
    im=page("#ff9558","#ffe8b7")
    d=ImageDraw.Draw(im)
    disc(d,389-24*t,202,96,CREAM)
    city(d,t,592,"#ffc78d")
    d.rectangle((0,589,540,960),fill=INK)
    for j in range(4):
        x=(j*216-530*t)%864-160
        line(d,[(x,760),(x+116,760)],"#dbad76",10)
    # Side tracking shot. Suspension dips under the landing.
    u=max(0,min(1,(t-.15)/.32))
    dip=4*sin(pi*ease((t-.49)/.13))
    roof=394+dip
    d.ellipse((60,562,562,610),fill="#0a1422")
    for x in (153,439):
        for r,c in [(47,INK),(32,CREAM),(26,"#587381"),(14,INK),(7,GOLD)]:
            disc(d,x,536,r,c)
        for j in range(6):
            a=j*tau/6+12*t
            disc(d,x+20*cos(a),536+20*sin(a),4,INK)
    d.polygon([(34,526),(44,463),(110,455),(177,roof),(362,roof),(435,455),(521,472),(536,537),(493,537),(472,492),(413,487),(386,540),(209,540),(182,490),(128,490),(99,537)],fill="#bd3725")
    d.polygon([(47,471),(132,453),(177,roof),(365,roof),(442,457),(521,479),(521,493),(56,492)],fill="#f45c31")
    for x1,x2,x3,x4 in [(185,254,254,134),(267,358,419,267)]:
        points=[(x1,roof+8),(x2,roof+8),(x3,453),(x4,453)]
        d.polygon(points,fill="#235165")
        line(d,points+[points[0]],CREAM,3)
        line(d,[(x1+34,roof+14),(x1+11,448)],"#588e95",11)
    line(d,[(267,457),(267,526),(376,526),(395,458)],"#942f26",2)
    line(d,[(276,470),(301,470)],INK,5)
    line(d,[(48,482),(525,482)],GOLD,4)
    disc(d,514,477,10,CREAM)
    for x in (35,509):
        d.rounded_rectangle((x,512,x+31,530),6,fill=CREAM)
    crouch=ease(t/.11)-ease((t-.11)/.04)
    landing=sin(pi*ease((t-.47)/.14))
    rebound=sin(pi*ease((t-.565)/.15))
    tuck=4*u*(1-u)
    x=92+189*u-12*crouch+9*landing
    leaf(d,-130-295*ease(u/.75),417,305,-13,26,TEAL,INK)
    y=roof-82-115*tuck+21*crouch+25*landing-5*rebound
    tail=-21+18*crouch-28*tuck+21*sin(pi*ease((t-.50)/.18))
    leaf(d,x,y,-102,tail,22,"#387737",INK)
    for s in (-1,1):
        for k in (0,1):
            foot=92+189*u-75+103*k+s*16+(33-43*k)*tuck
            fy=roof+12*(1-u)+tuck*(y+27-roof)
            knee=(foot-30-14*(crouch+landing),y-17+19*k+s*6+18*tuck)
            line(d,[(x,y),knee,(foot,fy),(foot+12,fy)],INK,10)
            line(d,[(x,y),knee,(foot,fy)],"#7cb937",5)
    leaf(d,x-91,y+tail,102,-tail,14,"#98c940","#498031")
    hx=x+42+10*crouch+11*tuck-9*ease((t-.69)/.14)
    hy=y-58+9*landing-5*rebound
    line(d,[(x,y),(hx,hy)],INK,21)
    line(d,[(x,y),(hx,hy)],"#7db432",14)
    for s in (-1,1):
        line(d,[(x+23,y-29),(x+63+s*11,y+14),(x+86+s*12,y-32+10*sin(13*t)),(x+84+s*12,y-5)],INK,11)
        line(d,[(x+23,y-29),(x+63+s*11,y+14),(x+86+s*12,y-32+10*sin(13*t))],"#acdc43",6)
        line(d,[(hx,hy),(hx+17*s,hy-52),(hx+46*s+10*sin(14*t),hy-67)],INK,3)
    d.polygon([(hx-31,hy-12),(hx+34,hy-12),(hx+4,hy+28)],fill="#93c637")
    for s in (-1,1):
        for r,c in [(17,INK),(14,"#cce74d"),(8,INK),(3,"white")]:
            disc(d,hx+s*22+(4 if r<10 else 0),hy-9-(3 if r==3 else 0),r,c)
    return im


ILLUSTRATIONS.update({"wild-question":question,"oil-palm":palm,"mantis-ride":mantis})


def campus(d,x,y):
    d.rectangle((x-77,y-91,x+78,y),fill="#b54a2d")
    d.rectangle((x-69,y-81,x+69,y),fill=INK)
    for i in range(-2,3):
        k=x+30*i
        d.rectangle((k-8,y-80,k+8,y),fill="#db9b65")
        d.rectangle((k-7,y-80,k+2,y),fill=CREAM)
        d.rectangle((k-11,y-82,k+11,y-74),fill=CREAM)
    for j in range(3):
        line(d,[(x-75-j*5,y+j*5),(x+75+j*5,y+j*5)],CREAM if j!=1 else "#d08b61",5)
    d.polygon([(x-92,y-87),(x,y-136),(x+92,y-87)],fill=CREAM)
    d.polygon([(x-65,y-94),(x,y-127),(x+65,y-94)],fill=RED)
    disc(d,x,y-105,10,GOLD)


def crossing(t):
    im=page("#783952","#ffb046")
    d=ImageDraw.Draw(im)
    disc(d,270,338-30*t,152,"#ffc451")
    city(d,t,502,"#ffbd59")
    d.rectangle((0,496,540,960),fill="#253958")
    for j in range(175):
        y=501+(j*37)%459
        x=(19*j+(1+y/700)*t*56)%620-35
        c="#c4795b" if abs(x-260)<60+(y-496)*.19+22*sin(j) else "#435074"
        line(d,[(x,y),(x+10+j%32,y)],c,2+j%3)
    campus(d,61,412)
    for j in range(3):
        x=410+58*j
        y=353-36*(j%2)
        d.rectangle((x,y,x+58,420),fill=["#e0743a","#faaa46",RED][j])
        d.polygon([(x-4,y),(x+29,y-35),(x+62,y)],fill=INK)
        for k in range(2):
            d.rectangle((x+10+k*22,y+13,x+25+k*22,y+37),fill=CREAM)
    for x in (113,427):
        d.rectangle((x-11,303,x+12,517),fill=INK)
        d.rectangle((x-7,303,x-2,474),fill=RED)
        disc(d,x,302,7,GOLD)
    for a,b,side in [(-201,113,0),(113,427,1),(427,741,2)]:
        pts=[(a+i,303+104*sin(pi*i/314)) for i in range(315)]
        for x,y in pts[::14]:
            line(d,[(x,y),(x,431)],INK,3)
        line(d,pts,INK,7)
    line(d,[(0,436),(540,436)],INK,24)
    line(d,[(0,429),(540,429)],GOLD,3)
    u=ease((t-.08)/.81)
    def route(q):
        return 86+368*q,249-119*sin(pi*q)+15*q
    for i in range(int(50*u)):
        if i%2==0:
            line(d,[route(i/50),route((i+1)/50)],CREAM,3)
    x,y=route(u)
    a=atan2(15-119*pi*cos(pi*u),368)
    bank=1-.52*sin(pi*u)**2
    def pt(h,k):
        return x+h*cos(a)-bank*k*sin(a),y+h*sin(a)+bank*k*cos(a)
    for pts,c in [([(68,-6),(-54,-39),(-19,2)],CREAM),([(68,-6),(-19,2),(-34,34)],INK),([(68,-6),(-4,11),(-34,34)],"#ec7045"),([(68,-6),(-4,11),(9,43)],"white")]:
        d.polygon([pt(*p) for p in pts],fill=c)
    return im


def paths(t):
    im=page("#85ced3","#ffea9d")
    d=ImageDraw.Draw(im)
    disc(d,315,147,61,CREAM)
    for i in range(4):
        d.polygon([(0,960)]+[(x,225+i*95+38*sin(i*3+x/87+(.1+i*.04)*t)) for x in range(0,551,10)]+[(550,960)],fill=["#6eaaa0","#499e80","#2f8164","#135755"][i])
    for i in range(41):
        x=i*79%569
        y=356+i*51%400
        line(d,[(x,y),(x,y-30)],INK,5)
        for j in range(2):
            d.polygon([(x-16,y-12-j*17),(x,y-59-j*17),(x+16,y-12-j*17)],fill=["#11463f","#62a447"][j])
    def road(s,q):
        return 270+s*155*ease(q),551-208*q
    for s in (-1,1):
        pts=[road(s,k/100) for k in range(101)]
        line(d,pts,CREAM,66)
        line(d,pts,INK,56)
    d.polygon([(236,521),(304,521),(405,960),(135,960)],fill=INK)
    for i in range(7):
        y=716+(i*70+40*t)%490
        line(d,[(270,y),(270,y+33)],CREAM,6)
    for s,start in [(-1,.11),(1,.51)]:
        u=ease((t-start)/.28)
        arrive=ease((t-start-.21)/.15)
        for i in range(0,98,8):
            line(d,[road(s,i/100),road(s,(i+4)/100)],GOLD if i<100*u else CREAM,6)
        x,y=road(s,u)
        disc(d,x,y,14,GOLD)
        disc(d,x,y,7,RED)
        x=270+s*155
        y=331+round(18*(1-arrive)-4*sin(pi*arrive))
        if s<0:
            campus(d,x,y)
        else:
            for delta in [-49,0,49]:
                line(d,[(x-5,y-53),(x+delta,y+3)],INK,9)
            d.rounded_rectangle((x-77,y-117,x+43,y-44),11,fill=INK)
            d.rectangle((x-65,y-100,x+20,y-60),fill=TEAL)
            d.polygon([(x+40,y-94),(x+81,y-119),(x+81,y-49),(x+40,y-67)],fill=INK)
            disc(d,x-43,y-81,10,RED if u>.5 else GOLD)
            for k in (-41,13):
                disc(d,x+k,y-140,29,INK)
                for j in range(5):
                    a=j*tau/5+9*ease((t-start-.17)/.31)
                    disc(d,x+k+16*cos(a),y-140+16*sin(a),6,CREAM)
        reveal=ease((t-start-.045)/.09)
        if reveal:
            label(d,x,132+12*(1-reveal),"S2 / PhD" if s<0 else "Kerja / konten",26,blend("#95d0c9",INK,reveal))
    return im


ILLUSTRATIONS.update({"knowledge-crossing":crossing,"study-studio":paths})
