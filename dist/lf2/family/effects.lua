local art = require("family/atlas")
local steel = require("family/steel")
local deep = require("family/deep")
local paths = require("family/paths")
local font = require("base/ui/font")
local pictures = require("base/game/object_data")
local floor, sin, cos = math.floor, math.sin, math.cos
local function sprite(ctx,row,t,x,y,dir,tint)
    if x < -48 or x > 842 or y < 80 or y > 598 then return end
    ctx.sprite("mods/family/supers.bmp",{floor(t)%6*96,row*96,96,96},
        floor(x)-48,floor(y)-48,true,dir==-1,false,tint)
end

-- Use existing poses from the active character, without changing the
-- combat frame or summoning anything from that pose's original move.
local function pose(p,s,base)
    local c=s.pose
    local start
    if c and c.kind=="beam" and c.age<=20 then
        -- Wind up into this fighter's own projectile release pose. Hold the
        -- extension for as long as the beam is attached to the hand.
        start=math.abs(p.record.frame(0).hits.Fa)
        if start>0 then
            for j=start,start+8 do
                local f=p.record.frames[j]
                if f and f.opoint.oid>0 then
                    local id=math.min(j,start+c.age-1)
                    if p.record.frames[id] then return id end
                end
            end
        end
        if p.record.frames[62] then return 62 end
    elseif c and c.age<=10 then
        if c.kind=="rise" then start=80
        elseif c.kind=="dash" or c.kind=="blink" then start=85
        elseif c.choice==5 then start=70
        else start=60 end
        local frame=start+math.min(3,floor(c.age/2))
        if p.record.frames[frame] then return frame end
        if p.record.frames[start] then return start end
    elseif s.charge>10 or s.pending then
        if p.record.frames[110] then return 110 end
    end
    return base
end

local function afterimage(ctx,c,x,y,dir)
    local p=c.p
    local id=p.record.frames[85] and 85 or p.frame
    local frame=p.record.frame(id)
    local resource,rect=pictures.picture(p.record.data,id,p.pic_offset)
    if resource then
        local offset=dir==1 and frame.center_x or rect[3]-frame.center_x
        ctx.sprite(resource,rect,floor(x-offset),floor(y-frame.center_y),true,dir==-1,false,c.kit.color)
    end
end

local function strike(ctx,n,camera)
    local c=n.cast
    local d,t=n.dir,c.age
    local color=n.alt and c.trait=="fusion" and 0xff6338 or c.kit.color
    local x,y,z=n.x-camera,n.z-n.h,n.z
    local function fx(row,dx,dy,dt,tint)
        sprite(ctx,art[row],t+(dt or 0),x+d*dx,y+dy,d,tint or color)
    end
    local kind=n.art
    if kind=="beam" then
        local tip=x+d*n.r
        local origin=x-d*n.r
        for i=0,n.r*2/96-1 do
            local segment=origin+d*(48+i*96)
            sprite(ctx,art.beam,t,segment,y,d,color)
            sprite(ctx,art.streak,t-i,segment,y,d,0xffffff)
            ctx.fill(floor(segment)-48,floor(y)-4,96,8,255,255,240)
        end
        sprite(ctx,art.impact,t%4,origin,y,d,color)
        sprite(ctx,art.spark,5,origin,y,d)
        x=tip
    elseif kind=="pillar" then
        sprite(ctx,art.pillar,t,x,z-40,d,color)
        sprite(ctx,art.pillar,t+2,x,z-92,-d,color)
        sprite(ctx,art.ring,t,x,z,d,color)
    elseif kind=="seal" or kind=="snare" then
        sprite(ctx,art.ring,t,x,z,d,color)
        fx("seal",0,-20,0)
        if kind=="seal" then return end
    elseif kind=="fall" or kind=="rise" then
        fx("focus",0,kind=="fall" and -28 or 32)
    elseif kind=="burst" or kind=="core" then
        fx("seal",0,0)
    elseif kind=="slash" then
        fx("slash",8,0,0)
        fx("slash",-2,7,1,0xffffff)
        if c.kind=="dash" or c.kind=="blink" then afterimage(ctx,c,x-d*83,z-c.h,d) end
    elseif kind=="double" then
        afterimage(ctx,c,x-d*36,z-c.h,d)
    elseif kind=="wave" then
        sprite(ctx,art.ring,t,x,z,d,color)
        fx("slash",-17,0,0)
    end
    if kind=="shot" or kind=="wave" or kind=="double" then fx("streak",-30,0) end
    if c.trait=="spiral" or kind=="core" then fx("gale",0,0) end
    local emblem=c.kit.row
    if c.choice==5 then
        if c.kit.name=="Davis" then emblem=art.dragon end
        if c.kit.name=="Firen" then emblem=art.firebird end
        if c.kit.name=="Woody" then fx("thunder",0,0) end
    end
    sprite(ctx,emblem,t/2,x,y,d)
    -- A shower of tiny embers; deterministic so it freezes with Pause.
    for i=1,4 do
        local life=(t+i*5)%13
        local off=life*3+i*2
        fx("spark",cos(i*4)*off-8,sin(i*4)*off-life*.7,i*3,i==1 and 0xffffff or color)
    end
end

