-- World-space choreography. One node drives both the sprite and the hit
-- volume. z is distance into the street, h is height above it.
local C = require("base/game/constants")
local deep = require("family/deep")
local paths = {cost={60,90,100,80,0}, ready=19, full=35, focus=10}
local abs, sin, cos, pi = math.abs, math.sin, math.cos, math.pi
local function clamp(n,a,b) return math.max(a,math.min(b,n)) end
local function foe(c,p)
    return p and p.record.kind == C.record_kinds.character and p.hp > 0 and p ~= c.p
        and p.team ~= c.team and p.blink == 0 and p.record.id ~= C.record_ids.criminal
end

local function nearest(m,c)
    local target, best = nil, 520
    for i=0,C.item_slots-1 do
        local p = m.items[i]
        if foe(c,p) then
            local dx = (p.x_int-c.x)*c.dir
            local distance = abs(dx) + abs(p.z_int-c.z)*1.4
            if dx >= -25 and distance < best then target,best = p,distance end
        end
    end
    return target
end

function paths.flash(m,p,c,art)
    m.flashes=m.flashes or {}
    if #m.flashes<32 then
        m.flashes[#m.flashes+1]={x=p.x_int,z=p.z_int,y=p.y_int,age=0,color=c.kit.color,art=art}
    end
end

local function support(m,c)
    for i=0,7 do
        local ally=m.items[i]
        if ally and ally.hp > 0 and ally.team == c.team and
                abs(ally.x_int-c.x) <= 210 and abs(ally.z_int-c.z) <= 95 then
            if c.trait == "heal" then
                ally.hp = math.max(ally.hp,math.min(ally.dark_hp,ally.hp+45))
            elseif c.trait == "restore" then
                ally.mp = math.min(C.points.full,ally.mp+(ally == c.p and 30 or 85))
            elseif c.trait == "ward" then
                ally.blink = math.max(ally.blink,21)
            end
            paths.flash(m,ally,c,c.trait=="ward" and "seal" or "blessing")
        end
    end
end

function paths.create(m,p,index,kit,move,choice,dir,force)
    local c = {p=p, owner=index, team=p.team, x=p.x_int, z=p.z_int, h=-p.y_int,
        dir=dir, kit=kit, kind=move.pattern, trait=move.trait, age=0, choice=choice,
        power=math.floor(({56,76,84,70,73})[choice]*force), hit={}, nodes={}}
    c.target = nearest(m,c)
    c.aim = c.target and c.target.x_int or c.x+dir*162
    c.lane = c.target and c.target.z_int or c.z
    if c.trait == "heal" or c.trait == "ward" or c.trait == "restore" then support(m,c) end
    if c.kind == "rise" and p.y_int == 0 then
        p.vy,p.y,p.y_int = -10,-1,-1
    end
    return c
end

local function node(c,x,z,h,art,r,depth,lift,dir)
    local n = {cast=c,x=x,z=z,h=h,art=art,r=r,depth=depth,lift=lift,dir=dir or c.dir,
               phase=c.phase}
    c.nodes[#c.nodes+1] = n
    return n
end

-- The timing and shape of each attack is independent of the render rate.
local patterns = {}
function patterns.bolt(c,t)
    if t<21 then node(c,c.x+c.dir*(40+26*t),c.z,39+c.h,"shot",35,29) end
end
function patterns.wave(c,t)
    if t<29 then
        local h=30+sin(t*.36)*12
        node(c,c.x+c.dir*(39+t*16),c.z,h,"wave",43,39)
    end
end
function patterns.fan(c,t)
    if t<24 then
        for i=-1,1 do node(c,c.x+c.dir*(36+t*(17-abs(i)*2)),c.z+i*t*3,38+c.h+i*6,"shot",27,23) end
    end
end
function patterns.barrage(c,t)
    for i=0,3 do
        local k=t-i*4
        if k>=0 and k<16 then
            local n=node(c,c.x+c.dir*(32+20*k),c.z+(i%2*2-1)*k,25+c.h+(i%3)*15,"shot",26,29)
            n.phase=c.phase*10+i
            n.multi=true
        end
    end
end
function patterns.arc(c,t)
    if t<12 then
        local a=-1.34+t*.24
        node(c,c.x+c.dir*(28+cos(a)*72),c.z,47+c.h-sin(a)*42,"slash",45,38,-8)
    end
end
function patterns.burst(c,t)
    if t<15 then
        for side=-1,1,2 do node(c,c.x+side*(16+7*t),c.z,36+c.h,"burst",41,52,-8,side) end
    end
end
function patterns.orbit(c,t)
    if t<36 then
        for i=0,2 do
            local a=t*.23+i*2*pi/3
            local radius=math.min(92,32+t*6)
            node(c,c.p.x_int+cos(a)*radius,c.p.z_int+sin(a)*40,37-c.p.y_int+sin(2*a)*16,
                 "shot",29,30,-7,cos(a)>0 and 1 or -1)
        end
    end
end
function patterns.twins(c,t)
    if t<23 then
        for side=-1,1,2 do
            local x=c.x+side*(40+t*13)
            node(c,x,c.z,37+c.h,"double",37,34,-6,side)
        end
    end
end
function patterns.dash(c,t)
    if t<12 then
        local speed=c.trait=="rush" and 25 or 18
        local x=c.x+c.dir*(20+t*speed)
        if c.phase==1 then
            c.p.x,c.p.x_int=x,x
            c.p.vx=0
        end
        node(c,x+c.dir*38,c.z,36+c.h,"slash",43,34,-7)
    end
end
function patterns.blink(c,t)
    if t<4 then
        node(c,c.x,c.z,40+c.h,"seal")
    elseif t<13 then
        local dest=c.aim-c.dir*35
        if t==4 and c.phase==1 then
            c.p.x,c.p.x_int,c.p.z,c.p.z_int=dest,dest,c.lane,c.lane
            c.p.vx,c.p.vz=0,0
        end
        node(c,c.aim,c.lane,38,"slash",55,44,-7)
    end
end
function patterns.rise(c,t)
    if t<17 then
        node(c,c.x+c.dir*(30+t*4),c.z,26+c.h+t*8,"rise",46,35,-15)
    end
end
function patterns.spires(c,t)
    for i=0,4 do
        local k=t-i*4
        if k>=0 and k<13 then
            node(c,c.x+c.dir*(48+i*68),c.z,math.min(80,12+k*13),"pillar",36,42,-12)
        end
    end
end
function patterns.beam(c,t)
    if t<5 then node(c,c.x+38*c.dir,c.z,40+c.h,"seal")
    elseif t<20 then
        local length=math.min(5,t-4)*96
        node(c,c.x+c.dir*(38+length/2),c.z,40+c.h,"beam",length/2,33,-6)
    end
end
function patterns.vortex(c,t)
    if t>=30 then return end
    local x,z=c.x+c.dir*92,c.z
    local radius=math.max(16,134-t*5)
    for i=0,2 do
        local a=t*.33+i*2*pi/3
        node(c,x+radius*cos(a),z+sin(a)*radius*.38,44+22*sin(a),"shot",t>=20 and 51 or nil,52,-13)
    end
    node(c,x,z,37,"core",t>=20 and 72 or nil,62,-13)
end
function patterns.field(c,t)
    if t<38 then
        for side=-1,1,2 do
            node(c,c.x+side*(48+14*sin(t*.21)),c.z,32,"seal",60,62,-7,side)
        end
    end
end
function patterns.trap(c,t)
    local x=c.x+c.dir*93
    if t<18 then node(c,x,c.z,8,"seal")
    elseif t<61 then
        node(c,x,c.z,26,"snare",69,56,-9)
    end
end
function patterns.rain(c,t)
    for i=-2,2 do
        local k=t-(i+2)*3
        if k>=0 and k<16 then
            node(c,c.aim+i*65+c.dir*(k-14)*5,c.lane,256-k*17,"fall",31,41,-5)
        end
    end
end
function patterns.storm(c,t)
    for i=-1,1 do
        local k=t-(i+1)*6
        if k>=0 and k<15 then
            local x=c.aim+86*i
            node(c,x,c.lane,k<5 and 5 or 77,k<5 and "seal" or "pillar",k>=5 and 43 or nil,48,-11)
        end
    end
end
function patterns.meteor(c,t)
    if t<15 then
        node(c,c.aim,c.lane,6,"seal")
        node(c,c.aim-c.dir*(14-t)*9,c.lane,313-20*t,"fall",43,45)
    elseif t<30 then
        for side=-1,1,2 do node(c,c.aim+side*(t-15)*7,c.lane,33,"burst",57,60,-12,side) end
    end
end

local function animate(m,c)
    local trait=c.trait
    local t=c.age
    if deep.owns(c) then
        local active=deep.animate(m,c,node)
        for _,n in ipairs(c.nodes) do
            if n.r then m.strikes[#m.strikes+1]=n end
        end
        c.age=t+1
        return active
    end
    -- A hard hit interrupts a rush. Keep independent projectiles flying.
    if (c.kind=="dash" or c.kind=="blink") and
            (c.p.hit_lag<0 or c.p.record.frame(c.p.frame).state>=8) then return false end
    if trait=="seek" and foe(c,c.target) then
        local delta=clamp(c.target.z_int-c.z,-4,4)
        c.z=c.z+delta
        c.lane,c.aim=c.target.z_int,c.target.x_int
        if c.kind=="dash" and t<12 then c.p.z,c.p.z_int=c.z,c.z end
    end
    c.nodes={}
    c.phase=1
    patterns[c.kind](c,t)
    if trait=="echo" and t>=10 then
        c.phase=2
        patterns[c.kind](c,t-10)
    end
    if trait=="split" or trait=="fusion" then
        for i=1,#c.nodes do
            local n=c.nodes[i]
            n.z=n.z-21
            local twin=node(c,n.x-n.dir*14,n.z+44,n.h+12,n.art,n.r,n.depth,n.lift,n.dir)
            twin.alt=true
        end
    end
    if c.kind=="vortex" or (trait=="pull" and #c.nodes>0) then
        local x=c.kind=="vortex" and c.x+92*c.dir or c.nodes[1].x
        for i=0,C.item_slots-1 do
            local v=m.items[i]
            if foe(c,v) and abs(v.x_int-x)<160 and abs(v.z_int-c.z)<88 and v.y_int==0 then
                v.vx=clamp((x-v.x_int)*.17,-6,6)
                v.vz=clamp((c.z-v.z_int)*.17,-3,3)
            end
        end
    end
    for _,n in ipairs(c.nodes) do
        if trait=="spiral" then n.z=n.z+sin(t*.42)*48; n.h=n.h+cos(t*.42)*21 end
        if trait=="burst" and n.r then n.r=n.r+27; n.depth=n.depth+20 end
        if n.r then m.strikes[#m.strikes+1]=n end
    end
    c.age=t+1
    return #c.nodes>0
end

function paths.step(m)
    m.strikes={}
    if m.flashes then
        for i=#m.flashes,1,-1 do
            local flash=m.flashes[i]
            flash.age=flash.age+1
            if flash.age>=9 then table.remove(m.flashes,i) end
        end
    end
    for i=#m.casts,1,-1 do
        local c=m.casts[i]
        if m.items[c.owner]~=c.p or c.p.hp<=0 or not animate(m,c) then
            if c.p.power and c.p.power.pose==c then c.p.power.pose=nil end
            table.remove(m.casts,i)
        end
    end
end
return paths