local function aura(ctx,s,t,x,y,ground)
    local color=s.kit.color
    local channel=s.mana>=paths.focus
    local charging=s.charge>=7
    if not (channel or charging or s.pending) then return end
    if channel then color=0x60eaff end
    sprite(ctx,art.ring,t,x,ground,1,color)
    sprite(ctx,art.focus,t*.5,x,y-38,1,color)
    if s.pending then
        sprite(ctx,art.spark,t,x,y-74,1,color)
        return
    end
    for i=0,8 do
        local a=t*.17+i*2.4
        local h=(t*3+i*11)%82
        sprite(ctx,art.spark,i+t*.5,x+cos(a)*(41-h*.17),y-h,1,i%3==0 and 0xffffff or color)
    end
    if charging then
        local ready=s.charge>=paths.ready
        ctx.fill(x-25,y-86,50,6,22,15,50)
        ctx.fill(x-24,y-85,floor(48*s.charge/paths.full),4,255,ready and 226 or 132,64)
        if ready then
            sprite(ctx,art.focus,t/2+3,x,y-38,-1,0xffee96)
            font.draw(ctx,"Release",x,y-105,nil,0xffeb8f,"center")
        end
    end
end

local function guide(ctx,m)
    local players={}
    for i=0,2 do
        local p=m.items[i]
        if p and p.human and p.power then players[#players+1]={i=i,kit=p.power.kit} end
    end
    if #players==0 then return end
    local width=244*#players
    local left=397-width/2
    local function text(str,x,y,tint,align) font.draw(ctx,str,x,y,nil,tint,align) end
    ctx.fill(0,128,794,422,9,9,27,150)
    ctx.fill(left-4,158,width+8,345,8,9,26)
    ctx.fill(left-2,160,width+4,341,80,89,152)
    ctx.fill(left,162,width,337,21,24,57)
    text("PAUSED   /   SUPER MOVES",397,175,0xffdf79,"center")
    for col,entry in ipairs(players) do
        local x,kit=left+244*(col-1),entry.kit
        ctx.fill(x+6,201,232,227,13,16,39)
        ctx.fill(x+6,201,232,2,floor(kit.color/65536),floor(kit.color/256)%256,kit.color%256)
        text(({"Dad","JJ","Michelle"})[entry.i+1].." / "..kit.name,x+122,213,kit.color,"center")
        local keys=entry.i==0 and {"E","E > A","E Up A","E Dn A","Hold A"}
            or {"Super","* > A","* Up A","* Dn A","Hold A"}
        for j=1,5 do
            local y=222+j*28
            text(keys[j],x+13,y,0xffdc79)
            text(kit[j].title,x+75,y,0xffffff)
            text((paths.cost[j]/5).."%",x+230,y,0x85d4ff,"right")
        end
        text(entry.i==0 and "W" or "Copy",x+13,385,0xffdc79)
        text("Mirror Ball",x+75,385,0xffffff)
        text("0%",x+230,385,0x85d4ff,"right")
        text(entry.i==0 and "D + W to return" or "Defend + Copy to return",x+122,406,0x8affee,"center")
    end
    local legend=#players>1 and "> = Left or Right    * = Super    A = Attack" or "> = Left or Right"
    if #players==1 and players[1].i~=0 then legend="* Super   > Side   A Attack" end
    text(legend,397,435,0xc2ccff,"center")
    text("Hold Defend to refill MP",397,456,0x85d4ff,"center")
    text("F1   Resume",397,477,0xffdc79,"center")
end

return function(screen)
    local snapshot,draw=screen.snapshot,screen.draw
    function screen.snapshot(m,buffer)
        local view=snapshot(m,buffer)
        for _,e in ipairs(view.items) do
            local p=m.items[e.index]
            e.sword=nil
            if p.power and p.hp>0 and p.record.frame(p.frame).state<=7 then
                e.frame=steel.pose(e,p,pose(p,p.power,e.frame))
            end
        end
        return view
    end
    function screen.draw(state,ctx,bounds)
        steel.draw(state,ctx,bounds,draw,sprite)
        local m,view=state.match,state.view
        if not view or not m.casts or m.round_counter~=0 then return end
        if view.paused then guide(ctx,m);return end
        ctx.clip(0,128,794,422)
        for _,c in ipairs(m.casts) do
            if deep.owns(c) then steel.effect(ctx,c,view.camera,sprite)
            else for _,n in ipairs(c.nodes) do strike(ctx,n,view.camera) end end
        end
        for _,f in ipairs(m.flashes or {}) do
            local x,y=f.x-view.camera,f.z+f.y-36
            if f.art=="blessing" then y=y-20-f.age*4 end
            sprite(ctx,art[f.art],floor(f.age*.66),x,y,1,f.color)
            if f.age<5 then sprite(ctx,art.spark,5-f.age,x,y,1) end
        end
        for _,e in ipairs(view.items) do
            local p=m.items[e.index]
            if p and p.power then
                aura(ctx,p.power,m.frame_number,e.x-view.camera,e.z+e.y,e.z)
                local o=p.orb
                if o then
                    sprite(ctx,art.mirror,o.age,o.origin+o.dir*o.travel-view.camera,o.z+o.y,o.dir)
                end
            end
        end
        ctx.clip()
        for i=0,2 do
            local p=m.items[i]
            if p and p.power and p.power.steel and not (m.items[i+4] or m.items[i+14]) then
                local time=p.power.steel
                local x,y=i*198+18,p.power.labelTime>0 and 89 or 69
                ctx.fill(x,y,162,22,24,24,55,222)
                ctx.fill(x,y+19,math.ceil(162*time/deep.duration),3,255,193,63)
                font.draw(ctx,"Titan Blade "..math.ceil(time/30).."s",x+81,y+1,nil,0xffdf79,"center")
            end
            if p and p.power and p.power.labelTime>0 and not (m.items[i+4] or m.items[i+14]) then
                ctx.fill(i*198+18,69,162,20,15,23,68,216)
                font.draw(ctx,p.power.label,i*198+99,71,nil,0xffffff,"center")
            end
        end
    end
    return screen
end
